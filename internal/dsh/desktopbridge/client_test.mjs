import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("./lib/client.js", import.meta.url), "utf8");
let clockNow = 10000;
let registration;
const listeners = new Map();
const timers = [];
const scheduleTimer = (fn, delay) => {
  const timer = { fn, delay, cancelled: false };
  timers.push(timer);
  return timer;
};
const cancelTimer = (timer) => {
  if (timer) timer.cancelled = true;
};
const window = {
  addEventListener(name, fn) {
    listeners.set(name, fn);
  },
  removeEventListener(name, fn) {
    if (listeners.get(name) === fn) listeners.delete(name);
  },
  dispatchEvent(event) {
    const fn = listeners.get(event?.type);
    if (typeof fn === "function") fn(event);
    return true;
  },
  __ModuleLoader__: {
    load(value) {
      registration = value;
    },
  },
};
const document = {
  head: { appendChild() {} },
  documentElement: {},
  querySelector() {
    return null;
  },
  querySelectorAll() {
    return [];
  },
  createElement() {
    return { dataset: {}, style: {} };
  },
};

vm.runInNewContext(
  source,
  {
    window,
    document,
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    setTimeout: scheduleTimer,
    clearTimeout: cancelTimer,
    console,
    Date: { now: () => clockNow },
  },
  { filename: "desktop-bridge-client.js" },
);
assert.ok(registration, "client registration missing");
assert.match(source, /CAPABILITIES_SCHEMA/, "capability schema marker missing");
assert.match(source, /ensureDesktopHandshake/, "initial capability handshake missing");
assert.match(source, /http-fallback/, "HTTP fallback mode missing");
assert.match(source, /t\("bridge\.handshake_incompatible"\)/, "incompatible handshake prompt must resolve through the catalog");
assert.match(source, /enhancementDisabled/, "enhancement gate missing");
assert.match(source, /__DSH_DESKTOP_TRANSPORT__/, "negotiated transport state missing");
assert.match(source, /installSessionMenuSlots/, "session menu slot installer missing");
assert.match(source, /sidebar\.workspaces\.session\.menu\.item/, "session menu slot name missing");
assert.doesNotMatch(source, /CopySessionIdMenuItem|deepseek-harness-desktop\.copy-session-id|showCopySessionId|setShowCopySessionId/, "桌面不应再提供复制会话 ID 菜单或设置");
assert.match(source, /DELETE_SESSION_MENU_ORDER/, "delete session menu order missing");
assert.match(source, /deepseek-harness-desktop\.delete-session/, "delete session menu slot id missing");
assert.match(source, /installHoverMessageActions/, "hover message-actions installer missing");
assert.match(source, /pickStickyPrompt/, "sticky prompt picker missing");
assert.match(source, /t\("bridge\.enhanced_hover_title"\)/, "sticky prompt settings label must resolve through the catalog");
assert.match(source, /setHoverMessageActions/, "hover message-actions setter missing");
assert.match(source, /installChatContentVisibility/, "chat content-visibility installer missing");
assert.match(source, /content-visibility:auto/, "chat content-visibility CSS missing");
assert.match(source, /\[data-chat-flow-key\]:not\(\[hidden\]\):not\(\[data-turn-process-hidden\]\):not\(\[data-chat-motion\]\):not\(:empty\)/, "chat content-visibility must exclude hidden/motion/empty flow seats");
assert.match(source, /\[data-chat-flow-key\] \[data-chat-flow-key\].*\[data-chat-flow-key\]:is\(:hover,:focus-within\)\{content-visibility:visible;contain-intrinsic-size:none;\}/, "chat content-visibility must exempt nested and hovered/focused flow seats");
assert.match(source, /\.md-table-wide,\.md-table-wide:hover,\.md-table-wide:focus-visible\{[^}]*width:100% !important;max-width:100% !important;margin-left:0 !important;padding-left:0 !important;padding-bottom:0 !important;overflow-x:auto !important;\}/, "wide markdown table overflow/width reset CSS missing");
assert.match(source, /setChatContentVisibility/, "chat content-visibility setter missing");
assert.match(source, /t\("field\.chat_content_visibility"\)/, "chat content-visibility settings label must resolve through the catalog");
assert.match(source, /setRestoreLastSession/, "setRestoreLastSession setter missing");
assert.match(source, /setRememberWindowSize/, "setRememberWindowSize setter missing");
assert.match(source, /t\("field\.restore_last_session"\)/, "restore_last_session label missing");
assert.match(source, /t\("field\.remember_window_size"\)/, "remember_window_size label missing");
assert.match(source, /installClipboardFallback/, "clipboard fallback installer missing");
assert.match(source, /__DSH_DESKTOP_COPY_TEXT__/, "native clipboard bridge action missing");
assert.match(source, /document.execCommand/, "document.execCommand fallback missing");
assert.match(source, /statusOpen/, "status card collapsible state missing");
assert.match(source, /dshDesktopBridgeStatusHeader/, "collapsible status card header missing");
assert.match(source, /dshDesktopBridgePill/, "status pill badge missing");
assert.match(source, /dshDesktopBridgeHeaderAction/, "compact status header action missing");
assert.doesNotMatch(source, /const looksLikeUpdate = [^\n]*endpoint === "installUpdate"/, "installUpdate returns {ok:true} and must not overwrite update snapshot");
assert.match(source, /installingUpdateRef\.current = true/, "successful installUpdate handoff must silence post-handoff polling disconnect errors");
assert.doesNotMatch(source, /dsh-client-ui-workspace[\\/]lib/, "desktop bridge must not patch the official workspace bundle");

const react = {
  useState: (value) => [value, () => {}],
  useRef: (value) => ({ current: value }),
  useCallback: (fn) => fn,
};
const client = registration.factory((name) => {
  if (name === "react") return react;
  if (name === "react/jsx-runtime") return { jsx() {}, jsxs() {}, Fragment: Symbol("Fragment") };
  throw new Error(`unexpected require ${name}`);
});
const flushMicrotasks = async () => {
  for (let i = 0; i < 4; i += 1) await Promise.resolve();
};
const nextClaimTimer = () => timers.findIndex((timer) => !timer.cancelled && timer.delay >= 500 && timer.delay !== 3500 && timer.delay !== 600);

let snapshot = {
  byId: { "session-queued": { id: "session-queued", running: false } },
  ids: ["session-queued"],
  current: undefined,
};
let listListener = () => {};
let workspaceListener = () => {};
const workspaceSnapshot = { archivedSessionIds: [] };
const reportedSessions = [];
const opened = [];
const warmed = [];
const selectedPanels = [];
let claimResult = "";
let claimRequestId = 0;
let claimCalls = 0;
const ctx = {
  slots: { inject() {} },
  effect(fn) {
    fn();
  },
  get(name) {
    if (name === "uiWorkspace") return this.uiWorkspace;
    if (name === "workspaces") return this.workspaces;
    if (name === "layout") return this.layout;
    return undefined;
  },
  remote: null,
  connection: {
    rpc: {
      call(_channel, method, payload) {
        if (method === "claimOpenSession") {
          claimCalls += 1;
          return Promise.resolve({ ok: true, value: { sessionId: claimResult, requestId: claimRequestId } });
        }
        if (method === "reportSessions") reportedSessions.push(payload);
        if (method === "prefs") {
          return Promise.resolve({ ok: true, value: { trayEnabled: true, traySessionLimit: 5 } });
        }
        return Promise.resolve({ ok: true, value: {} });
      },
    },
  },
  sessions: {
    list: {
      getSnapshot: () => snapshot,
      subscribe(fn) {
        listListener = fn;
        return () => {};
      },
    },
    binding(id) {
      return {
        session: {
          open() {
            warmed.push(id);
            return Promise.resolve();
          },
        },
      };
    },
    open(id) {
      if (!snapshot.byId[id]) throw new Error(`unknown session ${id}`);
      snapshot.current = id;
      opened.push(id);
    },
  },
  layout: {
    selectPanel(panelId) {
      selectedPanels.push(panelId);
    },
  },
  uiWorkspace: {
    openSession(id) {
      if (!snapshot.byId[id]) throw new Error(`unknown session ${id}`);
      snapshot.current = id;
      opened.push(id);
    },
  },
  workspaces: {
    list: {
      getSnapshot: () => workspaceSnapshot,
      subscribe(fn) {
        workspaceListener = fn;
        return () => {};
      },
    },
  },
};
window.__DSH_DESKTOP_OPEN_SESSION_PENDING__ = "session-queued";

