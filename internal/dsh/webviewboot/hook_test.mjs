import assert from "node:assert/strict";
import {
  apply as applyWebviewBoot,
  authCookieNameForHost,
  collectStaleAuthCookies,
  createComboAliasRegistry,
  createLoopbackWebViewMiddleware,
  enhanceIndexHtmlWithComboAliases,
  injectLoadBundle,
  installLegacyInternalUpdateCompat,
  stripComboPreloads,
} from "./index.js";

const combo = "/plugins/??@deepseek-ai/dsh-client-hmr/client.js,@deepseek-ai/dsh-api-gateway/client.js&rev=abc";
const table = [
  { kind: "script", placement: "head", text: "window.__ModuleLoader__={load(){}}" },
  { kind: "script-preload", src: combo },
  { kind: "script-src", placement: "head", src: combo },
  { kind: "global", name: "__DSH_BOOT__", value: { batches: [{ url: combo }] } },
];
injectLoadBundle(table);

assert.equal(table[0].kind, "script");
assert.match(table[0].text, /__DSH_TRANSPORT__/);
assert.match(table[0].text, /loadBundle/);
assert.match(table[0].text, /\(0, eval\)/);
assert.match(table[0].text, /loadParallel/);
assert.match(table[0].text, /err\.status !== 431/);
assert.match(table[0].text, /prefetchBootBatches/);
assert.match(table[0].text, /__DSH_DESKTOP_WRAP_SHORTCUTS_FACTORY__/);
assert.equal(table.some((row) => row.kind === "script-preload"), false);

const loaderAt = table.findIndex((row) => row.text && row.text.includes("__ModuleLoader__"));
const comboAt = table.findIndex((row) => row.kind === "script-src" && row.src === combo);
assert.ok(loaderAt > 0, "module loader stays after the transport hook");
assert.ok(comboAt > 0, "combo script-src stays after the transport hook");
assert.ok(0 < loaderAt && loaderAt < comboAt, "loadBundle is installed before the combo loader");

const html = [
  "<!doctype html><html><head>",
  '<link rel="preload" as="script" href="/plugins/??@deepseek-ai/dsh-client-hmr/client.js&amp;rev=abc">',
  '<script src="/plugins/??@deepseek-ai/dsh-client-hmr/client.js&amp;rev=abc"></script>',
  "</head><body></body></html>",
].join("");
const stripped = stripComboPreloads(html);
assert.equal(stripped.includes('rel="preload"'), false);
assert.equal(stripped.includes("<script src="), true);

globalThis.__ModuleLoader__ = {
  load(registration) {
    globalThis.__loaded = registration.id;
  },
};
(0, eval)("globalThis.__ModuleLoader__.load({id:'from-eval',factory:function(){return {}}})");
assert.equal(globalThis.__loaded, "from-eval");

