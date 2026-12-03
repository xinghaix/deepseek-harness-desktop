/** Desktop WebView boot overlay for DSH's client combo loader. */
import { createHash } from "node:crypto";

export const name = "desktop-webview-boot";
export const inject = ["webServer"];

// WKWebView cannot load long combo <script src="/plugins/??...">.
// Primary fast path: server maps long combo URLs to short immutable paths
// (/plugins/__dsh_combo_<hash>.js) so WKWebView loads them via native
// <script src> (enabling off-main-thread parsing and JSC bytecode cache).
// Fallback fast path: one XHR of the full combo + eval (desktop raises Node
// max-http-header-size so this no longer 431s). Slow path: on 431, expand to
// per-package ?? URLs with bounded concurrency.
const COMBO_ALIAS_PREFIX = "/plugins/__dsh_combo_";
const COMBO_ALIAS_SUFFIX = ".js";
const COMBO_ALIAS_MAX_ENTRIES = 128;

const LOAD_BUNDLE = `(function () {
  var CONCURRENCY = 8;
  var xhrCache = Object.create(null);
  var scriptLoadCache = Object.create(null);
  var origSrcDesc = typeof HTMLScriptElement !== "undefined" && HTMLScriptElement.prototype
    ? Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, "src")
    : null;
  var origSrcSet = origSrcDesc && typeof origSrcDesc.set === "function" ? origSrcDesc.set : null;
  var origAppendChild = typeof Node !== "undefined" && Node.prototype && typeof Node.prototype.appendChild === "function"
    ? Node.prototype.appendChild
    : null;

  function parseCombo(url) {
    var text = String(url == null ? "" : url);
    var at = text.indexOf("??");
    if (at === -1) return null;
    var head = text.slice(0, at + 2);
    var rest = text.slice(at + 2);
    var amp = rest.indexOf("&");
    var list = amp === -1 ? rest : rest.slice(0, amp);
    var suffix = amp === -1 ? "" : rest.slice(amp);
    var pkgs = list.split(",").filter(Boolean);
    if (!pkgs.length) return null;
    return { head: head, pkgs: pkgs, suffix: suffix };
  }

  function packageURLs(url) {
    var parsed = parseCombo(url);
    if (!parsed) return [String(url)];
    return parsed.pkgs.map(function (pkg) {
      return parsed.head + pkg + parsed.suffix;
    });
  }

  function cacheKey(url) {
    var text = String(url == null ? "" : url);
    var at = text.indexOf("plugins/??");
    return at === -1 ? text : text.slice(at);
  }

  function requestURL(url) {
    var text = String(url == null ? "" : url);
    return text.indexOf("plugins/??") === 0 ? "/" + text : text;
  }

  function fetchViaXHR(url) {
    var key = cacheKey(url);
    var reqUrl = requestURL(url);
    if (xhrCache[key]) return xhrCache[key];
    var pending = new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open("GET", reqUrl);
      xhr.onload = function () {
        if (xhr.status !== 200) {
          delete xhrCache[key];
          var err = new Error("desktop-webview-boot: xhr " + xhr.status + " for " + reqUrl);
          err.status = xhr.status;
          reject(err);
          return;
        }
        resolve(xhr.responseText);
      };
      xhr.onerror = function () {
        delete xhrCache[key];
        reject(new Error("desktop-webview-boot: xhr network error for " + reqUrl));
      };
      xhr.send();
    });
    xhrCache[key] = pending;
    return pending;
  }

  var scProxy = globalThis.__DSH_DESKTOP_SHORTCUTS_PROXY__ = globalThis.__DSH_DESKTOP_SHORTCUTS_PROXY__ || (function () {
    var nav = typeof navigator !== "undefined" ? navigator : null;
    var ua = String((nav && (nav.platform || nav.userAgent)) || "");
    var datasetPlatform = /Mac|iPhone|iPod|iPad/i.test(ua) ? "darwin" : (/Win/i.test(ua) ? "win32" : "linux");
    var proxy = {
      service: null,
      delegate: null,
      pendingDefinitions: null,
      pendingGets: [],
      configListeners: [],
      keyboardListeners: [],
      datasetPlatform: datasetPlatform,
      shortcuts: {
        get: function (defs) {
          if (Array.isArray(defs)) proxy.pendingDefinitions = defs;
          if (proxy.delegate && proxy.delegate.shortcuts) {
            return proxy.delegate.shortcuts.get(defs);
          }
          return new Promise(function (resolve) {
            proxy.pendingGets.push({ defs: defs, resolve: resolve });
          });
        },
        edit: function (op, rev) {
          if (proxy.delegate && proxy.delegate.shortcuts) {
            return proxy.delegate.shortcuts.edit(op, rev);
          }
          return Promise.resolve({ status: "not-ready" });
        },
        subscribe: function (fn) {
          if (typeof fn === "function" && proxy.configListeners.indexOf(fn) === -1) {
            proxy.configListeners.push(fn);
          }
          var off = proxy.delegate && proxy.delegate.shortcuts ? proxy.delegate.shortcuts.subscribe(fn) : null;
          return function () {
            var idx = proxy.configListeners.indexOf(fn);
            if (idx !== -1) proxy.configListeners.splice(idx, 1);
            if (typeof off === "function") off();
          };
        },
        recording: function (active) {
          if (proxy.delegate && proxy.delegate.shortcuts) {
            return proxy.delegate.shortcuts.recording(active);
          }
          return Promise.resolve();
        }
      },
      keyboard: {
        closeWindow: function () {
          if (proxy.delegate && proxy.delegate.keyboard) {
            return proxy.delegate.keyboard.closeWindow();
          }
          return Promise.resolve();
        },
        subscribe: function (fn) {
          if (typeof fn === "function" && proxy.keyboardListeners.indexOf(fn) === -1) {
            proxy.keyboardListeners.push(fn);
          }
          var off = proxy.delegate && proxy.delegate.keyboard ? proxy.delegate.keyboard.subscribe(fn) : null;
          return function () {
            var idx = proxy.keyboardListeners.indexOf(fn);
            if (idx !== -1) proxy.keyboardListeners.splice(idx, 1);
            if (typeof off === "function") off();
          };
        }
      },
      wrapFactory: function (origFactory, req) {
        var customWrap = globalThis.__DSH_DESKTOP_WRAP_SHORTCUTS_FACTORY__;
        if (typeof customWrap === "function" && customWrap !== proxy.wrapFactory) {
          return customWrap(origFactory, req);
        }
        var mod = origFactory(req);
        var OrigService = typeof mod === "function" ? mod : (mod && (mod.ShortcutsService || mod.default));
        if (typeof OrigService !== "function") return mod;
        class DesktopBridgedShortcutsService extends OrigService {
          constructor(ctx) {
            var docEl = typeof document !== "undefined" ? document.documentElement : null;
            var hadPlatformAttr = docEl && typeof docEl.hasAttribute === "function" ? docEl.hasAttribute("data-platform") : false;
            var prevPlatformAttr = docEl && hadPlatformAttr && typeof docEl.getAttribute === "function" ? docEl.getAttribute("data-platform") : null;
            var prevDatasetPlatform = docEl && docEl.dataset ? docEl.dataset.platform : undefined;
            var hadDshDesktop = typeof window !== "undefined" && Object.prototype.hasOwnProperty.call(window, "dshDesktop");
            var prevDshDesktop = typeof window !== "undefined" ? window.dshDesktop : undefined;
            if (docEl && docEl.dataset) {
              docEl.dataset.platform = proxy.datasetPlatform;
            } else if (docEl && typeof docEl.setAttribute === "function") {
              docEl.setAttribute("data-platform", proxy.datasetPlatform);
            }
            if (typeof window !== "undefined") {
              window.dshDesktop = Object.assign(
                {},
                prevDshDesktop && typeof prevDshDesktop === "object" ? prevDshDesktop : {},
                { shortcuts: proxy.shortcuts, keyboard: proxy.keyboard }
              );
            }
            try {
              super(ctx);
            } finally {
              if (docEl && docEl.dataset) {
                if (hadPlatformAttr && prevPlatformAttr !== null) {
                  docEl.dataset.platform = prevPlatformAttr;
                } else if (prevDatasetPlatform !== undefined) {
                  docEl.dataset.platform = prevDatasetPlatform;
                } else {
                  try { delete docEl.dataset.platform; } catch (_) {}
                  if (typeof docEl.removeAttribute === "function") docEl.removeAttribute("data-platform");
                }
              } else if (docEl && typeof docEl.removeAttribute === "function") {
                if (hadPlatformAttr && prevPlatformAttr !== null) {
                  docEl.setAttribute("data-platform", prevPlatformAttr);
                } else {
                  docEl.removeAttribute("data-platform");
                }
              }
              if (typeof window !== "undefined") {
                if (hadDshDesktop) {
                  window.dshDesktop = prevDshDesktop;
                } else {
                  delete window.dshDesktop;
                }
              }
            }
            if (!this.ctx && ctx) {
              this.ctx = ctx;
            }
            proxy.service = this;
            if (proxy.delegate && typeof proxy.delegate.attachService === "function") {
              try { proxy.delegate.attachService(this); } catch (_) {}
            }
            if (typeof this.__dshDesktopCommandsDispose !== "function" && typeof this.__dshDesktopBootCommandsDispose !== "function") {
              var self = this;
              var bootSpecs = [
                {
                  id: "desktop.quit",
                  zh: "退出",
                  en: "Quit",
                  aliases: ["quit", "exit", "退出", "退出应用"],
                  defaults: {
                    "desktop:macos": { code: "KeyQ", modifiers: ["primary"] },
                    "desktop:windows": { code: "KeyQ", modifiers: ["primary"] },
                    "desktop:linux": { code: "KeyQ", modifiers: ["primary"] }
                  }
                }
              ];
              if (proxy.datasetPlatform === "darwin") {
                bootSpecs.push(
                  {
                    id: "desktop.hide",
                    zh: "隐藏应用",
                    en: "Hide App",
                    aliases: ["hide", "hide app", "隐藏", "隐藏应用"],
                    defaults: {
                      "desktop:macos": { code: "KeyH", modifiers: ["primary"] }
                    }
                  },
                  {
                    id: "desktop.hideOthers",
                    zh: "隐藏其他",
                    en: "Hide Others",
                    aliases: ["hide others", "隐藏其他", "隐藏其它"],
                    defaults: {
                      "desktop:macos": { code: "KeyH", modifiers: ["primary", "alt"] }
                    }
                  }
                );
              }
              var bootDisposers = [];
              for (var bi = 0; bi < bootSpecs.length; bi++) {
                (function (spec) {
                  try {
                    var d = self.register({
                      id: spec.id,
                      label: function () {
                        var localeSvc = null;
                        try {
                          var c = ctx || self.ctx;
                          localeSvc = (c && typeof c.get === "function" ? c.get("locale") : null) || (c ? c.locale : null);
                        } catch (_) {}
                        var snap = localeSvc && typeof localeSvc.getSnapshot === "function"
                          ? localeSvc.getSnapshot()
                          : null;
                        var snapLang = typeof snap === "string" ? snap : (snap && typeof snap.active === "string" ? snap.active : "");
                        var docLang = typeof document !== "undefined" && document.documentElement ? (document.documentElement.lang || "") : "";
                        var navLang = typeof navigator !== "undefined" ? (navigator.language || "") : "";
                        var activeLang = snapLang || docLang || navLang || "";
                        return String(activeLang).toLowerCase().indexOf("zh") === 0 ? spec.zh : spec.en;
                      },
                      aliases: spec.aliases,
                      defaults: spec.defaults,
                      regions: ["page", "editable", "terminal"],
                      modals: ["settings", "shortcuts", "other"],
                      resolve: function () {
                        return { status: "pass" };
                      }
                    });
                    if (typeof d === "function") bootDisposers.push(d);
                  } catch (_) {}
                })(bootSpecs[bi]);
              }
              this.__dshDesktopBootCommandsDispose = function () {
                delete self.__dshDesktopBootCommandsDispose;
                for (var di = 0; di < bootDisposers.length; di++) {
                  try { bootDisposers[di](); } catch (_) {}
                }
              };
            }
          }
          register(command) {
            if (command && typeof command.id === "string" && command.id.indexOf("desktop.") === 0 && command.defaults && command.defaults["desktop:linux"]) {
              var linuxDefault = command.defaults["desktop:linux"];
              var safeDefaults = Object.assign({}, command.defaults);
              delete safeDefaults["desktop:linux"];
              var patchedCommand = Object.assign({}, command, { defaults: safeDefaults });
              var dispose = super.register(patchedCommand);
              patchedCommand.defaults["desktop:linux"] = linuxDefault;
              if (this.registry && typeof this.registry.refreshLabels === "function") {
                this.registry.refreshLabels();
              }
              if (typeof this.syncDefinitions === "function") {
                try { this.syncDefinitions(); } catch (_) {}
              }
              return dispose;
            }
            return super.register(command);
          }
        }
        for (var k of Object.keys(OrigService)) {
          try { DesktopBridgedShortcutsService[k] = OrigService[k]; } catch (_) {}
        }
        DesktopBridgedShortcutsService.ShortcutsService = DesktopBridgedShortcutsService;
        DesktopBridgedShortcutsService.default = DesktopBridgedShortcutsService;
        if (typeof mod === "function") {
          return DesktopBridgedShortcutsService;
        }
        var wrappedMod = Object.create(null);
        Object.defineProperty(wrappedMod, Symbol.toStringTag, { value: "Module" });
        for (var mk of Object.keys(mod)) wrappedMod[mk] = mod[mk];
        wrappedMod.ShortcutsService = DesktopBridgedShortcutsService;
        wrappedMod.default = DesktopBridgedShortcutsService;
        return wrappedMod;
      },
      wrapUiFactory: function (origFactory, req) {
        var OrigMap = globalThis.Map;
        if (typeof OrigMap === "function" && typeof Proxy === "function") {
          try {
            globalThis.Map = new Proxy(OrigMap, {
              construct: function (Target, args, newTarget) {
                var m = Reflect.construct(Target, args, newTarget);
                try {
                  if (m && typeof m.get === "function" && typeof m.set === "function" && m.get("shortcuts.open") === 0 && typeof m.get("page.close") === "number") {
                    m.set("settings.open", 0.1);
                    m.set("page.close", 0.2);
                    m.set("desktop.quit", 0.3);
                    m.set("desktop.hide", 0.4);
                    m.set("desktop.hideOthers", 0.5);
                  }
                } catch (_) {}
                return m;
              }
            });
          } catch (_) {}
        }
        try {
          return origFactory(req);
        } finally {
          if (typeof OrigMap === "function") {
            globalThis.Map = OrigMap;
          }
        }
      }
    };
    return proxy;
  })();

  function wrapShortcutsSpec(spec) {
    if (!spec || typeof spec.factory !== "function" || spec.factory.__dshDesktopWrapped) {
      return spec;
    }
    if (spec.id === "@deepseek-ai/dsh-client-shortcuts") {
      var origFactory = spec.factory;
      var wrappedFactory = function (require) {
        return scProxy.wrapFactory(origFactory, require);
      };
      wrappedFactory.__dshDesktopWrapped = true;
      return Object.assign({}, spec, { factory: wrappedFactory });
    }
    if (spec.id === "@deepseek-ai/dsh-client-ui-shortcuts") {
      var origUiFactory = spec.factory;
      var wrappedUiFactory = function (require) {
        return scProxy.wrapUiFactory(origUiFactory, require);
      };
      wrappedUiFactory.__dshDesktopWrapped = true;
      return Object.assign({}, spec, { factory: wrappedUiFactory });
    }
    return spec;
  }

  function hookModuleLoader() {
    var loader = globalThis["__" + "ModuleLoader__"];
    if (!loader) return;
    if (Array.isArray(loader.pendingQueue)) {
      for (var i = 0; i < loader.pendingQueue.length; i++) {
        loader.pendingQueue[i] = wrapShortcutsSpec(loader.pendingQueue[i]);
      }
    }
    if (typeof loader.load === "function" && !loader.load.__dshDesktopShortcutsHooked) {
      var origLoad = loader.load;
      var wrappedLoad = function (spec) {
        return origLoad.call(this, wrapShortcutsSpec(spec));
      };
      wrappedLoad.__dshDesktopShortcutsHooked = true;
      loader.load = wrappedLoad;
    }
    if (typeof loader.create === "function" && !loader.create.__dshDesktopShortcutsCreateHooked) {
      var origCreate = loader.create;
      var wrappedCreate = function () {
        var res = origCreate.apply(this, arguments);
        hookModuleLoader();
        return res;
      };
      wrappedCreate.__dshDesktopShortcutsCreateHooked = true;
      loader.create = wrappedCreate;
    }
  }
  hookModuleLoader();

  function resolveShortComboURL(url) {
    var aliases = globalThis.__DSH_COMBO_ALIASES__;
    if (!aliases || typeof aliases !== "object") return "";
    var key = cacheKey(url);
    var shortUrl = aliases[key];
    return typeof shortUrl === "string" && shortUrl.indexOf("/plugins/__dsh_combo_") === 0 ? shortUrl : "";
  }

  function canLoadViaScriptTag() {
    return (
      typeof document !== "undefined" &&
      document &&
      typeof document.createElement === "function" &&
      Boolean(document.head || document.documentElement) &&
      typeof origSrcSet === "function" &&
      typeof origAppendChild === "function"
    );
  }

  function loadViaScriptTag(shortUrl) {
    if (scriptLoadCache[shortUrl]) return scriptLoadCache[shortUrl];
    var pending = new Promise(function (resolve, reject) {
      var container = document.head || document.documentElement;
      if (!container) {
        delete scriptLoadCache[shortUrl];
        reject(new Error("desktop-webview-boot: no script container for " + shortUrl));
        return;
      }
      hookModuleLoader();
      var script = document.createElement("script");
      script.async = true;
      var settled = false;
      function cleanup() {
        if (typeof script.removeEventListener === "function") {
          script.removeEventListener("load", onLoad);
          script.removeEventListener("error", onError);
        } else {
          script.onload = null;
          script.onerror = null;
        }
      }
      function onLoad() {
        if (settled) return;
        settled = true;
        cleanup();
        hookModuleLoader();
        resolve();
      }
      function onError() {
        if (settled) return;
        settled = true;
        cleanup();
        delete scriptLoadCache[shortUrl];
        try {
          if (script.parentNode) script.parentNode.removeChild(script);
        } catch (_) {}
        reject(new Error("desktop-webview-boot: script load error for " + shortUrl));
      }
      if (typeof script.addEventListener === "function") {
        script.addEventListener("load", onLoad);
        script.addEventListener("error", onError);
      } else {
        script.onload = onLoad;
        script.onerror = onError;
      }
      try {
        origSrcSet.call(script, shortUrl);
        origAppendChild.call(container, script);
      } catch (err) {
        onError();
      }
    });
    scriptLoadCache[shortUrl] = pending;
    return pending;
  }

  function loadViaXHR(url) {
    var key = cacheKey(url);
    return fetchViaXHR(url).then(function (source) {
      delete xhrCache[key];
      hookModuleLoader();
      (0, eval)(source);
      hookModuleLoader();
    });
  }

  function loadViaXHRWithFallback(url) {
    return loadViaXHR(url).catch(function (err) {
      if (!err || err.status !== 431) throw err;
      return loadParallel(url);
    });
  }

  function mapPool(items, limit, worker) {
    if (!items.length) return Promise.resolve([]);
    var i = 0;
    var active = 0;
    return new Promise(function (resolve, reject) {
      var settled = false;
      function fail(err) {
        if (settled) return;
        settled = true;
        reject(err);
      }
      function kick() {
        if (settled) return;
        while (active < limit && i < items.length) {
          active++;
          Promise.resolve(worker(items[i++])).then(function () {
            active--;
            if (i >= items.length && active === 0) {
              settled = true;
              resolve();
            } else {
              kick();
            }
          }, fail);
        }
      }
      kick();
    });
  }

  function loadParallel(url) {
    return mapPool(packageURLs(url), CONCURRENCY, loadViaXHR);
  }

  function loadBundle(url) {
    var shortUrl = resolveShortComboURL(url);
    if (shortUrl && canLoadViaScriptTag()) {
      return loadViaScriptTag(shortUrl).catch(function () {
        return loadViaXHRWithFallback(url);
      });
    }
    return loadViaXHRWithFallback(url);
  }

  // 在 <head> 注入的 __DSH_BOOT__.batches 就绪后立即预取：
  // 命中服务端短路径别名时已由原生 <link rel="preload" as="script"> 预加载进 WebKit 缓存，
  // 避免 XHR 重复下载并分配大块 JS 字符串；无别名时回退 XHR 并发预取。
  function prefetchBootBatches() {
    hookModuleLoader();
    var boot = globalThis.__DSH_BOOT__;
    var batches = boot && Array.isArray(boot.batches) ? boot.batches : null;
    if (!batches) return;
    var useScriptTag = canLoadViaScriptTag();
    for (var i = 0; i < batches.length; i++) {
      var batch = batches[i];
      if (!batch || typeof batch.url !== "string" || !batch.url) continue;
      if (useScriptTag && resolveShortComboURL(batch.url)) continue;
      fetchViaXHR(batch.url).catch(function () {});
    }
  }
  globalThis.__DSH_BOOT_KICK__ = prefetchBootBatches;
  if (typeof queueMicrotask === "function") {
    queueMicrotask(prefetchBootBatches);
  } else {
    setTimeout(prefetchBootBatches, 0);
  }
  if (typeof setTimeout === "function") {
    setTimeout(function () {
      xhrCache = Object.create(null);
    }, 10000);
  }

  var transport = globalThis.__DSH_TRANSPORT__ = globalThis.__DSH_TRANSPORT__ || {};
  transport.loadBundle = loadBundle;

  var proto = HTMLScriptElement.prototype;
  var desc = Object.getOwnPropertyDescriptor(proto, "src");
  if (desc && desc.set && desc.get) {
    Object.defineProperty(proto, "src", {
      configurable: true,
      enumerable: desc.enumerable,
      get: function () { return this.__dshComboUrl || desc.get.call(this); },
      set: function (value) {
        var text = String(value == null ? "" : value);
        if (text.indexOf("??") !== -1 && text.indexOf("plugins/") !== -1) {
          this.__dshComboUrl = text;
          return;
        }
        desc.set.call(this, value);
      }
    });
  }

  function interceptAppend(orig) {
    return function () {
      var kept = [];
      var lastCombo = null;
      for (var i = 0; i < arguments.length; i++) {
        var el = arguments[i];
        if (el && el.__dshComboUrl) {
          lastCombo = el;
          (function (target, combo) {
            loadBundle(combo).then(function () {
              target.dispatchEvent(new Event("load"));
            }).catch(function () {
              target.dispatchEvent(new Event("error"));
            });
          })(el, el.__dshComboUrl);
        } else {
          kept.push(el);
        }
      }
      if (kept.length === 0) return lastCombo;
      return orig.apply(this, kept);
    };
  }
  if (typeof Element !== "undefined" && Element.prototype.append) {
    Element.prototype.append = interceptAppend(Element.prototype.append);
  }
  if (typeof Node !== "undefined" && Node.prototype.appendChild) {
    Node.prototype.appendChild = interceptAppend(Node.prototype.appendChild);
  }
})();`;