client.apply(ctx);
assert.deepEqual(opened, ["session-queued"], "apply must drain a pending WebView request immediately");
assert.equal(window.__DSH_DESKTOP_OPEN_SESSION_PENDING__, "", "apply must consume the pending marker");
opened.length = 0;
snapshot = { byId: {}, ids: [], current: undefined };
const handler = listeners.get("dsh-desktop-open-session");
assert.ok(handler, "open-session listener missing");

// The tray event can arrive before the asynchronous Session-list baseline.
handler({ detail: "session-late" });
await flushMicrotasks();
snapshot = {
  byId: { "session-late": { id: "session-late", running: false } },
  ids: ["session-late"],
  current: undefined,
};
listListener();
await flushMicrotasks();

assert.deepEqual(
  opened,
  ["session-late"],
  "a tray click must be retried when the session list becomes ready",
);

// The official workspace API is required; absence must remain retryable rather
// than silently bypassing layout.selectPanel(null) via sessions.open().
const officialWorkspace = ctx.uiWorkspace;
ctx.uiWorkspace = null;
snapshot = {
  byId: {
    "session-late": { id: "session-late", running: false },
    "session-workspace": { id: "session-workspace", running: false },
  },
  ids: ["session-late", "session-workspace"],
  current: "session-late",
};
handler({ detail: "session-workspace" });
await flushMicrotasks();
assert.deepEqual(opened, ["session-late"], "must not bypass the official workspace navigation API");
ctx.uiWorkspace = officialWorkspace;
listListener();
await flushMicrotasks();
assert.deepEqual(opened, ["session-late", "session-workspace"], "workspace navigation must retry when the service becomes ready");

// The sidebar owns archive state in the workspace controller, not in the
// SessionSummary row. Reports must preserve that bit and deduplicate IDs.
snapshot = {
  byId: {
    first: { id: "session-visible", title: "same title", running: false },
    duplicate: { id: "session-visible", title: "same title", running: false },
    archived: { id: "session-archived", title: "same title", running: false },
    subagent: { id: "session-subagent", title: "same title", running: false, origin: "subagent" },
  },
  ids: ["session-visible", "session-visible", "session-archived", "session-subagent"],
  current: "session-workspace",
};
workspaceSnapshot.archivedSessionIds = ["session-archived"];
listListener();
workspaceListener();
await flushMicrotasks();
const latestReport = reportedSessions[reportedSessions.length - 1];
assert.deepEqual(
  Array.from(latestReport.sessions, (session) => ({
    id: session.id,
    archived: Boolean(session.archived),
    origin: session.origin || "",
  })),
  [
    { id: "session-visible", archived: false, origin: "" },
    { id: "session-archived", archived: true, origin: "" },
    { id: "session-subagent", archived: false, origin: "subagent" },
  ],
  "session reports must deduplicate IDs and preserve authoritative archive state",
);

// The WebView event can also be missed after apply() has already completed.
// A later claim must still reach the navigation queue without another page load.
claimResult = "session-poll";
snapshot = {
  byId: {
    "session-late": { id: "session-late", running: false },
    "session-poll": { id: "session-poll", running: false },
  },
  ids: ["session-late", "session-poll"],
  current: "session-late",
};
const timerIndex = nextClaimTimer();
assert.notEqual(timerIndex, -1, "claim retry timer missing");
const timer = timers.splice(timerIndex, 1)[0];
await timer.fn();
await flushMicrotasks();
assert.ok(claimCalls >= 2, "client must retry claiming pending tray sessions");
assert.deepEqual(
  opened,
  ["session-late", "session-workspace", "session-poll"],
  "a pending tray session must open even when the WebView event was missed",
);

// If polling wins the race, the delayed event for the same request must not
// navigate twice; a later independent click remains allowed.
claimResult = "";
window.__DSH_DESKTOP_OPEN_SESSION_PENDING__ = "session-poll";
handler({ detail: "session-poll" });
assert.equal(window.__DSH_DESKTOP_OPEN_SESSION_PENDING__, "", "delivered event must consume its pending marker");
await flushMicrotasks();
assert.deepEqual(opened, ["session-late", "session-workspace", "session-poll"], "duplicate tray event must be suppressed");

// Event delivery and the immediate claim can race before list.current publishes.
// The same tray click must not invoke the official navigation API twice.
const savedOpenSession = officialWorkspace.openSession;
let holdCurrent = true;
officialWorkspace.openSession = (id) => {
  if (!snapshot.byId[id]) throw new Error(`unknown session ${id}`);
  opened.push(id);
  if (!holdCurrent) snapshot.current = id;
};
claimResult = "session-race";
snapshot = {
  byId: { "session-race": { id: "session-race", running: false } },
  ids: ["session-race"],
  current: undefined,
};
handler({ detail: "session-race" });
await flushMicrotasks();
claimResult = "";
assert.deepEqual(
  opened,
  ["session-late", "session-workspace", "session-poll", "session-race"],
  "event/claim race must not invoke navigation twice",
);
officialWorkspace.openSession = savedOpenSession;
holdCurrent = false;

const backoffDelays = [];
for (let i = 0; i < 7; i += 1) {
  const nextIndex = nextClaimTimer();
  assert.notEqual(nextIndex, -1, "claim poll timer missing during backoff");
  const next = timers.splice(nextIndex, 1)[0];
  backoffDelays.push(next.delay);
  await next.fn();
  await flushMicrotasks();
}
assert.deepEqual(
  backoffDelays,
  [500, 1000, 2000, 4000, 8000, 10000, 10000],
  "idle claim polling must back off and cap its interval",
);

assert.equal(typeof window.__DSH_DESKTOP_OPEN_SESSION__, "function", "ExecJS fast path missing");
assert.match(source, /prefetchSessionHistory/, "history prefetch missing");
assert.match(source, /OPEN_SESSION_WARM_MS/, "idle history warm missing");
assert.match(source, /OPEN_SESSION_WARM_LIMIT/, "recency warm cap missing");
assert.match(source, /trayRecentSessionsEnabled/, "warm must require tray recent sessions");

const openedBeforeCurrent = opened.length;
snapshot = {
  byId: {
    "session-now": { id: "session-now", running: false, updatedAt: 9 },
    "session-other": { id: "session-other", running: false, updatedAt: 8 },
  },
  ids: ["session-now", "session-other"],
  current: "session-now",
};
selectedPanels.length = 0;
handler({ detail: "session-now" });
assert.equal(opened.length, openedBeforeCurrent, "already-current session must not re-run openSession");
assert.deepEqual(selectedPanels, [null], "already-current session must still leave Settings");

const claimsBeforeEvent = claimCalls;
handler({ detail: "session-now" });
await flushMicrotasks();
assert.equal(claimCalls, claimsBeforeEvent, "delivered event must not claim in the click turn");

const openedBeforeFn = opened.length;
window.__DSH_DESKTOP_OPEN_SESSION__("session-other");
assert.deepEqual(opened.slice(openedBeforeFn), ["session-other"], "window open function must navigate");

listListener();
const warmIndex = timers.findIndex((timer) => !timer.cancelled && timer.delay === 3500);
assert.notEqual(warmIndex, -1, "tray history warm timer missing");
await timers.splice(warmIndex, 1)[0].fn();
assert.ok(warmed.includes("session-now"), "idle warm must open history of other tray sessions");