// Verify that when __ModuleLoader__.create() replaces loader.load with a fresh
// live registration function (as dsh-client-modules does), the hook re-wraps
// the new loader.load and bridges @deepseek-ai/dsh-client-shortcuts even before
// desktop-bridge is evaluated.
{
  const registered = new Map();
  const pendingQueue = [];
  globalThis.window = globalThis;
  Object.defineProperty(globalThis, "navigator", {
    value: { platform: "MacIntel", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X)" },
    configurable: true,
    writable: true,
  });
  globalThis.document = { documentElement: { dataset: {} } };
  globalThis.HTMLScriptElement = function () {};
  globalThis.HTMLScriptElement.prototype = {};
  globalThis.__ModuleLoader__ = {
    mode: "queue",
    pendingQueue,
    load(reg) {
      pendingQueue.push(reg);
    },
    create() {
      this.mode = "live";
      // Overwrite load() just like dsh-client-modules/lib/client.js:698
      this.load = (reg) => {
        registered.set(reg.id, reg.factory);
      };
      for (const reg of pendingQueue.splice(0)) {
        this.load(reg);
      }
    },
  };
  (0, eval)(table[0].text);
  // Queue-mode create() runs and replaces __ModuleLoader__.load:
  globalThis.__ModuleLoader__.create();
  // Now application batch registers @deepseek-ai/dsh-client-shortcuts:
  globalThis.__ModuleLoader__.load({
    id: "@deepseek-ai/dsh-client-shortcuts",
    factory() {
      class ShortcutsService {
        constructor(ctx) {
          this.ctx = ctx;
          this.runtime = globalThis.document.documentElement.dataset.platform ? "desktop" : "web";
          this.hasBridge = Boolean(globalThis.window.dshDesktop?.shortcuts && globalThis.window.dshDesktop?.keyboard);
          this.registered = new Map();
        }
        register(cmd) {
          if (cmd.defaults?.["desktop:linux"]) {
            throw new Error("Reserved shortcut default: " + cmd.id);
          }
          this.registered.set(cmd.id, cmd);
          return () => {
            this.registered.delete(cmd.id);
          };
        }
      }
      // dsh-client-shortcuts/lib/client.js:2613 exports ShortcutsService directly (typeof mod === "function")
      return ShortcutsService;
    },
  });
  globalThis.__ModuleLoader__.load({
    id: "@deepseek-ai/dsh-client-ui-shortcuts",
    factory() {
      const coreActionOrder = new Map(
        Array.from({ length: 20 }, (_, i) => [
          i === 0 ? "shortcuts.open" : i === 19 ? "page.close" : `cmd.${i}`,
          i,
        ]),
      );
      return { coreActionOrder };
    },
  });
  const mod = registered.get("@deepseek-ai/dsh-client-shortcuts")(() => ({}));
  assert.equal(typeof mod, "function", "wrapped factory must return constructor function when module.exports = ShortcutsService");
  const svc = new mod({ locale: { getSnapshot: () => ({ active: "zh" }) } });
  assert.equal(svc.runtime, "desktop", "ShortcutsService must initialize in desktop mode after create() replaces load()");
  assert.equal(svc.hasBridge, true, "window.dshDesktop proxy must be present during constructor");
  assert.equal(globalThis.document.documentElement.dataset.platform, undefined, "dataset.platform must be cleaned up after constructor");
  assert.equal(globalThis.window.dshDesktop, undefined, "window.dshDesktop must be cleaned up after constructor");
  assert.equal(svc.registered.get("desktop.quit")?.label(), "退出", "boot constructor must register desktop.quit with Chinese label from LocaleSnapshot.active");
  assert.equal(svc.registered.get("desktop.hide")?.label(), "隐藏应用", "boot constructor must register desktop.hide on macOS");
  assert.equal(svc.registered.get("desktop.hideOthers")?.label(), "隐藏其他", "boot constructor must register desktop.hideOthers on macOS");
  const uiMod = registered.get("@deepseek-ai/dsh-client-ui-shortcuts")(() => ({}));
  assert.equal(uiMod.coreActionOrder.get("settings.open"), 0.1, "settings.open must sort right after shortcuts.open");
  assert.equal(uiMod.coreActionOrder.get("page.close"), 0.2, "page.close must sort right after settings.open");
  assert.equal(uiMod.coreActionOrder.get("desktop.quit"), 0.3, "desktop.quit must sort in top viewport");
  assert.equal(uiMod.coreActionOrder.get("desktop.hide"), 0.4, "desktop.hide must sort in top viewport");
  assert.equal(uiMod.coreActionOrder.get("desktop.hideOthers"), 0.5, "desktop.hideOthers must sort in top viewport");
  assert.doesNotThrow(() => {
    svc.register({
      id: "desktop.quit",
      defaults: { "desktop:linux": { code: "KeyQ", modifiers: ["primary"] } },
    });
  });
}