export function normalizeComboRoute(rawUrl) {
  if (typeof rawUrl !== "string") return "";
  const decoded = rawUrl.trim().replaceAll("&amp;", "&");
  const at = decoded.indexOf("plugins/??");
  if (at === -1) return "";
  return "/" + decoded.slice(at);
}

export function createComboAliasRegistry(maxEntries = COMBO_ALIAS_MAX_ENTRIES) {
  const limit = Number.isInteger(maxEntries) && maxEntries > 0 ? maxEntries : COMBO_ALIAS_MAX_ENTRIES;
  const shortToCanonical = new Map();
  return {
    register(rawUrl) {
      const canonical = normalizeComboRoute(rawUrl);
      if (!canonical) return "";
      const hash = createHash("sha256").update(canonical).digest("hex").slice(0, 24);
      const shortPath = `${COMBO_ALIAS_PREFIX}${hash}${COMBO_ALIAS_SUFFIX}`;
      if (shortToCanonical.has(shortPath)) {
        shortToCanonical.delete(shortPath);
      }
      shortToCanonical.set(shortPath, canonical);
      while (shortToCanonical.size > limit) {
        const oldest = shortToCanonical.keys().next().value;
        if (oldest === undefined) break;
        shortToCanonical.delete(oldest);
      }
      return shortPath;
    },
    resolve(rawReqUrl) {
      if (typeof rawReqUrl !== "string" || !rawReqUrl) return "";
      const q = rawReqUrl.indexOf("?");
      const pathname = q === -1 ? rawReqUrl : rawReqUrl.slice(0, q);
      if (!pathname.startsWith(COMBO_ALIAS_PREFIX) || !pathname.endsWith(COMBO_ALIAS_SUFFIX)) {
        return "";
      }
      return shortToCanonical.get(pathname) || "";
    },
    get size() {
      return shortToCanonical.size;
    },
  };
}