const drainWarmChunks = async () => {
  for (;;) {
    const i = timers.findIndex((timer) => !timer.cancelled && timer.delay === 600);
    if (i === -1) break;
    await timers.splice(i, 1)[0].fn();
  }
};
const byId = {};
for (let i = 0; i < 52; i += 1) {
  const id = `warm-${String(i).padStart(2, "0")}`;
  byId[id] = { id, running: i === 0, updatedAt: i };
}
byId["warm-blank"] = { id: "warm-blank", blank: true, updatedAt: 999 };
byId["warm-current"] = { id: "warm-current", running: false, updatedAt: 1000 };
snapshot = { byId, ids: Object.keys(byId), current: "warm-current" };
listListener();
const capWarmIndex = timers.findIndex((timer) => !timer.cancelled && timer.delay === 3500);
assert.notEqual(capWarmIndex, -1, "recency warm timer missing");
await timers.splice(capWarmIndex, 1)[0].fn();
// 首次预热只处理 1 个会话，其余按 600ms 错峰，避免冷启动瞬间并发轰炸
assert.equal(warmed.filter((id) => id.startsWith("warm-")).length, 1, "warm chunk must stagger 1 session at a time");
await drainWarmChunks();
const newlyWarmed = [...new Set(warmed.filter((id) => id.startsWith("warm-")))];
assert.equal(newlyWarmed.length, 5, "must warm traySessionLimit (default 5) most recent sessions");
assert.ok(newlyWarmed.includes("warm-51"), "newest session must be warmed");
assert.ok(newlyWarmed.includes("warm-47"), "5th-newest session must be warmed");
assert.ok(!newlyWarmed.includes("warm-46"), "6th-newest session must stay outside the default cap");
assert.ok(!newlyWarmed.includes("warm-00"), "oldest session must stay outside the cap even if running");
assert.ok(!newlyWarmed.includes("warm-current"), "current session must not be warmed");
assert.ok(!newlyWarmed.includes("warm-blank"), "blank session must not be warmed");

// 重复的 sessions.list 刷新不应重复对同一会话调用 session.open() 预热
const warmedCountBeforeRepeat = warmed.length;
listListener();
const repeatWarmIndex = timers.findIndex((timer) => !timer.cancelled && timer.delay === 3500);
assert.notEqual(repeatWarmIndex, -1, "repeat warm timer missing");
await timers.splice(repeatWarmIndex, 1)[0].fn();
await drainWarmChunks();
assert.equal(warmed.length, warmedCountBeforeRepeat, "already-warmed sessions must not re-open history on every list tick");

// 窗口隐藏且已完成退避（pollDelay=10000）时应跳过无意义的后台 claimOpenSession 网络请求
const claimsBeforeHidden = claimCalls;
document.hidden = true;
const hiddenPollIndex = nextClaimTimer();
assert.notEqual(hiddenPollIndex, -1, "hidden poll timer missing");
await timers.splice(hiddenPollIndex, 1)[0].fn();
await flushMicrotasks();
assert.equal(claimCalls, claimsBeforeHidden, "hidden idle window must not fire claimOpenSession RPC");
document.hidden = false;

// A late claim is the same delivery, not a second user request. A later
// click on the SAME session with a lost WebView event must still recover.
snapshot = {
  byId: { A: { id: "A" }, B: { id: "B" } },
  ids: ["A", "B"], current: "B",
};
window.__DSH_DESKTOP_OPEN_SESSION__("A", 41);
assert.equal(snapshot.current, "A");
clockNow += 2000;
ctx.uiWorkspace.openSession("B");
claimResult = "A";
claimRequestId = 41;
await timers.splice(nextClaimTimer(), 1)[0].fn();
await flushMicrotasks();
assert.equal(snapshot.current, "B", "delayed claim must not undo later sidebar navigation");
claimRequestId = 42;
await timers.splice(nextClaimTimer(), 1)[0].fn();
await flushMicrotasks();
assert.equal(snapshot.current, "A", "new same-ID tray click must recover when its event is lost");

// An older claim can be in flight when a newer event is delivered. Neither its
// response nor a delayed event for it may override the newer request.
claimResult = "A";
claimRequestId = 44;
timers.splice(nextClaimTimer(), 1)[0].fn();
window.__DSH_DESKTOP_OPEN_SESSION__("B", 45);
await flushMicrotasks();
assert.equal(snapshot.current, "B", "old in-flight claim must not override newer event");
clockNow += 2000;
handler({ detail: "A", desktopRequestId: 44 });
assert.equal(snapshot.current, "B", "out-of-order native event must not override newer request");
window.__DSH_DESKTOP_OPEN_SESSION__("A", 46);
ctx.uiWorkspace.openSession("B");
window.__DSH_DESKTOP_OPEN_SESSION__("A", 47);
assert.equal(snapshot.current, "A", "fresh same-ID click must not be throttled by legacy time dedupe");

console.log("ok - tray navigation preserves intent across late claims and same-ID clicks");

// 通知跳转不合成 Escape（审批卡消费该键），失效目标不改变当前会话。
const nativeNotice = window.__DSH_DESKTOP_OPEN_NOTIFICATION__;
const settingsOpens = [];
let explicitClose = 0;
ctx.slots.entries = name => name === "sidebar.settings" ? [{
  options: { store: {create: () => ({actions: {close: () => explicitClose++, openSection: id => settingsOpens.push(id)}})} },
}] : [];
const keysFromNotification = [];
listeners.set("keydown", event => keysFromNotification.push(event.key));
selectedPanels.length = 0;
const navCount = opened.length;
nativeNotice({ sessionId: "A", requestId: 48, notification: "approval" });
assert.equal(opened.length, navCount);
assert.deepEqual(selectedPanels, [null]);
assert.equal(explicitClose, 1);
assert.deepEqual(keysFromNotification, []);
nativeNotice({ sessionId: "B", requestId: 49, notification: "completed" });
assert.equal(snapshot.current, "B");
nativeNotice({ sessionId: "A", requestId: 48, notification: "approval" });
assert.equal(snapshot.current, "B", "迟到的通知不能覆盖较新的导航");
nativeNotice({ requestId: 50, notification: "test" });
assert.deepEqual(settingsOpens, ["deepseek-harness-desktop-notifications"]);
snapshot.phase = "ready";
workspaceSnapshot.archivedSessionIds = ["A"];
nativeNotice({ sessionId: "A", requestId: 51, notification: "error" });
nativeNotice({ sessionId: "deleted", requestId: 52, notification: "error" });
assert.equal(snapshot.current, "B");
workspaceSnapshot.archivedSessionIds = [];
console.log("ok - notification navigation does not dismiss approval and handles stale targets");

// Load both production scripts with the real remote-page shape: NO Wails Call API.
const chromeSource = fs.readFileSync(new URL("../../desktop/chrome.go", import.meta.url), "utf8")
  .split("const desktopExternalJSTemplate = `")[1].split("\n`")[0];