// 验证历史过期端口 dsh-auth-* Cookie 自动清理，同时保持当前有效 Cookie 的 SameSite=Strict 与签名寿命不变
{
  const currentName = authCookieNameForHost("127.0.0.1:61419");
  const oldPortName1 = authCookieNameForHost("127.0.0.1:54523");
  const oldPortName2 = authCookieNameForHost("127.0.0.1:51000");
  assert.match(currentName, /^dsh-auth-[A-Za-z0-9_-]+$/);
  assert.notEqual(currentName, oldPortName1);

  const stale = collectStaleAuthCookies(
    `${oldPortName1}=v1.1.a; other_cookie=keep; ${currentName}=v1.2.b; ${oldPortName2}=v1.3.c`,
    currentName,
  );
  assert.equal(stale.length, 2, "must only expire stale dsh-auth-* cookies from previous ports");
  assert.ok(stale[0].startsWith(`${oldPortName1}=; Max-Age=0;`));
  assert.ok(stale[0].includes("SameSite=Strict"));
  assert.ok(stale[1].startsWith(`${oldPortName2}=; Max-Age=0;`));

  const mw = createLoopbackWebViewMiddleware();
  let capturedStatus = 0;
  let capturedHeaders = null;
  const req303 = {
    method: "GET",
    url: "/?token=launch-secret",
    headers: {
      host: "127.0.0.1:61419",
      cookie: `${oldPortName1}=v1.1.a; ${oldPortName2}=v1.3.c`,
    },
  };
  const res303 = {
    writeHead(status, headers) {
      capturedStatus = status;
      capturedHeaders = headers;
    },
  };
  mw(req303, res303, () => {
    res303.writeHead(303, {
      "cache-control": "no-store",
      location: "./",
      "set-cookie": `${currentName}=v1.2000000000.sig; Max-Age=2592000; Path=/; HttpOnly; SameSite=Strict`,
    });
  });
  assert.equal(capturedStatus, 303);
  assert.ok(Array.isArray(capturedHeaders["set-cookie"]), "303 response must carry both new cookie and stale cookie evictions");
  assert.equal(capturedHeaders["set-cookie"].length, 3);
  assert.ok(capturedHeaders["set-cookie"][0].includes("SameSite=Strict"), "active cookie must keep SameSite=Strict");
  assert.ok(capturedHeaders["set-cookie"][1].startsWith(`${oldPortName1}=; Max-Age=0;`));
  assert.ok(capturedHeaders["set-cookie"][2].startsWith(`${oldPortName2}=; Max-Age=0;`));

  // 已认证 200 顶层页面响应：仅清理旧端口残留 Cookie，不重发或篡改当前有效 Cookie 的 Max-Age/SameSite
  let headers200 = null;
  const req200 = {
    method: "GET",
    url: "/",
    headers: {
      host: "127.0.0.1:61419",
      cookie: `${currentName}=v1.2000000000.sig; ${oldPortName1}=v1.1.a`,
    },
  };
  const res200 = {
    writeHead(_status, headers) {
      headers200 = headers;
    },
  };
  mw(req200, res200, () => {
    res200.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  });
  assert.equal(headers200["set-cookie"], `${oldPortName1}=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Strict`);
}