export function stripComboPreloads(html) {
  return html.replace(/<link\s+rel="preload"\s+as="script"\s+href="\/?plugins\/\?\?[^"]*">/g, "");
}

function extractJsonArrayAfterKey(text, key) {
  const token = `"${key}":`;
  const at = text.indexOf(token);
  if (at === -1) return null;
  let i = at + token.length;
  while (i < text.length && (text[i] === " " || text[i] === "\t" || text[i] === "\n" || text[i] === "\r")) i++;
  if (text[i] !== "[") return null;
  const start = i;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === "\"") inString = false;
      continue;
    }
    if (ch === "\"") inString = true;
    else if (ch === "[") depth++;
    else if (ch === "]") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

export function enhanceIndexHtmlWithComboAliases(html, registry) {
  if (typeof html !== "string" || !html) return html;
  if (!registry || typeof registry.register !== "function") return stripComboPreloads(html);

  const aliasMap = Object.create(null);
  const preloadSet = new Set();
  const scriptSrcSet = new Set();

  // 1) 精确收集并剥离原始 <link rel="preload" as="script" href="/?plugins/??...">（即真正的 application batches）
  let rewritten = html.replace(
    /<link\s+rel="preload"\s+as="script"\s+href="(\/?plugins\/\?\?[^"]*)">/g,
    (_full, rawHref) => {
      const canonical = normalizeComboRoute(rawHref);
      if (canonical) {
        const shortPath = registry.register(canonical);
        if (shortPath) {
          aliasMap[canonical.slice(1)] = shortPath;
          preloadSet.add(shortPath);
        }
      }
      return "";
    },
  );

  // 2) 把静态 <script src="/?plugins/??...">（bootstrap combo）重写为短路径
  rewritten = rewritten.replace(
    /(<script\b[^>]*\bsrc=")(\/?plugins\/\?\?[^"]*)(")/g,
    (full, prefix, rawSrc, suffix) => {
      const canonical = normalizeComboRoute(rawSrc);
      if (!canonical) return full;
      const shortPath = registry.register(canonical);
      if (!shortPath) return full;
      aliasMap[canonical.slice(1)] = shortPath;
      scriptSrcSet.add(shortPath);
      preloadSet.delete(shortPath);
      return `${prefix}${shortPath}${suffix}`;
    },
  );

  // 3) 精确解析 __DSH_BOOT__.batches（含嵌套数组，仅限 batches，不扫描单包 rows，避免重复预加载）
  const batches = extractJsonArrayAfterKey(html, "batches");
  if (Array.isArray(batches)) {
    for (const batch of batches) {
      const canonical = normalizeComboRoute(batch && batch.url);
      if (!canonical) continue;
      const shortPath = registry.register(canonical);
      if (!shortPath) continue;
      aliasMap[canonical.slice(1)] = shortPath;
      if (!scriptSrcSet.has(shortPath) && batch.phase !== "bootstrap") {
        preloadSet.add(shortPath);
      }
    }
  }

  const aliasKeys = Object.keys(aliasMap);
  if (aliasKeys.length === 0) return rewritten;

  const preloadMarkup = Array.from(preloadSet, (href) => `<link rel="preload" as="script" href="${href}">`).join("");
  const aliasScript = `<script>globalThis.__DSH_COMBO_ALIASES__=Object.assign(globalThis.__DSH_COMBO_ALIASES__||{},${JSON.stringify(aliasMap).replaceAll("<", "\\u003c")});</script>`;
  const injection = `${preloadMarkup}${aliasScript}`;

  const kickMarker = "<script>globalThis.__DSH_BOOT_KICK__";
  const kickAt = rewritten.indexOf(kickMarker);
  if (kickAt !== -1) {
    return rewritten.slice(0, kickAt) + injection + rewritten.slice(kickAt);
  }
  const headCloseAt = rewritten.indexOf("</head>");
  if (headCloseAt !== -1) {
    return rewritten.slice(0, headCloseAt) + injection + rewritten.slice(headCloseAt);
  }
  return injection + rewritten;
}