document.addEventListener = () => {};
window.wails = {};
const externalCalls = [], externalAlerts = [];
window.alert = message => externalAlerts.push(message);
let externalResult = {ok: true, value: {}};
const savedRPC = ctx.connection.rpc.call;
ctx.connection.rpc.call = (channel, method, payload, signal) => {
  if (method !== "openExternalURL") return savedRPC(channel, method, payload, signal);
  externalCalls.push({channel, method, payload});
  return Promise.resolve(externalResult);
};
vm.runInNewContext(chromeSource, {window, document, URL, location: new URL("http://127.0.0.1:3080/"), console});
assert.equal(typeof window.__DSH_DESKTOP_OPEN_EXTERNAL_URL__, "function", "client must install authenticated external opener");
window.open("https://github.com/xinghaix/deepseek-harness-desktop/releases", "_blank", "noopener,noreferrer");
await flushMicrotasks();
assert.equal(externalCalls.length, 1, "toolbar must reach desktop RPC without Wails runtime");
assert.equal(externalCalls[0].channel, "/desktop-bridge");
assert.equal(externalCalls[0].payload.url, "https://github.com/xinghaix/deepseek-harness-desktop/releases");
assert.equal(externalAlerts.length, 0);
externalResult = {ok: false, error: {code: "desktop-bridge/unavailable"}};
window.open("https://example.com/");
await flushMicrotasks();
assert.equal(externalAlerts.length, 1, "native/transport rejection must reach visible feedback");
console.log("ok - actual chrome and bridge client integrate without Wails Call runtime");
const windowCalls = [];
ctx.connection.rpc.call = (channel, method, payload) => {windowCalls.push({channel,method,payload});return Promise.resolve({ok:true,value:{}});};
assert.equal(typeof window.__DSH_DESKTOP_WINDOW_ACTION__, "function", "window actions need authenticated transport without Wails runtime");
assert.equal(window.__DSH_DESKTOP_CONTEXT_MENU__, undefined, "legacy native context menu global must not be installed");
for (const action of ["minimize","maximize","close","settings","dismiss-config"]) await window.__DSH_DESKTOP_WINDOW_ACTION__(action);
assert.equal(windowCalls.length,5);
assert.deepEqual(windowCalls.map(c=>c.method),["chatWindowAction","chatWindowAction","chatWindowAction","chatWindowAction","chatWindowAction"]);
assert.equal(windowCalls[4].payload.action,"dismiss-config");
assert.ok(windowCalls.every(c=>c.channel==="/desktop-bridge"));
console.log("ok - remote window controls use authenticated client transport");

// Test currentSessionId reporting and fallback
const directSessionReports = [];
const directClears = [];
ctx.connection.rpc.call = (_channel, method, payload) => {
  if (method === "claimOpenSession") {
    claimCalls += 1;
    return Promise.resolve({ ok: true, value: { sessionId: claimResult, requestId: claimRequestId } });
  }
  if (method === "reportSessions") reportedSessions.push(payload);
  if (method === "reportCurrentSession") directSessionReports.push(payload);
  if (method === "clearLastSession") directClears.push(payload);
  if (method === "prefs") {
    return Promise.resolve({ ok: true, value: { trayEnabled: true, traySessionLimit: 5 } });
  }
  return Promise.resolve({ ok: true, value: {} });
};
reportedSessions.length = 0;
snapshot = {
  phase: "ready",
  byId: {
    "session-valid": { id: "session-valid", blank: false, running: false },
    "session-blank": { id: "session-blank", blank: true, running: false },
    "session-archived": { id: "session-archived", blank: false, running: false }
  },
  ids: ["session-valid", "session-blank", "session-archived"],
  current: "session-valid"
};
workspaceSnapshot.archivedSessionIds = ["session-archived"];
listListener();
await flushMicrotasks();
const lastReport = reportedSessions[reportedSessions.length - 1];
assert.equal(lastReport.currentSessionId, "session-valid", "valid active session must be reported as currentSessionId");
assert.ok(directSessionReports.some((r) => r.sessionId === "session-valid"), "reportCurrentSession must receive valid active session");

snapshot.current = "session-blank";
listListener();
await flushMicrotasks();
const blankReport = reportedSessions[reportedSessions.length - 1];
assert.equal(blankReport.currentSessionId, "", "blank active session must report empty currentSessionId");

snapshot.current = "session-archived";
listListener();
await flushMicrotasks();
const archivedReport = reportedSessions[reportedSessions.length - 1];
assert.equal(archivedReport.currentSessionId, "", "archived active session must report empty currentSessionId");

// Test fallback for deleted and archived sessions in openSession
const openedCountBefore = opened.length;
window.__DSH_DESKTOP_OPEN_SESSION__("session-deleted", 88);
await flushMicrotasks();
assert.equal(opened.length, openedCountBefore, "non-existent session must not be opened and must fall back");

window.__DSH_DESKTOP_OPEN_SESSION__("session-archived", 89);
await flushMicrotasks();
assert.equal(opened.length, openedCountBefore, "archived session must not be opened and must fall back");

// 验证同一事件循环内的多次 store 变更会合并为单次 reportSessions，且海量会话（>48）会被裁剪但保留运行中/当前/最近可见会话
{
  const byId = {};
  const ids = [];
  for (let i = 0; i < 90; i++) {
    const id = `session-idle-${String(i).padStart(3, "0")}`;
    byId[id] = { id, title: `Idle ${i}`, running: false, updatedAt: 1000 + i };
    ids.push(id);
  }
  byId["session-run-old"] = { id: "session-run-old", title: "Running Old", running: true, updatedAt: 1 };
  byId["session-cur-old"] = { id: "session-cur-old", title: "Current Old", running: false, updatedAt: 2 };
  byId["session-blank-new"] = { id: "session-blank-new", title: "Blank New", blank: true, running: false, updatedAt: 99999 };
  byId["session-sub-new"] = { id: "session-sub-new", title: "Sub New", origin: "subagent", running: false, updatedAt: 99998 };
  ids.push("session-run-old", "session-cur-old", "session-blank-new", "session-sub-new");
  snapshot = { phase: "ready", byId, ids, current: "session-cur-old" };
  workspaceSnapshot.archivedSessionIds = ["session-idle-089"];

  const beforeBurst = reportedSessions.length;
  listListener();
  workspaceListener();
  listListener();
  await flushMicrotasks();
  assert.equal(reportedSessions.length, beforeBurst + 1, "same-tick burst must coalesce into one reportSessions RPC");
  const capped = reportedSessions[reportedSessions.length - 1];
  const cappedIds = new Set(capped.sessions.map((s) => s.id));
  assert.ok(capped.sessions.length <= 36, `large session snapshot must be capped, got ${capped.sessions.length}`);
  assert.ok(cappedIds.has("session-run-old"), "running session must always survive capping");
  assert.ok(cappedIds.has("session-cur-old"), "current session must always survive capping");
  assert.ok(cappedIds.has("session-idle-088"), "most recent visible idle session must survive capping");
  assert.equal(cappedIds.has("session-idle-089"), false, "archived idle session must be omitted when capping");
  assert.equal(cappedIds.has("session-blank-new"), false, "blank idle session must be omitted when capping");
  assert.equal(cappedIds.has("session-sub-new"), false, "subagent idle session must be omitted when capping");
  assert.equal(cappedIds.has("session-idle-000"), false, "oldest idle session must be pruned when capping");
}
console.log("ok - current session reporting and deleted/archived fallback verified");