// 验证 Cordis 4.1 (config, next) 二参数 internal/update 与旧版插件 (_config, _noSave, next) 三参数监听器的兼容垫片
{
  const hooks = [];
  const fakeEvents = {
    _hooks: { "internal/update": hooks },
    _resolve(type, args) {
      const thisArg = typeof args[0] === "object" || typeof args[0] === "function" ? args.shift() : null;
      const name = args.shift();
      return [thisArg, (this._hooks[name] || []).map((h) => h.callback)];
    },
    on(name, listener, options = {}) {
      (this._hooks[name] ??= []).push({ callback: listener, ...options });
      return () => {
        const idx = this._hooks[name].findIndex((h) => h.callback === listener);
        if (idx >= 0) this._hooks[name].splice(idx, 1);
      };
    },
    waterfall(...args) {
      const [thisArg, callbacks] = this._resolve("waterfall", args);
      const inner = args.pop();
      const dispatch = () => {
        const cb = callbacks.shift();
        if (!cb) return inner();
        let called = false;
        const next = () => {
          if (called) throw new Error("next() called multiple times");
          called = true;
          return dispatch();
        };
        return Reflect.apply(cb, thisArg, [...args, next]);
      };
      return dispatch();
    },
  };

  let refreshed = 0;
  // 模拟 dsh-ops 在 webview-boot 加载前已注册的三参数 global internal/update 监听器
  const disposePre = fakeEvents.on(
    "internal/update",
    async (_config, _noSave, next) => {
      try {
        return await next();
      } finally {
        refreshed++;
      }
    },
    { global: true, prepend: true },
  );

  // 未安装兼容垫片前，按 Cordis 4.1 二参数分发会抛出 TypeError: next is not a function
  await assert.rejects(
    async () => {
      await fakeEvents.waterfall({}, "internal/update", { enabled: true }, async () => "applied");
    },
    /next is not a function/,
  );

  const cleanupCompat = installLegacyInternalUpdateCompat({ events: fakeEvents });

  // 安装垫片后，存量三参数监听器与后续新增的三参数/二参数监听器均可正常工作
  let postCalledWithNoSave = null;
  const disposePost3 = fakeEvents.on("internal/update", async (_config, noSave, next) => {
    postCalledWithNoSave = noSave;
    return await next();
  });
  let twoArgConfig = null;
  const disposePost2 = fakeEvents.on("internal/update", async (config, next) => {
    twoArgConfig = config;
    return await next();
  });

  const outcome = await fakeEvents.waterfall({}, "internal/update", { enabled: true }, async () => "applied");
  assert.equal(outcome, "applied");
  assert.equal(postCalledWithNoSave, false);
  assert.deepEqual(twoArgConfig, { enabled: true });
  assert.ok(refreshed >= 2);

  // 验证卸载监听器依然能按原始引用移除
  disposePre();
  disposePost3();
  disposePost2();
  assert.equal(hooks.length, 0);

  cleanupCompat();
}