export function injectLoadBundle(table) {
  for (let i = table.length - 1; i >= 0; i--) {
    if (table[i] && table[i].kind === "script-preload") table.splice(i, 1);
  }
  table.unshift({
    kind: "script",
    placement: "head",
    text: LOAD_BUNDLE,
  });
  table.push({
    kind: "script",
    placement: "head",
    text: "globalThis.__DSH_BOOT_KICK__&&globalThis.__DSH_BOOT_KICK__();",
  });
}

const AUTH_COOKIE_PREFIX = "dsh-auth-";
const AUTH_COOKIE_NAME_RE = /^dsh-auth-[A-Za-z0-9_-]+$/;

// 计算当前回环 Host（如 127.0.0.1:61419）对应的 dsh-auth-* Cookie 名。
export function authCookieNameForHost(rawHost) {
  const host = typeof rawHost === "string" ? rawHost.trim() : "";
  if (!host) return "";
  try {
    const authority = new URL("http://" + host).host;
    if (!authority) return "";
    return AUTH_COOKIE_PREFIX + createHash("sha256").update(authority).digest("base64url");
  } catch {
    return "";
  }
}

// 提取请求头中不属于当前端口的历史 dsh-auth-* 残留 Cookie 并生成立即过期指令。
// RFC 6265 Cookie 按 IP 匹配而不区分端口，每次桌面端换随机端口启动都会在 WebKit
// binarycookies 中沉淀旧 Cookie，定期清理可避免请求头无限膨胀。
// 保持上游 SameSite=Strict 属性不变，不降级 SameSite，也不重签或篡改当前有效 Cookie 的寿命。
export function collectStaleAuthCookies(rawCookie, activeCookieName, maxCount = 32) {
  if (typeof rawCookie !== "string" || !rawCookie || !activeCookieName) return [];
  const expired = [];
  const seen = new Set();
  for (const part of rawCookie.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const name = part.slice(0, eq).trim();
    if (!name || name === activeCookieName || seen.has(name)) continue;
    if (!AUTH_COOKIE_NAME_RE.test(name)) continue;
    seen.add(name);
    expired.push(`${name}=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Strict`);
    if (expired.length >= maxCount) break;
  }
  return expired;
}