// Test IDEA-inspired low-contrast eye-care dark theme (idea-dark) & AppearanceRow slot
assert.match(source, /installDesktopThemes/, "desktop theme installer missing");
assert.match(source, /IDEA_DARK_THEME_ID = "idea-dark"/, "idea-dark theme ID missing");
assert.match(source, /"--dsw-alias-bg-base": "#242424"/, "IDEA neutral light-black base background token missing");
assert.match(source, /"--dsw-alias-label-primary": "#e3e3e3"/, "IDEA clear neutral primary label token missing");
assert.match(source, /"--dsw-alias-brand-primary": "#366ace"/, "IDEA soft blue brand primary token missing");
assert.match(source, /\.dshDesktopBridgeToggle:checked::before\s*\{\s*background:\s*var\(--dsw-alias-label-primary-foreground/, "toggle switch checked thumb must use --dsw-alias-label-primary-foreground instead of glaring white");

{
  const storageMap = new Map();
  window.localStorage = {
    getItem(k) { return storageMap.has(k) ? storageMap.get(k) : null; },
    setItem(k, v) { storageMap.set(k, String(v)); },
    removeItem(k) { storageMap.delete(k); },
  };
  const bodyAttrs = new Map();
  document.body = {
    dataset: {},
    setAttribute(k, v) { bodyAttrs.set(k, String(v)); },
    removeAttribute(k) { bodyAttrs.delete(k); },
    getAttribute(k) { return bodyAttrs.get(k) ?? null; },
  };
  const jsxTree = (type, props, key) => ({ type, props: props || {}, key });
  const effectCleanups = [];
  const seededState = [];
  const reactForTheme = {
    useState: (init) => [seededState.length ? seededState.shift() : typeof init === "function" ? init() : init, () => {}],
    useRef: (v) => ({ current: v }),
    useCallback: (fn) => fn,
    useEffect: (fn) => {
      const cleanup = fn();
      if (cleanup !== undefined) effectCleanups.push(cleanup);
    },
  };
  const themeClient = registration.factory((name) => {
    if (name === "react") return reactForTheme;
    if (name === "react/jsx-runtime") return { jsx: jsxTree, jsxs: jsxTree, Fragment: Symbol("Fragment") };
    throw new Error(`unexpected require ${name}`);
  });

  const registeredThemes = [
    { id: "light", colorScheme: "light", tokens: {} },
    { id: "dark", colorScheme: "dark", tokens: {} },
  ];
  const slotRegistrations = [];
  let hostPreference = "dark";
  const setThemeCalls = [];
  const themeService = {
    preference: "dark",
    host: {
      getSnapshot: () => ({ value: { preference: hostPreference } }),
    },
    getSnapshot() {
      const active = registeredThemes.find((t) => t.id === this.preference) || registeredThemes[1];
      return {
        preference: this.preference,
        themes: [...registeredThemes],
        active,
      };
    },
    register(def) {
      registeredThemes.push(def);
      return () => {
        const idx = registeredThemes.indexOf(def);
        if (idx >= 0) registeredThemes.splice(idx, 1);
      };
    },
    setTheme(id) {
      setThemeCalls.push(id);
      this.preference = id;
      if (id === "light" || id === "dark" || id === "system") {
        hostPreference = id;
      }
    },
    adopt() {
      this.preference = hostPreference;
    },
    publish() {},
  };

  const themeCtx = {
    ...ctx,
    theme: themeService,
    slots: {
      inject(slotName, fn) {
        return fn();
      },
      register(options, component) {
        slotRegistrations.push({ options, component });
        return () => {};
      },
    },
  };

  themeClient.apply(themeCtx);

  const ideaDef = registeredThemes.find((t) => t.id === "idea-dark");
  assert.ok(ideaDef, "idea-dark theme must be registered in ctx.theme");
  assert.equal(ideaDef.colorScheme, "dark");
  assert.equal(ideaDef.tokens["--dsw-alias-bg-base"], "#242424");
  assert.equal(ideaDef.tokens["--dsw-specific-sidebar-fill"], "#2b2b2b");
  assert.equal(ideaDef.tokens["--dsw-alias-label-primary"], "#e3e3e3");
  assert.equal(ideaDef.tokens["--dsw-alias-label-secondary"], "#b8b8b8");
  assert.equal(ideaDef.tokens["--dsw-alias-label-tertiary"], "#949494");
  assert.equal(ideaDef.tokens["--dsw-alias-brand-primary"], "#366ace");

  const notificationSection = slotRegistrations.find(({options}) =>
    options.name === "settings.section" && options.id === "deepseek-harness-desktop-notifications"
  );
  assert.ok(notificationSection, "设置菜单必须注册通知入口");
  effectCleanups.length = 0;
  const notificationElement = notificationSection.component({});
  const notificationCalls = [];
  const notificationConnection = {rpc: {call(_channel, method, payload) {
    notificationCalls.push([method, payload]);
    return Promise.resolve({ok: true, value: {}});
  }}};
  const collect = (node, predicate) => {
    if (Array.isArray(node)) return node.flatMap(child => collect(child, predicate));
    if (!node?.props) return [];
    return [...(predicate(node) ? [node] : []), ...collect(node.props.children, predicate)];
  };
  const renderNotificationSettings = (...state) => {
    seededState.push(...state);
    const panel = notificationElement.type({...notificationElement.props, connection: notificationConnection});
    for (const cleanup of effectCleanups.splice(0)) cleanup();
    return panel;
  };
  const notificationPanel = renderNotificationSettings();
  assert.equal(notificationPanel.type, "section", "选中通知后必须渲染页面而非空白");
  assert.ok(notificationPanel.props["aria-label"]);
  assert.equal(collect(notificationPanel, node => node.props.className === "dshDesktopBridgeCard").length, 4);
  const switches = panel => collect(panel, node => node.props.role === "switch");
  const loadingSwitches = switches(notificationPanel);
  assert.equal(loadingSwitches.length, 7, "保留总开关、五个场景和隐私开关");
  assert.ok(loadingSwitches.every(node => node.type === "input" && node.props.type === "checkbox" &&
    node.props.className === "dshDesktopBridgeToggle" && node.props.disabled));
  assert.deepEqual(collect(notificationPanel, node => node.type === "label").map(node => node.props.htmlFor),
    loadingSwitches.map(node => node.props.id), "每个开关都可通过标签或键盘操作");

  const buttons = panel => collect(panel, node => node.type === "button");
  const disabledPanel = renderNotificationSettings({enabled: false, system: "available"}, "", null, false);
  assert.deepEqual(switches(disabledPanel).map(node => node.props.disabled), [false, true, true, true, true, true, true]);
  assert.ok(buttons(disabledPanel)[0].props.disabled, "总开关关闭时不能发送测试通知");
  const pendingPermission = renderNotificationSettings({enabled: true, system: "permission"}, "", null, false);
  assert.deepEqual(buttons(pendingPermission).map(node => node.props.disabled), [false, true], "需授权时保留授权入口且不可发送测试");
  const availablePanel = renderNotificationSettings({enabled: true, approval: true, system: "available"}, "", null, false);
  const approvalSwitch = switches(availablePanel).find(node => node.props.id === "dsh-notification-approval");
  const testButton = buttons(availablePanel)[0];
  assert.equal(approvalSwitch.props.checked, true);
  assert.equal(testButton.props.className, "dshDesktopBridgeSelector");
  assert.equal(testButton.props.disabled, false);
  approvalSwitch.props.onChange({target: {checked: false}});
  await flushMicrotasks();
  buttons(renderNotificationSettings({enabled: true, approval: false, system: "available"}, "", null, false))[0].props.onClick();
  await flushMicrotasks();
  assert.deepEqual(notificationCalls.filter(([method]) => ["setNotificationSettings", "notificationAction"].includes(method))
    .map(([method, payload]) => [method, {...payload}]), [
    ["setNotificationSettings", {key: "approval", value: false}],
    ["notificationAction", {action: "test"}],
  ]);

  const notificationOverlay = slotRegistrations.find(({options}) =>
    options.name === "shell.overlay" && options.id === "deepseek-harness-desktop-notifications"
  );
  const overlayElement = notificationOverlay.component({});
  assert.equal(overlayElement.type(overlayElement.props), null, "无点击反馈时通知浮层应保持空闲，而不是抛错");
  for (const cleanup of effectCleanups.splice(0)) cleanup();

  const appearanceSlot = slotRegistrations.find(
    (entry) => entry.options?.name === "settings.general.item" && entry.options?.id === "appearance"
  );
  assert.ok(appearanceSlot, "settings.general.item id='appearance' slot must be registered");
  assert.equal(appearanceSlot.options.order, 10, "appearance row order must stay at 10");
  assert.ok(appearanceSlot.options.priority < 0, "appearance row priority must shadow built-in priority 0");

  effectCleanups.length = 0;
  const rendered = appearanceSlot.component({
    t: (k) => ({ title: "外观", light: "浅色", dark: "深色", system: "跟随系统" }[k] || k),
  });
  assert.equal(effectCleanups.length, 1, "DesktopAppearanceRow must register a useEffect cleanup");
  assert.doesNotThrow(() => {
    for (const cleanup of effectCleanups) cleanup();
  }, "unmounting DesktopAppearanceRow when closing Settings must never throw and abdicate sidebar.settings");
  const cubeGroup = rendered.props.children[1];
  const cubes = cubeGroup.props.children;
  assert.deepEqual(
    Array.from(cubes, (c) => c.props["data-theme-id"]),
    ["light", "dark", "idea-dark", "system"],
    "appearance row must expose light, dark, idea-dark, and system cubes"
  );
  const ideaCube = cubes.find((c) => c.props["data-theme-id"] === "idea-dark");
  assert.equal(ideaCube.props.children[1].props.children, "护眼暗色");

  // Selecting idea-dark updates preference, localStorage, and body dataset
  ideaCube.props.onClick();
  assert.equal(themeService.preference, "idea-dark");
  assert.equal(storageMap.get("dsh.desktop.theme.preference"), "idea-dark");
  assert.equal(document.body.dataset.dshDesktopTheme, "idea-dark");

  // Running theme.adopt() (e.g. after font size change) must keep idea-dark active
  themeService.adopt();
  assert.equal(themeService.preference, "idea-dark", "adopt() must not clobber idea-dark back to dark");

  // Selecting light clears custom body theme attribute and updates preference
  const lightCube = cubes.find((c) => c.props["data-theme-id"] === "light");
  lightCube.props.onClick();
  assert.equal(themeService.preference, "light");
  assert.equal(storageMap.get("dsh.desktop.theme.preference"), "light");
  assert.equal(document.body.dataset.dshDesktopTheme, undefined);

  // Verify Cordis Context Proxy compatibility: accessing ctx.theme when "theme" is not
  // in desktop-bridge's inject throws `Error: cannot get property "theme" without inject`,
  // whereas ctx.get("theme") returns ThemeRuntime (which exposes getTheme() rather than getSnapshot()).
  const cordisThemes = [
    { id: "light", colorScheme: "light", tokens: {} },
    { id: "dark", colorScheme: "dark", tokens: {} },
  ];
  const publishedSnapshots = [];
  const realThemeRuntime = {
    preference: "dark",
    themes: cordisThemes,
    host: {
      getSnapshot: () => ({ value: { preference: "dark" } }),
      set: async () => {},
    },
    write(op) {
      Promise.resolve(op()).finally(() => this.adopt());
    },
    getTheme() {
      const active = this.themes.find((t) => t.id === this.preference) || this.themes[1];
      return {
        preference: this.preference,
        themes: [...this.themes],
        active,
      };
    },
    register(def) {
      this.themes = [...this.themes, def];
      this.publish();
      return () => {
        this.themes = this.themes.filter((t) => t !== def);
      };
    },
    setTheme(id) {
      if (id !== "system" && !this.themes.some((t) => t.id === id)) {
        throw new Error(`theme "${id}" is not registered`);
      }
      this.preference = id;
      this.publish();
    },
    adopt() {
      this.preference = "dark";
      this.publish();
    },
    publish() {
      publishedSnapshots.push(this.getTheme());
    },
  };
  const cordisSlots = [];
  const baseCordisCtx = {
    ...ctx,
    get(key) {
      if (key === "theme") return realThemeRuntime;
      if (key === "locale") return { getLocale: () => ({ active: "zh" }) };
      return undefined;
    },
    slots: {
      inject(_slot, fn) { return fn(); },
      register(options, component) {
        cordisSlots.push({ options, component });
        return () => {};
      },
    },
  };
  const cordisProxyCtx = new Proxy(baseCordisCtx, {
    get(target, prop, receiver) {
      if (prop === "theme") {
        throw new Error('cannot get property "theme" without inject');
      }
      return Reflect.get(target, prop, receiver);
    },
  });

  // Must not throw on Cordis Proxy during apply()
  themeClient.apply(cordisProxyCtx);
  assert.ok(realThemeRuntime.themes.some((t) => t.id === "idea-dark"), "idea-dark must register via ctx.get('theme') on Cordis proxy");

  const cordisAppearance = cordisSlots.find(
    (entry) => entry.options?.name === "settings.general.item" && entry.options?.id === "appearance"
  );
  assert.ok(cordisAppearance);
  const renderedWithDshKeys = cordisAppearance.component({
    t: (k) => ({
      "appearance.title": "外观",
      "appearance.light": "浅色",
      "appearance.dark": "深色",
      "appearance.system": "跟随系统",
    }[k] || k),
  });
  assert.equal(renderedWithDshKeys.props.children[0].props.children, "外观");
  const cordisCubes = renderedWithDshKeys.props.children[1].props.children;
  assert.equal(cordisCubes[0].props.children[1].props.children, "浅色");
  assert.equal(cordisCubes[1].props.children[1].props.children, "深色");
  assert.equal(cordisCubes[2].props.children[1].props.children, "护眼暗色");
  assert.equal(cordisCubes[3].props.children[1].props.children, "跟随系统");

  cordisCubes[2].props.onClick();
  assert.equal(realThemeRuntime.preference, "idea-dark");
  publishedSnapshots.length = 0;
  realThemeRuntime.adopt();
  assert.equal(realThemeRuntime.preference, "idea-dark");
  assert.ok(publishedSnapshots.every((s) => s.preference === "idea-dark"), "adopt() must never emit a transient non-idea-dark snapshot");

  // Verify disabling eyeCareTheme via desktop prefs unregisters idea-dark and falls back to official dark
  window.dispatchEvent(new CustomEvent("dsh-desktop-eye-care-theme", { detail: false }));
  assert.equal(realThemeRuntime.preference, "dark", "disabling eyeCareTheme must fall back to official dark theme");
  assert.ok(!realThemeRuntime.themes.some((t) => t.id === "idea-dark"), "disabling eyeCareTheme must unregister idea-dark");
  assert.equal(document.body.dataset.dshDesktopTheme, undefined, "disabling eyeCareTheme must clear body attribute");

  // Re-enabling eyeCareTheme restores idea-dark registration and preference
  window.dispatchEvent(new CustomEvent("dsh-desktop-eye-care-theme", { detail: true }));
  assert.ok(realThemeRuntime.themes.some((t) => t.id === "idea-dark"), "re-enabling eyeCareTheme must re-register idea-dark");
  assert.equal(realThemeRuntime.preference, "idea-dark", "re-enabling eyeCareTheme must restore saved idea-dark preference");
  assert.equal(document.body.dataset.dshDesktopTheme, "idea-dark");

  // Requesting an unknown theme ID falls back to official dark
  realThemeRuntime.setTheme("unknown-nonexistent-theme");
  assert.equal(realThemeRuntime.preference, "dark", "unknown theme must fall back to official dark");

  // Cross-restart restoration when localStorage is empty (new ephemeral port) and desktop-state.json returns themePreference
  storageMap.clear();
  delete window.__DSH_DESKTOP_THEME_PREFERENCE__;
  window.dispatchEvent(new CustomEvent("dsh-desktop-theme-preference", { detail: "idea-dark" }));
  assert.equal(realThemeRuntime.preference, "idea-dark", "remote themePreference from desktop-state.json must restore idea-dark across port changes");

  // Verify fullAgentPresets keeps all Agent preset modes visible (including ptc, minimal, and future presets)
  // even when "Show coding view" (developerTools) is disabled, and prevents reconcileCodingTools from resetting default to standard.
  let codingViewEnabled = false;
  const devToolsSource = {
    getSnapshot: () => codingViewEnabled,
    subscribe: () => () => {},
  };
  const allPresets = [
    { id: "standard" },
    { id: "ptc" },
    { id: "minimal" },
    { id: "cordis" },
    { id: "future-advanced-mode" },
  ];
  const requiresCodingTools = (preset) => preset.id === "ptc" || preset.id === "minimal" || preset.id === "future-advanced-mode";
  const renderPresetIds = ({ useDeveloperTools }) => {
    const devTools = useDeveloperTools((v) => v);
    return allPresets.filter((p) => devTools || !requiresCodingTools(p)).map((p) => p.id);
  };
  const heroEntry = {
    options: { name: "conversation.hero.agentPreset" },
    inject: () => ({ hooks: { developerTools: devToolsSource } }),
    component: renderPresetIds,
  };
  const sectionEntry = {
    options: { name: "settings.section", id: "agent-presets" },
    inject: () => ({ hooks: { developerTools: devToolsSource } }),
    component: renderPresetIds,
  };
  const settingsUpdates = [];
  const presetForm = {
    getSnapshot: () => ({ status: "ready", writable: true, revision: 5, value: { selectedDefault: "ptc" } }),
  };
  const presetCtx = {
    ...ctx,
    get(key) {
      if (key === "configForms") {
        return {
          get(ns) {
            if (ns === "agent-preset-registry") return presetForm;
            return undefined;
          },
        };
      }
      if (key === "remote.settings") {
        return presetCtx.remote.settings;
      }
      return undefined;
    },
    remote: {
      ...ctx.remote,
      settings: {
        update(ns, patch, expectedRevision) {
          settingsUpdates.push({ ns, patch, expectedRevision });
          return Promise.resolve({ ok: true, value: undefined });
        },
      },
    },
    slots: {
      entries(slotName) {
        if (slotName === "conversation.hero.agentPreset") return [heroEntry];
        if (slotName === "settings.section") return [sectionEntry];
        return [];
      },
      subscribe() { return () => {}; },
      inject(_s, fn) { return fn(); },
      register() { return () => {}; },
    },
  };
  window.__DSH_DESKTOP_FULL_AGENT_PRESETS__ = true;
  themeClient.apply(presetCtx);

  assert.equal(
    presetForm.getSnapshot().writable,
    false,
    "configForms.get('agent-preset-registry').getSnapshot().writable must be false when fullAgentPresets is enabled so reconcileCodingTools exits immediately without race errors"
  );

  const heroInjected = heroEntry.inject();
  assert.equal(heroInjected.hooks.developerTools.getSnapshot(), true, "hero developerTools source must stay true when fullAgentPresets is enabled");
  const sectionInjected = sectionEntry.inject();
  assert.equal(sectionInjected.hooks.developerTools.getSnapshot(), true, "section developerTools source must stay true when fullAgentPresets is enabled");

  // Component wrapper also guarantees full mode list even if original useDeveloperTools returned false
  const wrappedRendered = heroEntry.component({
    useDeveloperTools: (sel) => (typeof sel === "function" ? sel(codingViewEnabled) : codingViewEnabled),
  });
  const visibleViaWrapper = wrappedRendered.type(wrappedRendered.props);
  assert.deepEqual(
    visibleViaWrapper,
    ["standard", "ptc", "minimal", "cordis", "future-advanced-mode"],
    "all preset modes (including ptc, minimal, and future modes) must remain visible when coding view is off"
  );

  // Automatic reconcileCodingTools reset (with expectedRevision) must be blocked while fullAgentPresets is on
  await presetCtx.remote.settings.update("agent-preset-registry", { selectedDefault: "standard" }, 7);
  assert.equal(settingsUpdates.length, 0, "reconcileCodingTools auto-reset to standard must be blocked when fullAgentPresets is enabled");
  // Explicit user default selection (without expectedRevision) must still pass through
  await presetCtx.remote.settings.update("agent-preset-registry", { selectedDefault: "standard" }, undefined);
  assert.equal(settingsUpdates.length, 1, "explicit user default preset change must pass through");

  // Disabling fullAgentPresets restores native developerTools gating
  window.dispatchEvent(new CustomEvent("dsh-desktop-full-agent-presets", { detail: false }));
  window.__DSH_DESKTOP_FULL_AGENT_PRESETS__ = false;
  assert.equal(heroInjected.hooks.developerTools.getSnapshot(), false, "disabling fullAgentPresets must restore native developerTools snapshot");
  const wrappedWhenOff = heroEntry.component({
    useDeveloperTools: (sel) => (typeof sel === "function" ? sel(codingViewEnabled) : codingViewEnabled),
  });
  assert.deepEqual(
    wrappedWhenOff.type(wrappedWhenOff.props),
    ["standard", "cordis"],
    "disabling fullAgentPresets must restore native coding-view filtering"
  );

  // Regression: ShortcutsService's own Cordis Context only injects ["locale"].
  // Accessing service.ctx.connection throws "cannot get property \"connection\" without inject".
  // When ShortcutsService is constructed via wrapShortcutsModuleFactory before/during apply(ctx),
  // pressing Command+Q (desktop.quit) must still invoke shortcutAction({ action: "quit" })
  // without throwing a Cordis Context Proxy error, and desktop.hide / desktop.hideOthers
  // must return status: "pass" so macOS WKWebView forwards ⌘H / ⌥⌘H to the native NSMenu.
  const shortcutCtrl = window.__DSH_DESKTOP_SHORTCUTS_CONTROLLER__;
  assert.ok(shortcutCtrl, "desktopShortcutsController must be exposed on window");
  const quitActions = [];
  shortcutCtrl.setConnection({
    rpc: {
      call(_channel, method, payload) {
        if (method === "shortcutAction") {
          quitActions.push(payload);
        }
        return Promise.resolve({ ok: true, value: {} });
      },
    },
  });
  const cordisShortcutsCtx = new Proxy(
    {
      locale: { getSnapshot: () => ({ active: "zh-CN" }) },
      get(prop) {
        if (prop === "locale") return this.locale;
        return undefined;
      },
    },
    {
      get(target, prop, receiver) {
        if (prop === "locale" || prop === "get") {
          return Reflect.get(target, prop, receiver);
        }
        throw new Error(`cannot get property "${String(prop)}" without inject`);
      },
    },
  );
  const registeredCommands = new Map();
  const WrappedShortcutsService = shortcutCtrl.wrapShortcutsModuleFactory(() => {
    return class MockShortcutsService {
      constructor(c) {
        this.ctx = c;
        this.registry = {
          commands: registeredCommands,
          dispatch(_gesture, context, consume) {
            const cmd = registeredCommands.get("desktop.quit");
            const res = cmd.resolve(context);
            if (res.status === "pass") return res;
            consume();
            res.run();
            return { status: "handled", commandId: cmd.id };
          },
        };
      }
      register(cmd) {
        registeredCommands.set(cmd.id, cmd);
        return () => registeredCommands.delete(cmd.id);
      }
    };
  }, () => ({}));
  const mockSvc = new WrappedShortcutsService(cordisShortcutsCtx);
  assert.ok(registeredCommands.has("desktop.quit"), "desktop.quit must be registered on ShortcutsService");
  const quitResolution = registeredCommands.get("desktop.quit").resolve({ region: "editable", modal: null });
  assert.equal(quitResolution.status, "handled", "desktop.quit must resolve as handled when connection is available");
  assert.doesNotThrow(() => {
    quitResolution.run();
  }, "desktop.quit run() must not throw Cordis Context Proxy inject error");
  assert.equal(quitActions.length, 1, "desktop.quit must invoke shortcutAction once");
  assert.equal(quitActions[0]?.action, "quit", "desktop.quit must invoke shortcutAction({ action: 'quit' })");
  if (registeredCommands.has("desktop.hide")) {
    assert.equal(
      registeredCommands.get("desktop.hide").resolve({ region: "page", modal: null }).status,
      "pass",
      "desktop.hide must pass through to native macOS menu without calling preventDefault"
    );
  }
  if (registeredCommands.has("desktop.hideOthers")) {
    assert.equal(
      registeredCommands.get("desktop.hideOthers").resolve({ region: "page", modal: null }).status,
      "pass",
      "desktop.hideOthers must pass through to native macOS menu without calling preventDefault"
    );
  }
  void mockSvc;

  // Verify official DSH ctx.contextMenus integration for session delete, text selection, external URL, and file chip
  const menuProviders = new Map();
  const openedMenus = [];
  const notifications = [];
  const docListeners = new Map();
  document.addEventListener = (type, fn) => {
    docListeners.set(type, fn);
  };
  document.removeEventListener = (type, fn) => {
    if (docListeners.get(type) === fn) docListeners.delete(type);
  };
  let activeMenuTarget = null;
  const activeMenuSubscribers = new Set();
  const mockContextMenus = {
    active: {
      getSnapshot: () => activeMenuTarget,
      subscribe(fn) {
        activeMenuSubscribers.add(fn);
        return () => activeMenuSubscribers.delete(fn);
      },
    },
    register(provider) {
      menuProviders.set(`${provider.target}/${provider.id}`, provider);
      return () => menuProviders.delete(`${provider.target}/${provider.id}`);
    },
    open(target, point) {
      activeMenuTarget = target;
      openedMenus.push({ target, point });
      for (const fn of activeMenuSubscribers) fn();
    },
    close() {
      activeMenuTarget = null;
      for (const fn of activeMenuSubscribers) fn();
    },
    notify(label, ok) {
      notifications.push({ label, ok });
    },
  };
  const menuSlots = [];
  const menuCtx = {
    ...ctx,
    contextMenus: mockContextMenus,
    get(key) {
      if (key === "contextMenus") return mockContextMenus;
      if (key === "uiWorkspace") return { mainReference: { sessionId: "session-ctx-1" } };
      return undefined;
    },
    slots: {
      inject(_slot, fn) {
        const res = fn();
        if (res && typeof res[Symbol.iterator] === "function") {
          for (const _ of res) { /* drain generator */ }
        }
        return () => {};
      },
      register(options, component) {
        menuSlots.push({ options, component });
        return () => {};
      },
    },
  };
  window.__DSH_DESKTOP_DELETE_SESSION_ACTIONS__ = true;
  themeClient.apply(menuCtx);

  const iconKeys = menuSlots.filter((s) => s.options?.name === "contextMenu.icon").map((s) => s.options.key);
  assert.ok(iconKeys.includes("deepseek-harness-desktop.delete"), "contextMenu.icon must register delete icon");
  assert.ok(iconKeys.includes("deepseek-harness-desktop.copy"), "contextMenu.icon must register copy icon");
  assert.ok(iconKeys.includes("deepseek-harness-desktop.search"), "contextMenu.icon must register search icon");

  const sessionProvider = menuProviders.get("session/deepseek-harness-desktop.delete-session");
  assert.ok(sessionProvider, "session delete must register on official ctx.contextMenus");
  assert.equal(sessionProvider.order, 700, "session delete must sort after built-in session.archive (600)");
  const sessionItems = sessionProvider.resolve({ sessionId: "session-ctx-1" });
  assert.equal(sessionItems.length, 1);
  assert.equal(sessionItems[0].id, "delete");
  assert.equal(sessionItems[0].danger, true);
  assert.equal(sessionItems[0].afterContent, true);
  assert.equal(sessionItems[0].icon?.key, "deepseek-harness-desktop.delete");

  window.__DSH_DESKTOP_DELETE_SESSION_ACTIONS__ = false;
  assert.equal(sessionProvider.resolve({ sessionId: "session-ctx-1" }).length, 0, "disabling deleteSessionActions must hide session delete action");
  window.__DSH_DESKTOP_DELETE_SESSION_ACTIONS__ = true;

  const selectionProvider = menuProviders.get("selection/deepseek-harness-desktop.selection");
  assert.ok(selectionProvider, "text selection menu must register on official ctx.contextMenus");
  const selectionItems = selectionProvider.resolve({ text: "  测试冲突，并同步  ", sessionId: "session-ctx-1" });
  assert.equal(selectionItems.length, 2);
  assert.equal(selectionItems[0].id, "copy");
  assert.equal(selectionItems[1].id, "search");
  assert.equal(selectionItems[1].separatorBefore, undefined, "selection menu must not render a horizontal divider between copy and search");
  const searchedUrls = [];
  window.__DSH_DESKTOP_OPEN_EXTERNAL_URL__ = (url) => {
    searchedUrls.push(url);
    return Promise.resolve();
  };
  await selectionItems[1].run();
  assert.equal(searchedUrls.length, 1);
  assert.ok(searchedUrls[0].startsWith("https://www.google.com/search?q="), "search action must open encoded search query in default browser");

  const onDocContextMenu = docListeners.get("contextmenu");
  assert.equal(typeof onDocContextMenu, "function", "bubble contextmenu delegate must be attached to document");

  // 1. DSH-handled contextmenu (defaultPrevented = true) must not be intercepted
  openedMenus.length = 0;
  onDocContextMenu({ defaultPrevented: true, clientX: 20, clientY: 30, target: {} });
  assert.equal(openedMenus.length, 0, "already handled official contextmenu must not be reopened");

  // 2. Editable target must preserve native input menu (preventDefault not called)
  let editablePrevented = false;
  onDocContextMenu({
    defaultPrevented: false,
    clientX: 20,
    clientY: 30,
    preventDefault() { editablePrevented = true; },
    target: { closest: (sel) => (sel.includes("input") ? {} : null) },
  });
  assert.equal(openedMenus.length, 0, "editable targets must keep native OS context menu");
  assert.equal(editablePrevented, false, "editable targets must not call preventDefault");

  // 2b. Blank non-editable area (titlebar, header strip, settings sidebar) must call preventDefault to suppress WebView "Reload" menu
  window.getSelection = () => ({ toString: () => "" });
  let blankPrevented = false;
  onDocContextMenu({
    defaultPrevented: false,
    clientX: 120,
    clientY: 18,
    preventDefault() { blankPrevented = true; },
    target: { closest: () => null },
  });
  assert.equal(openedMenus.length, 0, "blank area must not open a custom menu");
  assert.equal(blankPrevented, true, "blank non-editable area must preventDefault to suppress WebView native Reload menu");

  // 3. Text selection opens official contextMenus with target "selection" and retains visual selection highlight
  const highlightMap = new Map();
  window.CSS = { highlights: highlightMap };
  window.Highlight = class MockHighlight {
    constructor(range) {
      this.range = range;
    }
  };
  const addedRanges = [];
  const mockRange = {
    toString: () => "测试冲突，并同步",
    getClientRects: () => [{ left: 10, right: 200, top: 10, bottom: 40 }],
    cloneRange() {
      return mockRange;
    },
  };
  let paneFocused = 0;
  document.activeElement = {
    focus() {
      paneFocused += 1;
    },
  };
  window.getSelection = () => ({
    toString: () => "测试冲突，并同步",
    rangeCount: 1,
    getRangeAt: () => mockRange,
    removeAllRanges() {},
    addRange(r) {
      addedRanges.push(r);
    },
  });
  let prevented = false;
  onDocContextMenu({
    defaultPrevented: false,
    clientX: 50,
    clientY: 25,
    preventDefault() { prevented = true; },
    stopPropagation() {},
    target: { closest: () => null },
  });
  assert.equal(prevented, true);
  assert.equal(openedMenus.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(openedMenus[0])), {
    target: { kind: "selection", value: { text: "测试冲突，并同步", sessionId: "session-ctx-1" } },
    point: { x: 50, y: 25 },
  });
  assert.ok(highlightMap.has("dsh-desktop-selection"), "CSS.highlights must lock selection highlight while context menu steals focus");
  assert.ok(addedRanges.length >= 1, "native DOM Selection Range must be preserved on menu open");

  // Closing the selection context menu restores focus + native Selection and cleans up CSS.highlights
  mockContextMenus.close();
  assert.ok(paneFocused >= 1, "closing selection menu must restore focus to the selection container so native ::selection renders");
  assert.ok(addedRanges.length >= 1, "closing selection menu must restore native DOM Selection Range");

  // 4. Unhandled external link opens official contextMenus with target "url"
  window.getSelection = () => ({ toString: () => "" });
  openedMenus.length = 0;
  onDocContextMenu({
    defaultPrevented: false,
    clientX: 80,
    clientY: 90,
    preventDefault() {},
    stopPropagation() {},
    target: {
      closest: (sel) => (sel === "a[href]" ? { getAttribute: () => "https://example.com/docs" } : null),
    },
  });
  assert.equal(openedMenus.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(openedMenus[0])), {
    target: { kind: "url", value: { sessionId: "session-ctx-1", url: "https://example.com/docs" } },
    point: { x: 80, y: 90 },
  });
}
console.log("ok - IDEA low-contrast eye-care dark theme registration, slot rendering, and official contextMenus verified");