// 验证 apply() 会清除桌面代管的 NODE_COMPILE_CACHE 防止子进程污染，且不在 20ms/6000ms 注入短延迟阻塞定时器
{
  const prevCache = process.env.NODE_COMPILE_CACHE;
  const prevManaged = process.env.DSH_DESKTOP_MANAGED_COMPILE_CACHE;
  const scheduledDelays = [];
  const origSetTimeout = globalThis.setTimeout;
  const origClearTimeout = globalThis.clearTimeout;
  const disposers = [];
  globalThis.setTimeout = (fn, delay) => {
    scheduledDelays.push(delay);
    return { __fakeTimer: true, unref() {} };
  };
  globalThis.clearTimeout = () => {};
  try {
    process.env.NODE_COMPILE_CACHE = "/tmp/desktop-managed-cache";
    process.env.DSH_DESKTOP_MANAGED_COMPILE_CACHE = "1";
    applyWebviewBoot({
      webServer: { tapIndex() {}, gzip: null },
      on() {},
      effect(fn) {
        const d = fn();
        if (typeof d === "function") disposers.push(d);
      },
    });
    assert.equal(process.env.NODE_COMPILE_CACHE, undefined, "desktop-managed NODE_COMPILE_CACHE must be scrubbed from child env");
    assert.equal(process.env.DSH_DESKTOP_MANAGED_COMPILE_CACHE, undefined, "marker env must be scrubbed");
    assert.ok(scheduledDelays.every((ms) => ms >= 15000), `expected only deferred idle timers, got ${JSON.stringify(scheduledDelays)}`);

    // 用户自定义 NODE_COMPILE_CACHE（无代管标记）不得被清除
    process.env.NODE_COMPILE_CACHE = "/tmp/user-custom-cache";
    applyWebviewBoot({
      webServer: { tapIndex() {}, gzip: null },
      on() {},
      effect(fn) {
        const d = fn();
        if (typeof d === "function") disposers.push(d);
      },
    });
    assert.equal(process.env.NODE_COMPILE_CACHE, "/tmp/user-custom-cache", "user-configured NODE_COMPILE_CACHE must be preserved");

    // 升级安全门控：若未来 DSH 移除或只读化 webServer.gzip，tapIndex 必须退回 stripComboPreloads，绝不改写 bootstrap script src 导致 404
    let tapWithoutGzip = null;
    applyWebviewBoot({
      webServer: {
        tapIndex(fn) { tapWithoutGzip = fn; },
      },
      on() {},
      effect(fn) {
        const d = fn();
        if (typeof d === "function") disposers.push(d);
      },
    });
    const upgradeHtml = [
      "<!doctype html><html><head>",
      '<link rel="preload" as="script" href="/plugins/??a/client.js&amp;rev=1">',
      '<script src="/plugins/??boot/client.js&amp;rev=1"></script>',
      "</head><body></body></html>",
    ].join("");
    const degradedHtml = tapWithoutGzip(upgradeHtml);
    assert.equal(degradedHtml.includes('rel="preload"'), false, "raw preload must still be stripped when gzip hook is unavailable");
    assert.equal(degradedHtml.includes("__dsh_combo_"), false, "must NOT rewrite script src to short alias when server middleware is inactive");
    assert.ok(degradedHtml.includes('<script src="/plugins/??boot/client.js&amp;rev=1"></script>'), "bootstrap script src must remain intact for fallback");

    // 当 webServer.gzip 可写并成功挂载时，tapIndex 才启用短路径改写，卸载后自动恢复降级
    let tapWithGzip = null;
    const gzipDisposers = [];
    const writableWebServer = {
      tapIndex(fn) { tapWithGzip = fn; },
      gzip: null,
    };
    applyWebviewBoot({
      webServer: writableWebServer,
      on() {},
      effect(fn) {
        const d = fn();
        if (typeof d === "function") gzipDisposers.push(d);
      },
    });
    const activeHtml = tapWithGzip(upgradeHtml);
    assert.ok(activeHtml.includes("__dsh_combo_"), "active gzip middleware must enable short alias rewrite");
    for (const d of gzipDisposers) d();
    assert.equal(tapWithGzip(upgradeHtml).includes("__dsh_combo_"), false, "disposed middleware must disable short alias rewrite");
  } finally {
    for (const d of disposers) d();
    globalThis.setTimeout = origSetTimeout;
    globalThis.clearTimeout = origClearTimeout;
    if (prevCache === undefined) delete process.env.NODE_COMPILE_CACHE;
    else process.env.NODE_COMPILE_CACHE = prevCache;
    if (prevManaged === undefined) delete process.env.DSH_DESKTOP_MANAGED_COMPILE_CACHE;
    else process.env.DSH_DESKTOP_MANAGED_COMPILE_CACHE = prevManaged;
  }
}