function isRootDocumentGet(req) {
  if (!req || req.method !== "GET") return false;
  const url = typeof req.url === "string" ? req.url : "/";
  return url === "/" || url.startsWith("/?") || url === "/index.html" || url.startsWith("/index.html?");
}

function normalizeSetCookieList(existing) {
  if (existing === undefined || existing === null) return [];
  if (Array.isArray(existing)) return existing.map((item) => String(item));
  return [String(existing)];
}

export function createLoopbackWebViewMiddleware(comboAliasRegistry = null) {
  return function loopbackWebViewMiddleware(req, res, next) {
    if (
      comboAliasRegistry &&
      typeof comboAliasRegistry.resolve === "function" &&
      req &&
      (req.method === "GET" || req.method === "HEAD") &&
      typeof req.url === "string"
    ) {
      const resolved = comboAliasRegistry.resolve(req.url);
      if (resolved) {
        req.url = resolved;
      }
    }
    if (res && typeof res.writeHead === "function" && isRootDocumentGet(req)) {
      const activeCookieName = authCookieNameForHost(req.headers && req.headers.host);
      const rawCookie = req.headers && req.headers.cookie;
      const staleCookies = collectStaleAuthCookies(rawCookie, activeCookieName);
      if (staleCookies.length > 0) {
        const origWriteHead = res.writeHead;
        let patched = false;

        res.writeHead = function patchedWriteHead(statusCode, statusMessage, headers) {
          if (!patched && (statusCode === 200 || statusCode === 303)) {
            patched = true;
            let hdrs = headers;
            let msg = statusMessage;
            if (typeof msg === "object" && msg !== null) {
              hdrs = msg;
              msg = undefined;
            }
            const setCookieList = [];
            let setCookieKey = "set-cookie";
            if (hdrs && typeof hdrs === "object") {
              for (const key of Object.keys(hdrs)) {
                if (key.toLowerCase() === "set-cookie") {
                  setCookieKey = key;
                  setCookieList.push(...normalizeSetCookieList(hdrs[key]));
                }
              }
            } else if (typeof res.getHeader === "function") {
              const existing = res.getHeader("set-cookie");
              if (existing !== undefined) {
                setCookieList.push(...normalizeSetCookieList(existing));
              }
            }
            setCookieList.push(...staleCookies);
            if (hdrs && typeof hdrs === "object") {
              hdrs[setCookieKey] = setCookieList.length === 1 ? setCookieList[0] : setCookieList;
            } else if (typeof res.setHeader === "function") {
              res.setHeader("set-cookie", setCookieList.length === 1 ? setCookieList[0] : setCookieList);
            }
            if (msg !== undefined) {
              return origWriteHead.call(this, statusCode, msg, hdrs);
            }
            if (hdrs !== undefined) {
              return origWriteHead.call(this, statusCode, hdrs);
            }
          }
          return origWriteHead.apply(this, arguments);
        };
      }
    }
    next();
  };
}

export function wrapLegacyInternalUpdateCallback(cb) {
  if (typeof cb !== "function" || cb.__dshLegacyInternalUpdateWrapped) {
    return cb;
  }
  if (cb.length < 3) {
    return cb;
  }
  const wrapped = function legacyInternalUpdateCompat(config, maybeNoSave, maybeNext) {
    if (typeof maybeNoSave === "function" && typeof maybeNext !== "function") {
      return cb.call(this, config, false, maybeNoSave);
    }
    return Reflect.apply(cb, this, arguments);
  };
  Object.defineProperty(wrapped, "__dshLegacyInternalUpdateWrapped", {
    value: true,
    configurable: true,
  });
  return wrapped;
}

export function installLegacyInternalUpdateCompat(ctx) {
  const events = ctx?.events;
  if (!events || typeof events._resolve !== "function") {
    return () => {};
  }
  const origResolve = events._resolve;
  const origOn = typeof events.on === "function" ? events.on : null;

  const patchedResolve = function patchedResolve(type, args) {
    const hasThisArg =
      Array.isArray(args) &&
      args.length > 1 &&
      (typeof args[0] === "object" || typeof args[0] === "function");
    const eventName = Array.isArray(args) ? (hasThisArg ? args[1] : args[0]) : undefined;
    const resolved = origResolve.apply(this, arguments);
    if (
      type === "waterfall" &&
      eventName === "internal/update" &&
      Array.isArray(resolved) &&
      Array.isArray(resolved[1])
    ) {
      resolved[1] = resolved[1].map(wrapLegacyInternalUpdateCallback);
    }
    return resolved;
  };

  events._resolve = patchedResolve;

  let patchedOn = null;
  if (origOn) {
    patchedOn = function patchedOn(name, listener, options) {
      if (name === "internal/update" && typeof listener === "function" && listener.length >= 3) {
        listener = wrapLegacyInternalUpdateCallback(listener);
      }
      return origOn.call(this, name, listener, options);
    };
    events.on = patchedOn;
  }

  return () => {
    if (events._resolve === patchedResolve) {
      events._resolve = origResolve;
    }
    if (origOn && patchedOn && events.on === patchedOn) {
      events.on = origOn;
    }
  };
}