// 验证短路径 combo 别名映射、HTML 预加载重写、服务端透明路由重写与客户端 <script src> 热路径 + XHR 回退
{
  const reg = createComboAliasRegistry(2);
  const bootCombo = "/plugins/??@deepseek-ai/dsh-client-modules/client.js&rev=boot1";
  const appCombo1 = "plugins/??@deepseek-ai/dsh-a/client.js,@deepseek-ai/dsh-b/client.js&rev=app1";
  const appCombo2 = "/plugins/??@deepseek-ai/dsh-c/client.js&rev=app2";

  const shortBoot = reg.register(bootCombo);
  const shortApp1 = reg.register(appCombo1);
  assert.match(shortBoot, /^\/plugins\/__dsh_combo_[a-f0-9]{24}\.js$/);
  assert.equal(reg.register("/" + appCombo1), shortApp1, "leading slash normalization must produce identical short alias");
  assert.equal(reg.resolve(shortBoot), bootCombo);
  assert.equal(reg.resolve(shortApp1), "/" + appCombo1);
  // 达到容量上限 2 时淘汰最早条目
  const shortApp2 = reg.register(appCombo2);
  assert.equal(reg.size, 2);
  assert.equal(reg.resolve(shortBoot), "");
  assert.equal(reg.resolve(shortApp2), appCombo2);

  // 服务端中间件重写 GET/HEAD 短路径，放行未知路径与非 GET/HEAD
  const mw = createLoopbackWebViewMiddleware(reg);
  const getReq = { method: "GET", url: shortApp1, headers: {} };
  let nextCalls = 0;
  mw(getReq, {}, () => { nextCalls++; });
  assert.equal(nextCalls, 1);
  assert.equal(getReq.url, "/" + appCombo1);

  const headReq = { method: "HEAD", url: shortApp2 + "?v=1", headers: {} };
  mw(headReq, {}, () => { nextCalls++; });
  assert.equal(headReq.url, appCombo2);

  const postReq = { method: "POST", url: shortApp1, headers: {} };
  mw(postReq, {}, () => { nextCalls++; });
  assert.equal(postReq.url, shortApp1, "POST must not be rewritten");

  const unknownReq = { method: "GET", url: "/plugins/__dsh_combo_000000000000000000000000.js", headers: {} };
  mw(unknownReq, {}, () => { nextCalls++; });
  assert.equal(unknownReq.url, "/plugins/__dsh_combo_000000000000000000000000.js");

  // HTML 重写：剥离原始长 preload、改写静态 bootstrap script src、仅对 batches 注入短 preload 与别名表（不得把单包 rows 误加入 preload）
  const htmlReg = createComboAliasRegistry();
  const singleRowUrl = "plugins/??@deepseek-ai/dsh-single-row/client.js&rev=r1";
  const sampleHtml = [
    "<!doctype html><html><head>",
    `<link rel="preload" as="script" href="/${appCombo1.replaceAll("&", "&amp;")}">`,
    `<script src="${bootCombo.replaceAll("&", "&amp;")}"></script>`,
    `<script>globalThis["__DSH_BOOT__"] = ${JSON.stringify({
      batches: [{ phase: "application", url: appCombo1, members: ["@deepseek-ai/dsh-a", "@deepseek-ai/dsh-b"] }],
      rows: [{ id: "@deepseek-ai/dsh-single-row", url: singleRowUrl }],
    })}</script>`,
    "<script>globalThis.__DSH_BOOT_KICK__&&globalThis.__DSH_BOOT_KICK__();</script>",
    "</head><body></body></html>",
  ].join("");
  const enhanced = enhanceIndexHtmlWithComboAliases(sampleHtml, htmlReg);
  const expectedShortBoot = htmlReg.register(bootCombo);
  const expectedShortApp1 = htmlReg.register(appCombo1);
  assert.equal(enhanced.includes(`href="/${appCombo1.replaceAll("&", "&amp;")}"`), false, "raw long preload must be stripped");
  assert.ok(enhanced.includes(`<script src="${expectedShortBoot}"></script>`), "static bootstrap script src must use short path");
  assert.ok(enhanced.includes(`<link rel="preload" as="script" href="${expectedShortApp1}">`), "application batch must emit short native preload");
  assert.equal((enhanced.match(/<link rel="preload" as="script"/g) || []).length, 1, "must emit preload ONLY for application batches, not per-plugin rows");
  assert.equal(htmlReg.size, 2, "must register ONLY bootstrap + application batches");
  assert.ok(enhanced.includes("__DSH_COMBO_ALIASES__"), "alias map must be injected");
  assert.ok(
    enhanced.indexOf("__DSH_COMBO_ALIASES__") < enhanced.indexOf("__DSH_BOOT_KICK__"),
    "alias map must appear before __DSH_BOOT_KICK__",
  );

  // 客户端热路径：有短别名且具备真实 DOM script 能力时走原生 <script src>，不触发 XHR/eval；失败时回退 XHR
  const appendedScripts = [];
  const xhrRequests = [];
  function FakeScript() {
    this._src = "";
    this._listeners = { load: [], error: [] };
  }
  Object.defineProperty(FakeScript.prototype, "src", {
    configurable: true,
    enumerable: true,
    get() { return this._src; },
    set(v) { this._src = String(v); },
  });
  FakeScript.prototype.addEventListener = function (type, fn) {
    (this._listeners[type] ||= []).push(fn);
  };
  FakeScript.prototype.removeEventListener = function (type, fn) {
    const list = this._listeners[type];
    if (!list) return;
    const idx = list.indexOf(fn);
    if (idx >= 0) list.splice(idx, 1);
  };
  FakeScript.prototype.dispatch = function (type) {
    for (const fn of [...(this._listeners[type] || [])]) fn();
  };

  function FakeNode() {}
  FakeNode.prototype.appendChild = function (child) {
    appendedScripts.push(child);
    child.parentNode = { removeChild() {} };
    return child;
  };
  const head = new FakeNode();
  const prevNode = globalThis.Node;
  const prevElement = globalThis.Element;
  const prevXHR = globalThis.XMLHttpRequest;
  const prevBoot = globalThis.__DSH_BOOT__;
  const prevAliases = globalThis.__DSH_COMBO_ALIASES__;
  try {
    globalThis.HTMLScriptElement = FakeScript;
    globalThis.Node = FakeNode;
    globalThis.Element = undefined;
    globalThis.document = {
      head,
      documentElement: { dataset: {} },
      createElement(tag) {
        assert.equal(tag, "script");
        return new FakeScript();
      },
    };
    globalThis.__DSH_COMBO_ALIASES__ = {
      [appCombo1]: expectedShortApp1,
    };
    globalThis.__DSH_BOOT__ = {
      batches: [{ phase: "application", url: appCombo1 }],
    };
    globalThis.XMLHttpRequest = function FakeXHR() {
      this.open = (_m, url) => { this._url = url; xhrRequests.push(url); };
      this.send = () => {
        this.status = 200;
        this.responseText = "globalThis.__fallbackEvalRan = true;";
        queueMicrotask(() => this.onload && this.onload());
      };
    };

    (0, eval)(table[0].text);
    // prefetchBootBatches 命中短别名后不得再发 XHR
    globalThis.__DSH_BOOT_KICK__();
    assert.equal(xhrRequests.length, 0, "short-aliased boot batches must not duplicate-download via XHR");

    // 1) 热路径成功：走原生 <script src="/plugins/__dsh_combo_...">
    const p1 = globalThis.__DSH_TRANSPORT__.loadBundle(appCombo1);
    assert.equal(appendedScripts.length, 1);
    assert.equal(appendedScripts[0]._src, expectedShortApp1);
    assert.equal(xhrRequests.length, 0);
    appendedScripts[0].dispatch("load");
    await p1;

    // 2) <script> 加载失败时自动回退到 XHR + eval
    const failCombo = "plugins/??@deepseek-ai/dsh-fail/client.js&rev=f1";
    const shortFail = htmlReg.register(failCombo);
    globalThis.__DSH_COMBO_ALIASES__[failCombo] = shortFail;
    globalThis.__fallbackEvalRan = false;
    const p2 = globalThis.__DSH_TRANSPORT__.loadBundle(failCombo);
    assert.equal(appendedScripts.length, 2);
    assert.equal(appendedScripts[1]._src, shortFail);
    appendedScripts[1].dispatch("error");
    await p2;
    assert.equal(xhrRequests.length, 1);
    assert.equal(xhrRequests[0], "/" + failCombo);
    assert.equal(globalThis.__fallbackEvalRan, true);
  } finally {
    globalThis.Node = prevNode;
    globalThis.Element = prevElement;
    globalThis.XMLHttpRequest = prevXHR;
    globalThis.__DSH_BOOT__ = prevBoot;
    globalThis.__DSH_COMBO_ALIASES__ = prevAliases;
    delete globalThis.__fallbackEvalRan;
  }
}

console.log("webview boot hook order ok");