export function apply(ctx) {
  // Node.js 在进程初始化时已将 NODE_COMPILE_CACHE 固定到运行时内部；
  // 清除桌面端代管环境变量，防止 bash 工具 / MCP 子进程继承并把无关脚本写入桌面编译缓存目录。
  if (process.env.DSH_DESKTOP_MANAGED_COMPILE_CACHE === "1") {
    delete process.env.NODE_COMPILE_CACHE;
    delete process.env.DSH_DESKTOP_MANAGED_COMPILE_CACHE;
  }

  if (typeof ctx.effect === "function") {
    ctx.effect(
      () => installLegacyInternalUpdateCompat(ctx),
      "desktop-webview-boot:legacy-internal-update-compat",
    );
  } else {
    installLegacyInternalUpdateCompat(ctx);
  }
  const comboAliasRegistry = createComboAliasRegistry();
  let comboAliasActive = false;
  ctx.webServer.tapIndex((html) =>
    comboAliasActive ? enhanceIndexHtmlWithComboAliases(html, comboAliasRegistry) : stripComboPreloads(html),
  );
  ctx.on("webserver/index-inject", injectLoadBundle);

  // 本机回环接口（127.0.0.1 / ::1）传输 13MB+ 客户端插件 combo 包时，
  // 实时 gzip 压缩与浏览器解压开销高达 ~220ms，而回环内存直传仅需 ~22ms；
  // 同时将短路径 /plugins/__dsh_combo_<hash>.js 透明映射回完整 combo 路由（使 WKWebView
  // 得以走原生 <script src> 启用后台编译与 JSC 字节码缓存），并清理历史过期 dsh-auth-* Cookie。
  // 仅当中介挂载成功时才启用短路径改写，未来若 DSH 移除/只读化 webServer.gzip 则自动无感退回 XHR 路径，避免 404。
  if (ctx.webServer && "gzip" in ctx.webServer && typeof ctx.effect === "function") {
    ctx.effect(() => {
      const prevGzip = ctx.webServer.gzip;
      try {
        ctx.webServer.gzip = createLoopbackWebViewMiddleware(comboAliasRegistry);
        comboAliasActive = true;
      } catch {
        comboAliasActive = false;
        return () => {};
      }
      return () => {
        comboAliasActive = false;
        try {
          ctx.webServer.gzip = prevGzip;
        } catch {
          // 忽略只读回退失败
        }
      };
    }, "desktop-webview-boot:disable-loopback-gzip");
  }

  // 启动稳定后再在后台空闲期清理上一代模块缓存并刷新 V8 字节码编译缓存落盘：
  // 1) 不在 +20ms 启动关键路径同步调用 scripts.values()（会触发无用的 source map 构建）
  //    或同步 flushCompileCache()（实测阻塞主线程 ~700ms）；
  // 2) 不设置 --optimize-for-size 或强制同步 gc()，避免首屏交互期 STW 停顿及 JIT 降级。
  if (typeof ctx.effect === "function") {
    ctx.effect(() => {
      const idleMaintenanceTimer = setTimeout(() => {
        try {
          const cm = typeof ctx.get === "function" ? ctx.get("clientModules") : ctx.clientModules;
          if (cm?.previousBatchResponses && typeof cm.previousBatchResponses.clear === "function") {
            cm.previousBatchResponses.clear();
          }
        } catch {
          // 忽略不同 DSH 版本的内部结构差异
        }
        import("node:module")
          .then((mod) => {
            if (typeof mod.flushCompileCache === "function") {
              mod.flushCompileCache();
            }
          })
          .catch(() => {});
      }, 30000);
      if (typeof idleMaintenanceTimer?.unref === "function") idleMaintenanceTimer.unref();

      return () => {
        clearTimeout(idleMaintenanceTimer);
      };
    }, "desktop-webview-boot:warm-caches");
  }
}
