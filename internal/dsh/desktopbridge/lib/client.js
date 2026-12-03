(() => {
	const root = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : null);
	const win = typeof window !== "undefined" ? window : root;
	let bridgeFactoryFn = null;
	let prewarmedBridgeModule = null;
	const ensureBridgeEvaluated = (req) => {
		if (prewarmedBridgeModule === null && typeof bridgeFactoryFn === "function") {
			prewarmedBridgeModule = bridgeFactoryFn(req);
		}
		return prewarmedBridgeModule;
	};
	const wrapShortcuts = (origFactory, req) => {
		if (typeof root?.__DSH_DESKTOP_WRAP_SHORTCUTS_FACTORY_IMPL__ !== "function") {
			try { ensureBridgeEvaluated(req); } catch (_) {}
		}
		const impl = root?.__DSH_DESKTOP_WRAP_SHORTCUTS_FACTORY_IMPL__ || win?.__DSH_DESKTOP_WRAP_SHORTCUTS_FACTORY_IMPL__;
		if (typeof impl === "function") {
			return impl(origFactory, req);
		}
		return origFactory(req);
	};
	if (root) root.__DSH_DESKTOP_WRAP_SHORTCUTS_FACTORY__ = wrapShortcuts;
	if (win && win !== root) win.__DSH_DESKTOP_WRAP_SHORTCUTS_FACTORY__ = wrapShortcuts;
	const wrapUiShortcuts = (origFactory, req) => {
		const OrigMap = globalThis.Map;
		if (typeof OrigMap === "function" && typeof Proxy === "function") {
			try {
				globalThis.Map = new Proxy(OrigMap, {
					construct(Target, args, newTarget) {
						const m = Reflect.construct(Target, args, newTarget);
						try {
							if (m && typeof m.get === "function" && typeof m.set === "function" && m.get("shortcuts.open") === 0 && m.get("page.close") === 19) {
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
	};
	const wrapLoaderSpec = (spec) => {
		if (!spec || typeof spec.factory !== "function" || spec.factory.__dshDesktopWrapped) {
			return spec;
		}
		if (spec.id === "@deepseek-ai/dsh-client-shortcuts") {
			const origFactory = spec.factory;
			const wrappedFactory = function (req) {
				return wrapShortcuts(origFactory, req);
			};
			wrappedFactory.__dshDesktopWrapped = true;
			return Object.assign({}, spec, { factory: wrappedFactory });
		}
		if (spec.id === "@deepseek-ai/dsh-client-ui-shortcuts") {
			const origUiFactory = spec.factory;
			const wrappedUiFactory = function (req) {
				return wrapUiShortcuts(origUiFactory, req);
			};
			wrappedUiFactory.__dshDesktopWrapped = true;
			return Object.assign({}, spec, { factory: wrappedUiFactory });
		}
		return spec;
	};
	const hookLoader = () => {
		const loader = win?.__ModuleLoader__ || root?.__ModuleLoader__;
		if (!loader) return;
		if (Array.isArray(loader.pendingQueue)) {
			for (let i = 0; i < loader.pendingQueue.length; i++) {
				loader.pendingQueue[i] = wrapLoaderSpec(loader.pendingQueue[i]);
			}
		}
		if (typeof loader.load === "function" && !loader.load.__dshDesktopShortcutsHooked) {
			const origLoad = loader.load;
			const wrappedLoad = function (spec) {
				return origLoad.call(this, wrapLoaderSpec(spec));
			};
			wrappedLoad.__dshDesktopShortcutsHooked = true;
			loader.load = wrappedLoad;
		}
		if (typeof loader.create === "function" && !loader.create.__dshDesktopShortcutsCreateHooked) {
			const origCreate = loader.create;
			const wrappedCreate = function () {
				const res = origCreate.apply(this, arguments);
				hookLoader();
				return res;
			};
			wrappedCreate.__dshDesktopShortcutsCreateHooked = true;
			loader.create = wrappedCreate;
		}
	};
	hookLoader();

	bridgeFactoryFn = (require) => {
		if (prewarmedBridgeModule !== null) {
			const mod = prewarmedBridgeModule;
			prewarmedBridgeModule = null;
			return mod;
		}
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		const react = require("react");
		const jsxRuntime = require("react/jsx-runtime");
		const { jsx, jsxs, Fragment } = jsxRuntime;
		const STYLE_ID = "deepseek-harness-desktop-bridge";
		const CHANNEL = "/desktop-bridge";
		const CAPABILITIES_SCHEMA = "deepseek-harness-desktop/capabilities";
		const CAPABILITIES_PROTOCOL = "1";
		const BRIDGE_PROTOCOL = "1";
		const WEBVIEW_BOOT_PROTOCOL = "1";
		const HTTP_TRANSPORT = "loopback-http";
		const TRANSPORT_STATE_GLOBAL = "__DSH_DESKTOP_TRANSPORT__";
		const handshakeByConnection = new WeakMap();

		function publishTransportState(state) {
			if (typeof window === "undefined") return;
			window[TRANSPORT_STATE_GLOBAL] = Object.freeze({
				mode: state?.mode || "http-fallback",
				compatible: state?.compatible === true,
				capabilities: state?.capabilities
			});
		}

		const DESKTOP_SHORTCUT_STORAGE_KEY = "dsh.keybindings.v1";
		const DESKTOP_SHORTCUT_MODIFIER_ORDER = ["control", "alt", "shift", "meta"];
		const DESKTOP_CODE_TO_ACCEL_KEY = Object.freeze({
			Slash: "/",
			Comma: ",",
			Period: ".",
			Backslash: "\\",
			Backquote: "`",
			Minus: "-",
			Equal: "=",
			BracketLeft: "[",
			BracketRight: "]",
			Semicolon: ";",
			Quote: "'",
			Enter: "Return",
			Escape: "Escape",
			Space: "Space",
			Tab: "Tab",
			Backspace: "Backspace",
			Delete: "Delete",
			ArrowUp: "Up",
			ArrowDown: "Down",
			ArrowLeft: "Left",
			ArrowRight: "Right"
		});
		const DESKTOP_ACCEL_KEY_TO_CODE = (() => {
			const map = new Map();
			for (const [code, key] of Object.entries(DESKTOP_CODE_TO_ACCEL_KEY)) {
				map.set(key.toLowerCase(), code);
			}
			map.set("enter", "Enter");
			map.set("return", "Enter");
			map.set("esc", "Escape");
			map.set("escape", "Escape");
			map.set("space", "Space");
			map.set("tab", "Tab");
			map.set("backspace", "Backspace");
			map.set("delete", "Delete");
			map.set("up", "ArrowUp");
			map.set("down", "ArrowDown");
			map.set("left", "ArrowLeft");
			map.set("right", "ArrowRight");
			for (let c = 97; c <= 122; c++) {
				const ch = String.fromCharCode(c);
				map.set(ch, "Key" + ch.toUpperCase());
			}
			for (let d = 0; d <= 9; d++) {
				map.set(String(d), "Digit" + String(d));
			}
			for (let f = 1; f <= 24; f++) {
				map.set("f" + String(f), "F" + String(f));
			}
			return map;
		})();

		const DESKTOP_HOST_SHORTCUT_SPECS = Object.freeze([
			Object.freeze({
				prefKey: "openSettings",
				commandId: "settings.open",
				builtin: true,
				macOnly: false,
				defaultAccel: "CmdOrCtrl+,",
				defaults: Object.freeze({
					"desktop:macos": Object.freeze({ code: "Comma", modifiers: Object.freeze(["primary"]) }),
					"desktop:windows": Object.freeze({ code: "Comma", modifiers: Object.freeze(["primary"]) }),
					"desktop:linux": Object.freeze({ code: "Comma", modifiers: Object.freeze(["primary"]) })
				})
			}),
			Object.freeze({
				prefKey: "closeChat",
				commandId: "page.close",
				builtin: true,
				macOnly: false,
				defaultAccel: "CmdOrCtrl+w",
				defaults: Object.freeze({
					"desktop:macos": Object.freeze({ code: "KeyW", modifiers: Object.freeze(["primary"]) }),
					"desktop:windows": Object.freeze({ code: "KeyW", modifiers: Object.freeze(["primary"]) }),
					"desktop:linux": Object.freeze({ code: "KeyW", modifiers: Object.freeze(["primary"]) })
				})
			}),
			Object.freeze({
				prefKey: "quit",
				commandId: "desktop.quit",
				builtin: false,
				macOnly: false,
				labelKey: "shortcut.quit_label",
				fallbackZh: "退出",
				fallbackEn: "Quit",
				aliases: Object.freeze(["quit", "exit", "desktop", "退出", "关闭应用", "桌面", "桌面端"]),
				defaultAccel: "CmdOrCtrl+q",
				defaults: Object.freeze({
					"desktop:macos": Object.freeze({ code: "KeyQ", modifiers: Object.freeze(["primary"]) }),
					"desktop:windows": Object.freeze({ code: "KeyQ", modifiers: Object.freeze(["primary"]) }),
					"desktop:linux": Object.freeze({ code: "KeyQ", modifiers: Object.freeze(["primary"]) })
				})
			}),
			Object.freeze({
				prefKey: "hide",
				commandId: "desktop.hide",
				builtin: false,
				macOnly: true,
				labelKey: "shortcut.hide_label",
				fallbackZh: "隐藏应用",
				fallbackEn: "Hide Application",
				aliases: Object.freeze(["hide", "desktop", "隐藏", "隐藏应用", "桌面", "桌面端"]),
				defaultAccel: "CmdOrCtrl+h",
				defaults: Object.freeze({
					"desktop:macos": Object.freeze({ code: "KeyH", modifiers: Object.freeze(["primary"]) })
				})
			}),
			Object.freeze({
				prefKey: "hideOthers",
				commandId: "desktop.hideOthers",
				builtin: false,
				macOnly: true,
				labelKey: "shortcut.hide_others_label",
				fallbackZh: "隐藏其他",
				fallbackEn: "Hide Others",
				aliases: Object.freeze(["hide others", "desktop", "隐藏其他", "桌面", "桌面端"]),
				defaultAccel: "CmdOrCtrl+OptionOrAlt+h",
				defaults: Object.freeze({
					"desktop:macos": Object.freeze({ code: "KeyH", modifiers: Object.freeze(["primary", "alt"]) })
				})
			})
		]);

		function detectDesktopShortcutPlatform() {
			const nav = typeof navigator !== "undefined" ? navigator : null;
			const device = String(nav?.platform || nav?.userAgent || "");
			if (/darwin|mac|iphone|ipad|ipod/i.test(device)) {
				return { platform: "macos", datasetPlatform: "darwin", isMac: true };
			}
			if (/win/i.test(device)) {
				return { platform: "windows", datasetPlatform: "win32", isMac: false };
			}
			return { platform: "linux", datasetPlatform: "linux", isMac: false };
		}

		function normalizeDesktopShortcutBinding(binding, platform) {
			if (!binding || typeof binding !== "object" || typeof binding.code !== "string") return null;
			const primary = platform === "macos" ? "meta" : "control";
			const modSet = new Set(
				Array.isArray(binding.modifiers)
					? binding.modifiers.map((m) => (m === "primary" ? primary : m)).filter((m) => DESKTOP_SHORTCUT_MODIFIER_ORDER.includes(m))
					: []
			);
			const modifiers = DESKTOP_SHORTCUT_MODIFIER_ORDER.filter((m) => modSet.has(m));
			const codes = typeof binding.secondCode === "string" && binding.secondCode && binding.secondCode !== binding.code
				? [binding.code, binding.secondCode].sort()
				: [binding.code];
			return {
				code: codes[0],
				...(codes[1] ? { secondCode: codes[1] } : {}),
				modifiers
			};
		}

		function desktopBindingKey(binding, platform) {
			const norm = normalizeDesktopShortcutBinding(binding, platform);
			if (!norm) return "";
			return [...norm.modifiers, norm.code, ...(norm.secondCode ? [norm.secondCode] : [])].join("+");
		}

		function desktopBindingsOverlap(left, right, platform) {
			const a = normalizeDesktopShortcutBinding(left, platform);
			const b = normalizeDesktopShortcutBinding(right, platform);
			if (!a || !b) return false;
			if (a.modifiers.join("+") !== b.modifiers.join("+")) return false;
			if (a.secondCode !== undefined && b.secondCode !== undefined) {
				return desktopBindingKey(a, platform) === desktopBindingKey(b, platform);
			}
			return [a.code, a.secondCode].some((code) => code !== undefined && (code === b.code || code === b.secondCode));
		}

		function shortcutBindingToWailsAccelerator(binding, platform) {
			if (binding === null || binding === undefined) return "";
			const norm = normalizeDesktopShortcutBinding(binding, platform);
			if (!norm || norm.secondCode !== undefined) return "";
			let keyToken = "";
			if (/^Key[A-Z]$/.test(norm.code)) {
				keyToken = norm.code.slice(3).toLowerCase();
			} else if (/^Digit[0-9]$/.test(norm.code)) {
				keyToken = norm.code.slice(5);
			} else if (/^F([1-9]|1[0-9]|2[0-4])$/.test(norm.code)) {
				keyToken = norm.code;
			} else if (Object.prototype.hasOwnProperty.call(DESKTOP_CODE_TO_ACCEL_KEY, norm.code)) {
				keyToken = DESKTOP_CODE_TO_ACCEL_KEY[norm.code];
			}
			if (!keyToken) return "";
			const parts = [];
			if (platform === "macos") {
				if (norm.modifiers.includes("meta")) parts.push("CmdOrCtrl");
				if (norm.modifiers.includes("control")) parts.push("Control");
			} else {
				if (norm.modifiers.includes("meta") && !norm.modifiers.includes("control")) return "";
				if (norm.modifiers.includes("control")) parts.push("CmdOrCtrl");
			}
			if (norm.modifiers.includes("alt")) parts.push("OptionOrAlt");
			if (norm.modifiers.includes("shift")) parts.push("Shift");
			parts.push(keyToken);
			return parts.join("+");
		}

		function wailsAcceleratorToShortcutBinding(accel, platform) {
			if (accel === "") return null;
			if (typeof accel !== "string" || !accel.trim()) return undefined;
			const rawParts = accel.trim().split("+").map((p) => p.trim()).filter(Boolean);
			if (rawParts.length === 0) return undefined;
			const keyRaw = rawParts[rawParts.length - 1];
			const code = DESKTOP_ACCEL_KEY_TO_CODE.get(keyRaw.toLowerCase());
			if (!code) return undefined;
			const mods = [];
			for (let i = 0; i < rawParts.length - 1; i++) {
				const tok = rawParts[i].toLowerCase();
				if (tok === "cmdorctrl" || tok === "commandorcontrol" || tok === "cmd" || tok === "command" || tok === "super" || tok === "meta") {
					mods.push(platform === "macos" ? "meta" : "control");
				} else if (tok === "ctrl" || tok === "control") {
					mods.push("control");
				} else if (tok === "alt" || tok === "option" || tok === "optionoralt") {
					mods.push("alt");
				} else if (tok === "shift") {
					mods.push("shift");
				} else {
					return undefined;
				}
			}
			return normalizeDesktopShortcutBinding({ code, modifiers: mods }, platform);
		}

		function generateShortcutRevision() {
			if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
				return crypto.randomUUID();
			}
			return "rev-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
		}

		const desktopShortcutsController = (() => {
			const env = detectDesktopShortcutPlatform();
			const profileKey = "desktop:" + env.platform;
			let serviceInstance = null;
			let activeConnection = null;
			let latestCommandCtx = null;

			// Cordis Context Proxy 在未声明 inject 的属性上直接读取会抛出
			// "cannot get property '<prop>' without inject"，需优先走 scope.get(prop) 并捕获异常。
			const safeReadCtxProp = (scope, prop) => {
				if (!scope) return undefined;
				if (typeof scope.get === "function") {
					try {
						const byGet = scope.get(prop);
						if (byGet !== undefined) return byGet;
					} catch (_) {}
				}
				try {
					return scope[prop];
				} catch (_) {
					return undefined;
				}
			};
			let configListeners = new Set();
			let catalogListeners = new Set();
			let serviceListeners = new Set();
			let catalogUnsubscribe = null;
			let nativeKeyboardListener = null;
			let isRecording = false;
			let currentDOMKeyEvent = null;
			let definitions = [];
			let lastHostShortcutsJson = "";
			let snapshot = {
				revision: generateShortcutRevision(),
				sequence: 0,
				document: { schemaVersion: 2, profiles: {} },
				status: "ready",
				error: null,
				usingDefaults: true
			};

			const readStoredDocument = () => {
				try {
					if (typeof localStorage === "undefined") return { doc: { schemaVersion: 2, profiles: {} }, fromStorage: false };
					const raw = localStorage.getItem(DESKTOP_SHORTCUT_STORAGE_KEY);
					if (!raw) return { doc: { schemaVersion: 2, profiles: {} }, fromStorage: false };
					const parsed = JSON.parse(raw);
					if (!parsed || typeof parsed !== "object" || typeof parsed.profiles !== "object" || parsed.profiles === null) {
						return { doc: { schemaVersion: 2, profiles: {} }, fromStorage: false };
					}
					return {
						doc: {
							schemaVersion: 2,
							profiles: { ...parsed.profiles }
						},
						fromStorage: true
					};
				} catch (_) {
					return { doc: { schemaVersion: 2, profiles: {} }, fromStorage: false };
				}
			};

			const writeStoredDocument = (doc) => {
				try {
					if (typeof localStorage !== "undefined") {
						localStorage.setItem(DESKTOP_SHORTCUT_STORAGE_KEY, JSON.stringify(doc, null, 2) + "\n");
					}
				} catch (_) {}
			};

			const initial = readStoredDocument();
			snapshot = {
				revision: generateShortcutRevision(),
				sequence: 1,
				document: initial.doc,
				status: "ready",
				error: null,
				usingDefaults: !initial.fromStorage
			};

			const publishConfigSnapshot = (nextDoc, usingDefaults = false) => {
				snapshot = {
					revision: generateShortcutRevision(),
					sequence: snapshot.sequence + 1,
					document: nextDoc,
					status: "ready",
					error: null,
					usingDefaults
				};
				for (const listener of configListeners) {
					try { listener(snapshot); } catch (_) {}
				}
				return snapshot;
			};

			const notifyCatalogListeners = () => {
				for (const listener of catalogListeners) {
					try { listener(); } catch (_) {}
				}
			};

			const resolveEffectiveCommandBinding = (doc, commandId, fallbackDefaults) => {
				const overrides = doc?.profiles?.[profileKey] || {};
				if (Object.prototype.hasOwnProperty.call(overrides, commandId)) {
					return overrides[commandId] === null ? null : normalizeDesktopShortcutBinding(overrides[commandId], env.platform);
				}
				const def = (Array.isArray(definitions) ? definitions.find((d) => d.id === commandId) : null) || { defaults: fallbackDefaults || {} };
				const candidate = def?.defaults?.[profileKey] ?? fallbackDefaults?.[profileKey];
				return candidate ? normalizeDesktopShortcutBinding(candidate, env.platform) : null;
			};

			const syncDocumentToHostPrefs = (doc) => {
				const conn = activeConnection || localeConnection;
				if (!conn) return;
				const nextMap = {};
				for (const spec of DESKTOP_HOST_SHORTCUT_SPECS) {
					if (spec.macOnly && !env.isMac) {
						nextMap[spec.prefKey] = spec.defaultAccel;
						continue;
					}
					const effBinding = resolveEffectiveCommandBinding(doc, spec.commandId, spec.defaults);
					nextMap[spec.prefKey] = shortcutBindingToWailsAccelerator(effBinding, env.platform);
				}
				const nextJson = JSON.stringify(nextMap);
				lastHostShortcutsJson = nextJson;
				void callDesktopRPC(conn, "setShortcuts", { shortcuts: nextMap }).catch(() => {});
			};

			const mergeHostPrefsShortcuts = (hostShortcuts) => {
				if (!hostShortcuts || typeof hostShortcuts !== "object") return;
				const incomingJson = JSON.stringify(hostShortcuts);
				if (incomingJson === lastHostShortcutsJson) return;
				lastHostShortcutsJson = incomingJson;
				const currentOverrides = { ...(snapshot.document.profiles?.[profileKey] || {}) };
				let changed = false;
				for (const spec of DESKTOP_HOST_SHORTCUT_SPECS) {
					if (spec.macOnly && !env.isMac) continue;
					if (!Object.prototype.hasOwnProperty.call(hostShortcuts, spec.prefKey)) continue;
					const accel = hostShortcuts[spec.prefKey];
					const parsed = wailsAcceleratorToShortcutBinding(accel, env.platform);
					if (parsed === undefined) continue;
					const currentEff = resolveEffectiveCommandBinding(snapshot.document, spec.commandId, spec.defaults);
					const sameAsCurrent = (parsed === null && currentEff === null) ||
						(parsed !== null && currentEff !== null && desktopBindingKey(parsed, env.platform) === desktopBindingKey(currentEff, env.platform));
					if (sameAsCurrent) continue;
					const defaultBinding = normalizeDesktopShortcutBinding(spec.defaults[profileKey], env.platform);
					const sameAsDefault = parsed !== null && defaultBinding !== null &&
						desktopBindingKey(parsed, env.platform) === desktopBindingKey(defaultBinding, env.platform);
					if (sameAsDefault) {
						if (Object.prototype.hasOwnProperty.call(currentOverrides, spec.commandId)) {
							delete currentOverrides[spec.commandId];
							changed = true;
						}
					} else {
						currentOverrides[spec.commandId] = parsed;
						changed = true;
					}
				}
				if (!changed) return;
				const nextDoc = {
					schemaVersion: 2,
					profiles: {
						...snapshot.document.profiles,
						[profileKey]: currentOverrides
					}
				};
				writeStoredDocument(nextDoc);
				publishConfigSnapshot(nextDoc, false);
			};

			const computeEffectiveRows = (defs, doc) => {
				const overrides = doc?.profiles?.[profileKey] || {};
				const fixed = (defs || []).flatMap((row) =>
					Array.isArray(row.fixed)
						? row.fixed.map((b) => ({ id: row.id, binding: normalizeDesktopShortcutBinding(b, env.platform) })).filter((r) => r.binding)
						: []
				);
				const rows = (defs || []).filter((row) => row.fixed === undefined).map((row) => {
					const modified = Object.prototype.hasOwnProperty.call(overrides, row.id);
					const candidate = modified ? overrides[row.id] : row.defaults?.[profileKey];
					const binding = candidate == null ? null : normalizeDesktopShortcutBinding(candidate, env.platform);
					return {
						id: row.id,
						binding,
						modified,
						issue: null
					};
				});
				return rows.map((row) => {
					const binding = row.binding;
					if (!binding) return { ...row, conflicts: [] };
					const cmdConflicts = rows
						.filter((other) => other.id !== row.id && other.binding !== null && desktopBindingsOverlap(other.binding, binding, env.platform) && (!row.modified || other.modified))
						.map((other) => other.id);
					const fixedConflicts = fixed
						.filter((other) => desktopBindingsOverlap(other.binding, binding, env.platform))
						.map((other) => other.id);
					return {
						...row,
						conflicts: [...new Set([...cmdConflicts, ...fixedConflicts])]
					};
				});
			};

			const desktopShortcutsApi = {
				get(nextDefinitions) {
					if (Array.isArray(nextDefinitions)) {
						definitions = nextDefinitions;
					}
					const fresh = readStoredDocument();
					const nextSnap = publishConfigSnapshot(fresh.doc, !fresh.fromStorage && Object.keys(fresh.doc.profiles || {}).length === 0);
					return Promise.resolve(nextSnap);
				},
				edit(editOp, reviewedRevision) {
					if (!editOp || typeof editOp !== "object") {
						return Promise.resolve({ status: "not-ready", snapshot });
					}
					if (reviewedRevision !== snapshot.revision) {
						return Promise.resolve({ status: "stale", snapshot });
					}
					let overrides = { ...(snapshot.document.profiles?.[profileKey] || {}) };
					if (editOp.type === "set") {
						overrides[editOp.id] = editOp.binding === null ? null : normalizeDesktopShortcutBinding(editOp.binding, env.platform);
					} else if (editOp.type === "reset") {
						delete overrides[editOp.id];
					} else if (editOp.type === "reset-all") {
						overrides = {};
					} else {
						return Promise.resolve({ status: "not-ready", snapshot });
					}
					const nextDoc = {
						schemaVersion: 2,
						profiles: {
							...snapshot.document.profiles,
							[profileKey]: overrides
						}
					};
					const rows = computeEffectiveRows(definitions, nextDoc);
					const invalid = rows.find((row) => (editOp.type === "reset-all" || row.id === editOp.id) && (row.issue !== null || row.conflicts.length > 0));
					const displaced = editOp.type === "set" ? rows.find((row) => row.conflicts.includes(editOp.id)) : undefined;
					if (invalid !== undefined || displaced !== undefined) {
						return Promise.resolve({
							status: "conflict",
							snapshot,
							...(invalid?.issue ? { issue: invalid.issue } : {}),
							conflicts: invalid?.conflicts?.length ? invalid.conflicts : displaced === undefined ? [] : [displaced.id]
						});
					}
					writeStoredDocument(nextDoc);
					const savedSnap = publishConfigSnapshot(nextDoc, false);
					syncDocumentToHostPrefs(nextDoc);
					return Promise.resolve({ status: "saved", snapshot: savedSnap });
				},
				subscribe(listener) {
					if (typeof listener !== "function") return () => {};
					configListeners.add(listener);
					return () => {
						configListeners.delete(listener);
					};
				},
				recording(active) {
					isRecording = Boolean(active);
					const conn = activeConnection || localeConnection;
					if (conn) {
						void callDesktopRPC(conn, "setShortcutsRecording", { active: isRecording }).catch(() => {});
					}
					return Promise.resolve();
				}
			};

			const desktopKeyboardApi = {
				closeWindow() {
					const conn = activeConnection || localeConnection;
					if (!conn) return Promise.resolve();
					return callDesktopRPC(conn, "shortcutAction", { action: "closeChat" }).then(() => undefined).catch(() => undefined);
				},
				subscribe(listener) {
					nativeKeyboardListener = typeof listener === "function" ? listener : null;
					if (typeof window === "undefined" || typeof window.addEventListener !== "function") {
						return () => {
							if (nativeKeyboardListener === listener) nativeKeyboardListener = null;
						};
					}
					const heldCodes = new Set();
					const isModifierCode = (code) => /^(Control|Alt|Shift|Meta|OS)(Left|Right)?$/u.test(String(code || ""));
					const isInsideShortcutRecorder = () => {
						try {
							const active = typeof document !== "undefined" ? document.activeElement : null;
							return Boolean(active && typeof active.closest === "function" && active.closest('[data-shortcut-modal="shortcut-edit"]'));
						} catch (_) {
							return false;
						}
					};
					const onKeyDown = (event) => {
						if (!nativeKeyboardListener) return;
						if (isRecording || isInsideShortcutRecorder()) {
							heldCodes.clear();
							return;
						}
						if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.key === "Dead" || (typeof event.getModifierState === "function" && event.getModifierState("AltGraph"))) {
							heldCodes.clear();
							return;
						}
						const code = String(event.code || "");
						if (!code || isModifierCode(code)) return;
						const priorCodes = [...heldCodes].filter((c) => c !== code);
						heldCodes.add(code);
						const secondCode = priorCodes.length === 1 ? priorCodes[0] : undefined;
						const prevEvent = currentDOMKeyEvent;
						currentDOMKeyEvent = event;
						try {
							nativeKeyboardListener({
								revision: snapshot.revision,
								kind: "keyboard",
								frameName: "",
								code,
								...(secondCode ? { secondCode } : {}),
								control: Boolean(event.ctrlKey),
								alt: Boolean(event.altKey),
								shift: Boolean(event.shiftKey),
								meta: Boolean(event.metaKey),
								repeat: Boolean(event.repeat)
							});
						} finally {
							currentDOMKeyEvent = prevEvent;
						}
					};
					const onKeyUp = (event) => {
						const code = String(event?.code || "");
						if (code) heldCodes.delete(code);
						if (env.platform === "macos" && /^Meta(Left|Right)?$/u.test(code)) {
							heldCodes.clear();
						}
					};
					const onBlur = () => {
						heldCodes.clear();
					};
					window.addEventListener("keydown", onKeyDown, true);
					window.addEventListener("keyup", onKeyUp, true);
					window.addEventListener("blur", onBlur);
					window.__DSH_DESKTOP_MENU_COMMAND__ = (commandId) => {
						if (!nativeKeyboardListener || typeof commandId !== "string" || !commandId) return false;
						nativeKeyboardListener({
							revision: snapshot.revision,
							kind: "menu",
							commandId
						});
						return true;
					};
					return () => {
						if (nativeKeyboardListener === listener) nativeKeyboardListener = null;
						window.removeEventListener("keydown", onKeyDown, true);
						window.removeEventListener("keyup", onKeyUp, true);
						window.removeEventListener("blur", onBlur);
						if (window.__DSH_DESKTOP_MENU_COMMAND__) delete window.__DSH_DESKTOP_MENU_COMMAND__;
					};
				}
			};

			const attachServiceInstance = (instance) => {
				if (!instance || serviceInstance === instance) return;
				serviceInstance = instance;
				if (typeof globalThis !== "undefined" && globalThis.__DSH_DESKTOP_SHORTCUTS_PROXY__) {
					globalThis.__DSH_DESKTOP_SHORTCUTS_PROXY__.service = instance;
				}
				if (typeof window !== "undefined" && window.__DSH_DESKTOP_SHORTCUTS_PROXY__) {
					window.__DSH_DESKTOP_SHORTCUTS_PROXY__.service = instance;
				}
				// 包装 registry.dispatch：当快捷键真正消费事件（handled / blocked）时同步阻止 DOM 默认行为，
				// 返回 pass 或未命中时保持原样放行，确保输入框与终端按键不受干扰。
				const registry = instance.registry;
				if (registry && typeof registry.dispatch === "function" && !registry.__dshDesktopDispatchWrapped) {
					const origDispatch = registry.dispatch.bind(registry);
					registry.__dshDesktopDispatchWrapped = true;
					registry.dispatch = (gesture, context, consume) => {
						const domEvent = currentDOMKeyEvent;
						const wrappedConsume = () => {
							if (typeof consume === "function") consume();
							if (domEvent) {
								if (typeof domEvent.preventDefault === "function") domEvent.preventDefault();
								if (typeof domEvent.stopPropagation === "function") domEvent.stopPropagation();
							}
						};
						return origDispatch(gesture, context, wrappedConsume);
					};
				}
				if (typeof catalogUnsubscribe === "function") {
					try { catalogUnsubscribe(); } catch (_) {}
					catalogUnsubscribe = null;
				}
				if (instance.catalog && typeof instance.catalog.subscribe === "function") {
					catalogUnsubscribe = instance.catalog.subscribe(() => {
						notifyCatalogListeners();
					});
				}
				try {
					registerDesktopCommands(instance, instance.ctx);
				} catch (_) {}
				notifyCatalogListeners();
				for (const listener of serviceListeners) {
					try { listener(instance); } catch (_) {}
				}
			};

			const wrapShortcutsModuleFactory = (origFactory, req) => {
				const mod = origFactory(req);
				const OrigService = typeof mod === "function" ? mod : (mod?.ShortcutsService || mod?.default);
				if (typeof OrigService !== "function") return mod;
				class DesktopBridgedShortcutsService extends OrigService {
					constructor(ctx) {
						const docEl = typeof document !== "undefined" ? document.documentElement : null;
						const hadPlatformAttr = docEl && typeof docEl.hasAttribute === "function" ? docEl.hasAttribute("data-platform") : false;
						const prevPlatformAttr = docEl && hadPlatformAttr && typeof docEl.getAttribute === "function" ? docEl.getAttribute("data-platform") : null;
						const prevDatasetPlatform = docEl?.dataset ? docEl.dataset.platform : undefined;
						const hadDshDesktop = typeof window !== "undefined" && Object.prototype.hasOwnProperty.call(window, "dshDesktop");
						const prevDshDesktop = typeof window !== "undefined" ? window.dshDesktop : undefined;
						if (docEl?.dataset) {
							docEl.dataset.platform = env.datasetPlatform;
						} else if (docEl && typeof docEl.setAttribute === "function") {
							docEl.setAttribute("data-platform", env.datasetPlatform);
						}
						if (typeof window !== "undefined") {
							window.dshDesktop = {
								...(prevDshDesktop && typeof prevDshDesktop === "object" ? prevDshDesktop : {}),
								shortcuts: desktopShortcutsApi,
								keyboard: desktopKeyboardApi
							};
						}
						try {
							super(ctx);
						} finally {
							// 构造完成后立即恢复 document.documentElement.dataset.platform 与 window.dshDesktop，
							// 严防影响 @deepseek-ai/dsh-client-ui-layout（84px 交通灯宽度）及账号/模型等其它插件。
							if (docEl?.dataset) {
								if (hadPlatformAttr && prevPlatformAttr !== null) {
									docEl.dataset.platform = prevPlatformAttr;
								} else if (prevDatasetPlatform !== undefined) {
									docEl.dataset.platform = prevDatasetPlatform;
								} else {
									try { delete docEl.dataset.platform; } catch (_) {}
									if (typeof docEl.removeAttribute === "function") {
										docEl.removeAttribute("data-platform");
									}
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
						attachServiceInstance(this);
					}
					register(command) {
						if (command && typeof command.id === "string" && command.id.startsWith("desktop.") && command.defaults && command.defaults["desktop:linux"]) {
							const linuxDefault = command.defaults["desktop:linux"];
							const safeDefaults = { ...command.defaults };
							delete safeDefaults["desktop:linux"];
							const patchedCommand = { ...command, defaults: safeDefaults };
							const dispose = super.register(patchedCommand);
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
				for (const key of Object.keys(OrigService)) {
					try {
						DesktopBridgedShortcutsService[key] = OrigService[key];
					} catch (_) {}
				}
				DesktopBridgedShortcutsService.ShortcutsService = DesktopBridgedShortcutsService;
				DesktopBridgedShortcutsService.default = DesktopBridgedShortcutsService;
				if (typeof mod === "function") {
					return DesktopBridgedShortcutsService;
				}
				const wrappedMod = Object.create(null);
				Object.defineProperty(wrappedMod, Symbol.toStringTag, { value: "Module" });
				for (const key of Object.keys(mod)) {
					wrappedMod[key] = mod[key];
				}
				wrappedMod.ShortcutsService = DesktopBridgedShortcutsService;
				wrappedMod.default = DesktopBridgedShortcutsService;
				return wrappedMod;
			};

			const registerDesktopCommands = (service, ctx) => {
				if (ctx) {
					latestCommandCtx = ctx;
				}
				if (!service || typeof service.register !== "function") return () => {};
				if (typeof service.__dshDesktopCommandsDispose === "function") {
					return service.__dshDesktopCommandsDispose;
				}
				if (typeof service.__dshDesktopBootCommandsDispose === "function") {
					try { service.__dshDesktopBootCommandsDispose(); } catch (_) {}
				}
				const effectiveCtx = ctx || service.ctx;
				const disposers = [];
				for (const spec of DESKTOP_HOST_SHORTCUT_SPECS) {
					if (spec.builtin) continue;
					if (spec.macOnly && !env.isMac) continue;
					try {
						const dispose = service.register({
							id: spec.commandId,
							label: () => {
								const fromCatalog = localeCatalog[spec.labelKey];
								if (fromCatalog != null && fromCatalog !== "") return String(fromCatalog);
								const localeSvc = safeReadCtxProp(latestCommandCtx, "locale") || safeReadCtxProp(ctx, "locale") || safeReadCtxProp(service.ctx, "locale");
								const snap = localeSvc?.getSnapshot?.();
								const snapLang = typeof snap === "string" ? snap : (typeof snap?.active === "string" ? snap.active : "");
								const docLang = typeof document !== "undefined" ? (document.documentElement?.lang || "") : "";
								const activeLang = localeCode || snapLang || docLang || (typeof navigator !== "undefined" ? navigator.language : "") || "";
								return String(activeLang).toLowerCase().startsWith("zh") ? spec.fallbackZh : spec.fallbackEn;
							},
							aliases: [...spec.aliases],
							defaults: { ...spec.defaults },
							regions: ["page", "editable", "terminal"],
							modals: ["settings", "shortcuts", "other"],
							resolve: () => {
								// desktop.hide / desktop.hideOthers 由 macOS 原生应用菜单 Role 处理；
								// 返回 pass 以免 preventDefault() 拦截 WKWebView 向 [NSApp mainMenu] 转发按键。
								if (spec.prefKey !== "quit") {
									return { status: "pass" };
								}
								const conn = activeConnection || localeConnection || safeReadCtxProp(latestCommandCtx, "connection") || safeReadCtxProp(ctx, "connection") || safeReadCtxProp(service.ctx, "connection");
								if (!conn) {
									return { status: "pass" };
								}
								return {
									status: "handled",
									run: () => {
										void callDesktopRPC(conn, "shortcutAction", { action: "quit" }).catch(() => {
											if (typeof window !== "undefined" && typeof window.__DSH_DESKTOP_WINDOW_ACTION__ === "function") {
												window.__DSH_DESKTOP_WINDOW_ACTION__("quit");
											}
										});
									}
								};
							}
						});
						if (typeof dispose === "function") disposers.push(dispose);
					} catch (_) { /* ignore duplicate registration during HMR */ }
				}
				const offLocale = onLocaleChange(() => {
					if (service.registry && typeof service.registry.refreshLabels === "function") {
						try { service.registry.refreshLabels(); } catch (_) {}
					}
				});
				if (typeof offLocale === "function") disposers.push(offLocale);
				const dshLocaleSvc = safeReadCtxProp(effectiveCtx, "locale") || safeReadCtxProp(service.ctx, "locale");
				if (dshLocaleSvc && typeof dshLocaleSvc.subscribe === "function") {
					try {
						const offDshLocale = dshLocaleSvc.subscribe(() => {
							if (service.registry && typeof service.registry.refreshLabels === "function") {
								try { service.registry.refreshLabels(); } catch (_) {}
							}
						});
						if (typeof offDshLocale === "function") disposers.push(offDshLocale);
					} catch (_) {}
				}
				const disposeAll = () => {
					delete service.__dshDesktopCommandsDispose;
					for (const fn of disposers.splice(0, disposers.length)) {
						try { fn(); } catch (_) {}
					}
				};
				service.__dshDesktopCommandsDispose = disposeAll;
				if (serviceInstance !== service) {
					attachServiceInstance(service);
				} else {
					notifyCatalogListeners();
				}
				return disposeAll;
			};

			return {
				env,
				profileKey,
				shortcutsApi: desktopShortcutsApi,
				keyboardApi: desktopKeyboardApi,
				wrapShortcutsModuleFactory,
				attachServiceInstance,
				registerDesktopCommands,
				setConnection(conn) {
					activeConnection = conn;
					if (conn) {
						void callDesktopRPC(conn, "setShortcutsRecording", { active: isRecording }).catch(() => {});
					}
				},
				publishHostPrefs(prefs) {
					if (prefs && prefs.shortcuts && typeof prefs.shortcuts === "object") {
						mergeHostPrefsShortcuts(prefs.shortcuts);
					}
				},
				getCatalogSnapshot() {
					try {
						const rows = serviceInstance?.catalog?.getSnapshot?.();
						return Array.isArray(rows) ? rows : null;
					} catch (_) {
						return null;
					}
				},
				subscribeCatalog(listener) {
					if (typeof listener !== "function") return () => {};
					catalogListeners.add(listener);
					return () => {
						catalogListeners.delete(listener);
					};
				},
				subscribeService(listener) {
					if (typeof listener !== "function") return () => {};
					serviceListeners.add(listener);
					return () => {
						serviceListeners.delete(listener);
					};
				},
				getService() {
					return serviceInstance;
				}
			};
		})();

		const bootShortcutsProxy = (typeof globalThis !== "undefined" && globalThis.__DSH_DESKTOP_SHORTCUTS_PROXY__) ||
			(typeof window !== "undefined" && window.__DSH_DESKTOP_SHORTCUTS_PROXY__) || null;
		if (bootShortcutsProxy && typeof bootShortcutsProxy === "object") {
			bootShortcutsProxy.delegate = {
				shortcuts: desktopShortcutsController.shortcutsApi,
				keyboard: desktopShortcutsController.keyboardApi,
				attachService: desktopShortcutsController.attachServiceInstance
			};
			if (Array.isArray(bootShortcutsProxy.configListeners)) {
				for (const fn of bootShortcutsProxy.configListeners) {
					if (typeof fn === "function") desktopShortcutsController.shortcutsApi.subscribe(fn);
				}
			}
			if (Array.isArray(bootShortcutsProxy.keyboardListeners)) {
				for (const fn of bootShortcutsProxy.keyboardListeners) {
					if (typeof fn === "function") desktopShortcutsController.keyboardApi.subscribe(fn);
				}
			}
			if (Array.isArray(bootShortcutsProxy.pendingGets)) {
				for (const item of bootShortcutsProxy.pendingGets.splice(0, bootShortcutsProxy.pendingGets.length)) {
					if (item && typeof item.resolve === "function") {
						Promise.resolve(desktopShortcutsController.shortcutsApi.get(item.defs)).then(item.resolve);
					}
				}
			}
			if (bootShortcutsProxy.service) {
				desktopShortcutsController.attachServiceInstance(bootShortcutsProxy.service);
			}
		}

		if (typeof globalThis !== "undefined") {
			globalThis.__DSH_DESKTOP_WRAP_SHORTCUTS_FACTORY_IMPL__ = desktopShortcutsController.wrapShortcutsModuleFactory;
			globalThis.__DSH_DESKTOP_SHORTCUTS_CONTROLLER__ = desktopShortcutsController;
		}
		if (typeof window !== "undefined") {
			window.__DSH_DESKTOP_WRAP_SHORTCUTS_FACTORY_IMPL__ = desktopShortcutsController.wrapShortcutsModuleFactory;
			window.__DSH_DESKTOP_SHORTCUTS_CONTROLLER__ = desktopShortcutsController;
		}

		function installClipboardFallback() {
			if (typeof navigator === "undefined" || (typeof window !== "undefined" && window.__DSH_CLIPBOARD_FALLBACK_INSTALLED__)) return;
			if (typeof window !== "undefined") window.__DSH_CLIPBOARD_FALLBACK_INSTALLED__ = true;
			const nav = navigator;
			const originalWriteText = nav.clipboard && typeof nav.clipboard.writeText === "function"
				? nav.clipboard.writeText.bind(nav.clipboard)
				: null;

			const execCopy = (text) => {
				if (typeof document === "undefined" || typeof document.createElement !== "function" || typeof document.execCommand !== "function") return false;
				const str = text == null ? "" : String(text);
				let success = false;
				const selection = typeof window !== "undefined" && typeof window.getSelection === "function" ? window.getSelection() : null;
				const selectedRange = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
				try {
					const area = document.createElement("textarea");
					area.value = str;
					area.setAttribute("readonly", "");
					area.style.position = "fixed";
					area.style.left = "-9999px";
					area.style.top = "0";
					area.style.opacity = "0";
					(document.body || document.documentElement).appendChild(area);
					area.focus({ preventScroll: true });
					area.select();
					area.setSelectionRange(0, area.value.length);
					success = document.execCommand("copy");
					area.remove();
				} catch (_) {
					success = false;
				}
				if (selectedRange && selection) {
					try {
						selection.removeAllRanges();
						selection.addRange(selectedRange);
					} catch (_) {}
				}
				return success;
			};

			const robustWriteText = async (text) => {
				const str = text == null ? "" : String(text);
				if (execCopy(str)) {
					return;
				}
				if (originalWriteText) {
					try {
						await originalWriteText(str);
						return;
					} catch (_) {}
				}
				const nativeCopy = typeof window !== "undefined" ? window.__DSH_DESKTOP_COPY_TEXT__ : null;
				if (typeof nativeCopy === "function") {
					try {
						await nativeCopy(str);
						return;
					} catch (_) {}
				}
				if (execCopy(str)) {
					return;
				}
				throw new DOMException("Failed to copy text to clipboard", "NotAllowedError");
			};

			if (typeof Clipboard !== "undefined" && Clipboard.prototype) {
				try { Clipboard.prototype.writeText = robustWriteText; } catch (_) {}
			}
			if (nav.clipboard) {
				try { nav.clipboard.writeText = robustWriteText; } catch (_) {
					try {
						Object.defineProperty(nav.clipboard, "writeText", {
							value: robustWriteText,
							configurable: true,
							writable: true,
						});
					} catch (_) {}
				}
			} else {
				try {
					Object.defineProperty(nav, "clipboard", {
						value: { writeText: robustWriteText },
						configurable: true,
						writable: true,
					});
				} catch (_) {
					try { nav.clipboard = { writeText: robustWriteText }; } catch (_) {}
				}
			}
		}
		installClipboardFallback();

		function callDesktopRPCRaw(connection, endpoint, payload, signal) {
			try {
				return Promise.resolve(connection.rpc.call(CHANNEL, endpoint, payload || {}, signal));
			} catch (error) {
				return Promise.reject(error);
			}
		}

		function desktopHandshake(connection) {
			const request = {
				schema: CAPABILITIES_SCHEMA,
				protocol: CAPABILITIES_PROTOCOL,
				bridgeProtocol: BRIDGE_PROTOCOL,
				webviewBootProtocol: WEBVIEW_BOOT_PROTOCOL,
				transport: { selected: HTTP_TRANSPORT, candidates: [HTTP_TRANSPORT] },
				features: ["authenticated-bridge", "capability-handshake", "loopback-http", "webview-boot"]
			};
			// Capabilities is a probe, not a source of credentials. A missing or old
			// route must degrade to the existing HTTP bridge rather than block Chat.
			return callDesktopRPCRaw(connection, "capabilities", {}, undefined)
				.catch(() => undefined)
				.then(() => callDesktopRPCRaw(connection, "handshake", request, undefined))
				.then((result) => {
					const value = result?.ok ? (result.value || {}) : {};
					const selected = value?.transport?.selected;
					const state = {
						mode: selected === HTTP_TRANSPORT ? HTTP_TRANSPORT : "http-fallback",
						compatible: result?.ok === true && value?.compatible !== false,
						capabilities: value?.capabilities || value
					};
					publishTransportState(state);
					return state;
				})
				.catch(() => {
					const state = { mode: "http-fallback", compatible: false, capabilities: undefined };
					publishTransportState(state);
					return state;
				});
		}

		function ensureDesktopHandshake(connection) {
			if (!connection || (typeof connection !== "object" && typeof connection !== "function")) {
				const state = { mode: "http-fallback", compatible: false };
				publishTransportState(state);
				return Promise.resolve(state);
			}
			let pending = handshakeByConnection.get(connection);
			if (!pending) {
				pending = desktopHandshake(connection);
				handshakeByConnection.set(connection, pending);
			}
			return pending;
		}

		function callDesktopRPC(connection, endpoint, payload, signal) {
			// Negotiation is advisory and must never delay or block the existing
			// authenticated HTTP bridge. Unknown/old peers therefore keep working.
			void ensureDesktopHandshake(connection);
			return callDesktopRPCRaw(connection, endpoint, payload, signal);
		}

		// Process/link state text resolves through the shared catalog; an unknown value
		// renders itself so a newer desktop state can never show an empty chip.
		const STATE_LABEL_KEYS = Object.freeze({
			stopped: "state.stopped",
			starting: "state.starting",
			running: "state.running",
			stopping: "state.stopping",
			failed: "state.failed"
		});
		const LINK_LABEL_KEYS = Object.freeze({
			connected: "bridge.status_connected",
			reconnecting: "bridge.status_reconnecting",
			"desktop-not-running": "bridge.status_desktop_down"
		});
		function stateLabel(state) {
			return STATE_LABEL_KEYS[state] ? t(STATE_LABEL_KEYS[state]) : state;
		}
		function linkLabel(link) {
			return LINK_LABEL_KEYS[link] ? t(LINK_LABEL_KEYS[link]) : link;
		}
		const DELETE_SESSION_ACTIONS_GLOBAL = "__DSH_DESKTOP_DELETE_SESSION_ACTIONS__";
		const DELETE_SESSION_ACTIONS_EVENT = "dsh-desktop-delete-session-actions";
		if (typeof window !== "undefined" && typeof window[DELETE_SESSION_ACTIONS_GLOBAL] !== "boolean") {
			window[DELETE_SESSION_ACTIONS_GLOBAL] = true;
		}
		let deleteSessionActionsPublished = false;
		function publishDeleteSessionActions(value) {
			if (typeof value?.deleteSessionActions !== "boolean" || typeof window === "undefined") return;
			const enabled = value.deleteSessionActions;
			if (deleteSessionActionsPublished && window[DELETE_SESSION_ACTIONS_GLOBAL] === enabled) return;
			deleteSessionActionsPublished = true;
			window[DELETE_SESSION_ACTIONS_GLOBAL] = enabled;
			if (typeof window.dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
			window.dispatchEvent(new CustomEvent(DELETE_SESSION_ACTIONS_EVENT, { detail: enabled }));
		}
		const HOVER_MESSAGE_ACTIONS_GLOBAL = "__DSH_DESKTOP_HOVER_MESSAGE_ACTIONS__";
		const HOVER_MESSAGE_ACTIONS_EVENT = "dsh-desktop-hover-message-actions";
		const HOVER_MESSAGE_ACTIONS_ATTR = "data-dsh-desktop-hover-message-actions";
		const HOVER_MESSAGE_ACTIONS_STYLE_ID = "deepseek-harness-desktop-hover-message-actions";
		if (typeof window !== "undefined" && typeof window[HOVER_MESSAGE_ACTIONS_GLOBAL] !== "boolean") {
			window[HOVER_MESSAGE_ACTIONS_GLOBAL] = true;
		}
		let hoverMessageActionsPublished = false;
		function publishHoverMessageActions(value) {
			if (typeof value?.hoverMessageActions !== "boolean" || typeof window === "undefined") return;
			const enabled = value.hoverMessageActions;
			if (hoverMessageActionsPublished && window[HOVER_MESSAGE_ACTIONS_GLOBAL] === enabled) return;
			hoverMessageActionsPublished = true;
			window[HOVER_MESSAGE_ACTIONS_GLOBAL] = enabled;
			if (typeof window.dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
			window.dispatchEvent(new CustomEvent(HOVER_MESSAGE_ACTIONS_EVENT, { detail: enabled }));
		}
		// Session selection can change before Chat has hydrated the new history. The overlay
		// listens to this signal so it can clear the old mirror without coupling to DSH internals.
		const ACTIVE_SESSION_GLOBAL = "__DSH_DESKTOP_ACTIVE_SESSION_ID__";
		const ACTIVE_SESSION_EVENT = "dsh-desktop-active-session-changed";
		function normalizeActiveSessionId(value) {
			if (value && typeof value === "object") value = value.sessionId || value.id;
			return String(value || "").trim();
		}
		function publishActiveSessionId(value) {
			if (typeof window === "undefined") return;
			const next = normalizeActiveSessionId(value);
			const previous = normalizeActiveSessionId(window[ACTIVE_SESSION_GLOBAL]);
			if (previous === next) return;
			window[ACTIVE_SESSION_GLOBAL] = next;
			if (typeof window.dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
			window.dispatchEvent(new CustomEvent(ACTIVE_SESSION_EVENT, { detail: next }));
		}
		const PROMPT_OVERLAY_ATTR = "data-dsh-desktop-prompt-overlay";
		const PROMPT_OVERLAY_CONTENT_ATTR = "data-dsh-desktop-prompt-overlay-content";
		const PROMPT_OVERLAY_MEDIA_ATTR = "data-dsh-desktop-prompt-overlay-media";
		const PROMPT_OVERLAY_FILES_ATTR = "data-dsh-desktop-prompt-overlay-files";
		const PROMPT_OVERLAY_ATTACHMENTS_ATTR = "data-dsh-desktop-prompt-overlay-attachments";
		const PROMPT_OVERLAY_TEXT_ATTR = "data-dsh-desktop-prompt-overlay-text";
		// The scrolling box, INSIDE the card. Kept separate from the card so the card's padding
		// stays on screen while the text scrolls (see the CSS comment below).
		const PROMPT_OVERLAY_BODY_ATTR = "data-dsh-desktop-prompt-overlay-body";
		// Set while the body can still scroll down, which fades the body's last visible line so a
		// clipped line reads as "more below" rather than as a hard cut.
		const PROMPT_OVERLAY_MORE_BELOW_ATTR = "data-dsh-desktop-prompt-overlay-more-below";
		const PROMPT_OVERLAY_VARIANT_ATTR = "data-dsh-desktop-prompt-overlay-variant";
		const PROMPT_OVERLAY_LOAD_OLDER_ATTR = "data-dsh-desktop-prompt-overlay-load-older";
		const PROMPT_OVERLAY_ENCOUNTER_OLDER_ATTR = "data-dsh-desktop-prompt-overlay-encounter-older";
		const PROMPT_OVERLAY_DIVIDER_ATTR = "data-dsh-desktop-prompt-overlay-divider";
		// Height of the fading band at the bottom of the body, about one prompt line (.86rem at
		// 1.45 line-height is ~20px). It is EXTRA space reserved on top of the configured line
		// budget — see PROMPT_OVERLAY_CHROME_PX — so the fade is always a peek at the line below
		// and never eats into the lines the user asked to read.
		const PROMPT_OVERLAY_FADE_PX = 20;
		// Prefixed so it cannot collide with a keyframes name owned by the Chat app or a plugin.
		const PROMPT_OVERLAY_STRIP_IN = "dsh-desktop-prompt-overlay-strip-in";
		const PROMPT_OVERLAY_ITEM_ATTR = "data-dsh-desktop-prompt-overlay-item";
		const PROMPT_OVERLAY_MORE_ATTR = "data-dsh-desktop-prompt-overlay-more";
		const PROMPT_OVERLAY_TOOLBAR_ATTR = "data-dsh-desktop-prompt-overlay-toolbar";
		const PROMPT_OVERLAY_TIME_ATTR = "data-dsh-desktop-prompt-overlay-time";
		const PROMPT_OVERLAY_ACTION_ATTR = "data-dsh-desktop-prompt-overlay-action";
		const PROMPT_OVERLAY_ACTION_DONE_ATTR = "data-dsh-desktop-prompt-overlay-action-done";
		// Stable per-control key. aria-label alone is not one: two "复制" buttons would share
		// it, and the native control rewrites that label to "复制成功" while the check shows.
		const PROMPT_OVERLAY_ACTION_KEY_ATTR = "data-dsh-desktop-prompt-overlay-action-key";
		// Set on a strip that replaced an already-visible one, so the entrance animation
		// does not replay under a resting pointer (that replay is the capsule flash).
		const PROMPT_OVERLAY_STRIP_SETTLED_ATTR = "data-dsh-desktop-prompt-overlay-strip-settled";
		// Marks the inline SVG inside an action button, so the stylesheet can size it and a test
		// can read which official glyph is on screen.
		const PROMPT_OVERLAY_GLYPH_ATTR = "data-dsh-desktop-prompt-overlay-glyph";
		// Carries the hovered action's label for the strip-level tooltip, which renders in the
		// empty lane beside the strip (outside the card) instead of over its text.
		const PROMPT_OVERLAY_HINT_ATTR = "data-dsh-desktop-prompt-overlay-hint";
		// The bridge settings panel and the floating prompt both render inside the Chat
		// webview, which cannot reach Wails bindings. The desktop control plane serves the
		// same embedded catalog the config window uses (GET /v1/locale-bundle), so every
		// surface shares one translation set (see AGENTS.md § 国际化).
		const LOCALE_BUNDLE_GLOBAL = "__DSH_DESKTOP_LOCALE_BUNDLE__";
		// English fallback for the few strings that can render before the bundle arrives:
		// the floating prompt overlay mounts on scroll, ahead of any async fetch.
		const EARLY_FALLBACK_EN = Object.freeze({
			"bridge.overlay_label": "Floating prompt",
			"bridge.overlay_toolbar": "Prompt actions",
			"bridge.overlay_hidden": "(prompt content unavailable)",
			"bridge.overlay_action": "Action",
			"bridge.overlay_attachment": "Attachment",
			"bridge.overlay_copied": "Copied",
			"bridge.overlay_more": "{0} more",
			"bridge.overlay_load_older": "Load older",
			"bridge.overlay_loading": "Loading…",
			"bridge.overlay_max_lines": "Max prompt lines",
			// The settings nav resolves its label once, possibly before the catalog arrives.
			"tray.open_settings": "Desktop settings",
			"bridge.cli_version": "CLI Version: {0}",
			"bridge.cli_label": "CLI version",
			"bridge.cli_history": "Version history",
			"bridge.cli_tags": "Release tag",
			"bridge.cli_tag_save_failed": "Could not save the release tag. Try again.",
			"bridge.cli_checking": "Checking CLI versions…",
			"bridge.cli_check_failed": "Could not check npm. Try again.",
			"bridge.cli_disconnected": "Reconnect the desktop bridge to check versions.",
			"bridge.cli_unsupported": "This desktop bridge does not support CLI version checks.",
			"bridge.cli_available": "{0} available",
			"bridge.cli_current": "Up to date for {0}",
			"bridge.cli_ahead": "Local version is newer",
			"bridge.cli_missing": "npm does not have a version for the {0} tag.",
			"bridge.cli_no_downgrade": "The local CLI is newer than {0}. No downgrade is recommended.",
			"bridge.cli_unknown": "The local CLI version could not be compared.",
			"bridge.cli_count": "Versions: {0}",
			"bridge.cli_pick": "Version",
			"bridge.cli_installed": "Installed",
			"bridge.cli_tag_target": "Tag target",
			"bridge.cli_published": "Published {0}",
			"bridge.cli_open_notes": "Read official notes",
			"bridge.cli_open_npm": "View on npm",
			"bridge.cli_notes_local": "This local version was not found on npm.",
			"bridge.cli_notes_loading": "Loading release notes…",
			"bridge.cli_notes_failed": "Could not load release notes. Try again.",
			"bridge.cli_notes_missing": "No official release notes for this version.",
			"bridge.cli_read_only": "Checks only. Does not install or restart DSH.",
			"bridge.cli_guide": "Manual update guide",
			"bridge.cli_guide_title": "Use your original installation method",
			"bridge.cli_guide_npm": "If you installed DSH globally with npm, copy this command and run it yourself in a terminal.",
			"bridge.cli_guide_other": "For Homebrew or other tools, check whether your original source offers this version.",
			"bridge.cli_copy": "Copy command",
			"bridge.cli_copied": "Command copied.",
			"bridge.cli_copy_failed": "Could not copy. Select the command and copy it manually.",
			"bridge.restart_open_chat": "Reopen",
			"bridge.status_connected": "Connected to desktop",
			"bridge.session_delete_menu": "Delete session",
			"bridge.session_delete_confirm": "Delete this session permanently from disk? Child sessions are deleted first. This action cannot be undone.",
			"bridge.session_delete_failed": "The session could not be deleted: {0}",
			"field.delete_session_actions": "Show the “Delete session” menu",
			"field.delete_session_actions_hint": "Show “Delete session” in the session actions menu for active and archived sessions. Deleting permanently removes the local session record from disk.",
			"bridge.session_delete_title": "Delete session?",
			"bridge.session_delete_cancel": "Cancel",
			"bridge.session_delete_dismiss": "OK",
			"bridge.session_delete_action": "Delete",
			"bridge.archived_batch_select_all": "Select all",
			"bridge.archived_batch_selected": "Selected {0}",
			"bridge.archived_batch_unarchive": "Unarchive selected",
			"bridge.archived_batch_delete": "Delete selected",
			"bridge.archived_batch_unarchive_title": "Unarchive selected sessions?",
			"bridge.archived_batch_unarchive_confirm": "Unarchive {0} selected sessions?",
			"bridge.archived_batch_delete_title": "Delete selected sessions?",
			"bridge.archived_batch_delete_confirm": "Permanently delete {0} selected sessions from disk? Child sessions are deleted first. This action cannot be undone.",
			"bridge.archived_batch_progress_title": "Processing sessions",
			"bridge.archived_batch_progress": "Processing {0} of {1}: {2}",
			"bridge.archived_batch_done": "Completed {0} of {1}",
			"bridge.archived_batch_partial": "Completed {0} of {1}; {2} failed.",
			"bridge.archived_batch_close": "Close",
			"bridge.theme_appearance_title": "Appearance",
			"bridge.theme_light": "Light",
			"bridge.theme_dark": "Dark",
			"bridge.theme_idea_dark": "Eye-Care Dark",
			"bridge.theme_system": "System",
			"field.eye_care_theme": "Add Eye-Care Dark theme",
			"field.eye_care_theme_hint": "Provide a neutral soft-charcoal “Eye-Care Dark” option under General → Appearance and persist it across restarts; falls back to the official Dark theme when disabled or opened outside this desktop app.",
			"notifications.nav": "Notifications",
			"notifications.loading": "Loading notification settings…",
			"field.full_agent_presets": "Show all Agent preset modes",
			"field.full_agent_presets_hint": "Always display the complete list of Agent presets (including PTC mode, Minimal mode, and any future presets) in the new-task switcher and Agent presets settings, regardless of whether “Show coding view” is turned off.",
		});
		let localeCatalog = Object.create(null);
		let localeCode = "";
		let localeConnection = null;
		function t(key, ...vars) {
			let text = localeCatalog[key];
			if (text == null || text === "") text = EARLY_FALLBACK_EN[key];
			// Never render a raw key: falling back to the key would look broken in the UI.
			if (text == null || text === "") return key;
			text = String(text);
			for (let index = 0; index < vars.length; index += 1) {
				text = text.split("{" + index + "}").join(vars[index] == null ? "" : String(vars[index]));
			}
			return text;
		}
		// The host reports stable, language-neutral error codes. Map them to catalog keys so
		// a bridge error follows the UI language instead of the host's English fallback text.
		// Unknown codes keep the host message (a newer host may know more than this client).
		const DESKTOP_ERROR_KEYS = Object.freeze({
			"desktop-bridge/not-allowed": "bridge.err_not_allowed",
			"desktop-bridge/desktop-not-running": "bridge.err_desktop_not_running",
			"desktop-bridge/unavailable": "bridge.err_unreachable",
			"desktop-bridge/aborted": "bridge.err_cancelled",
			"desktop-bridge/delete-invalid-id": "bridge.session_delete_failed",
			"desktop-bridge/delete-busy": "bridge.session_delete_failed",
			"desktop-bridge/delete-unsupported": "bridge.session_delete_failed",
			"desktop-bridge/delete-subagent": "bridge.session_delete_failed",
			"desktop-bridge/delete-has-children": "bridge.session_delete_failed",
			"desktop-bridge/delete-unsafe-path": "bridge.session_delete_failed",
			"desktop-bridge/delete-not-found": "bridge.session_delete_failed",
			"desktop-bridge/delete-failed": "bridge.session_delete_failed"
		});
		function desktopErrorMessage(error) {
			const key = error && typeof error.code === "string" ? DESKTOP_ERROR_KEYS[error.code] : "";
			if (key) return key === "bridge.session_delete_failed" ? t(key, error?.message || "") : t(key);
			return (error && typeof error.message === "string" && error.message.trim()) || t("bridge.err_call");
		}
		function currentLocale() {
			return localeCode;
		}
		// Some labels resolve once and are then cached by their owner (the settings nav is the
		// important one), so a catalog arriving later would leave them stale. Those owners
		// subscribe here and re-register when the language really changes.
		const localeChangeHandlers = new Set();
		function onLocaleChange(handler) {
			if (typeof handler !== "function") return () => {};
			localeChangeHandlers.add(handler);
			return () => {
				localeChangeHandlers.delete(handler);
			};
		}
		function setLocaleBundle(bundle) {
			if (!bundle || typeof bundle !== "object") return false;
			const catalog = bundle.catalog;
			if (!catalog || typeof catalog !== "object") return false;
			const next = typeof bundle.locale === "string" ? bundle.locale : "";
			const changed = next !== localeCode;
			localeCatalog = catalog;
			localeCode = next;
			if (typeof window !== "undefined") {
				window[LOCALE_BUNDLE_GLOBAL] = { locale: localeCode, catalog };
				// 同步更新非 macOS 页面内悬浮窗控按钮的提示文案
				if (typeof window.__DSH_DESKTOP_SET_CHROME_TITLES__ === "function") {
					try {
						window.__DSH_DESKTOP_SET_CHROME_TITLES__({
							settings: catalog["chrome.open_settings"],
							minimize: catalog["chrome.minimize"],
							maximize: catalog["chrome.maximize"],
							close: catalog["chrome.close"]
						});
					} catch (_) {}
				}
			}
			if (!changed) return true;
			for (const handler of [...localeChangeHandlers]) {
				try { handler(localeCode); } catch (_) { /* one bad listener must not break i18n */ }
			}
			return true;
		}
		function loadLocaleBundle() {
			if (!localeConnection) return Promise.resolve(false);
			// Non-fatal: a failed fetch keeps the English fallback for the handful of
			// strings that can render before the next successful load.
			return callDesktopRPC(localeConnection, "localeBundle", {}, undefined)
				.then((result) => (result?.ok ? setLocaleBundle(result.value) : false))
				.catch(() => false);
		}
		function publishPromptOverlayLanguage(value) {
			const next = typeof value?.resolvedLocale === "string" ? value.resolvedLocale : "";
			if (!next || next === localeCode) return;
			void loadLocaleBundle();
		}
		// Line budget for the floating card, published from desktop prefs. Read through a
		// function (never captured in a constant) so a settings change re-resolves on repaint.
		const PROMPT_OVERLAY_MAX_LINES_GLOBAL = "__DSH_DESKTOP_PROMPT_OVERLAY_MAX_LINES__";
		function promptOverlayMaxLines() {
			const raw = typeof window !== "undefined" ? Number(window[PROMPT_OVERLAY_MAX_LINES_GLOBAL]) : NaN;
			if (!Number.isFinite(raw)) return PROMPT_OVERLAY_DEFAULT_LINES;
			return Math.max(PROMPT_OVERLAY_MIN_LINES, Math.min(PROMPT_OVERLAY_MAX_LINES, Math.round(raw)));
		}
		// Same clamp as the card, used by the settings control so the shown value always
		// matches what the card will actually do.
		function promptOverlayMaxLinesFromPrefs(prefs) {
			const raw = Number(prefs?.promptOverlayMaxLines);
			if (!Number.isFinite(raw)) return PROMPT_OVERLAY_DEFAULT_LINES;
			return Math.max(PROMPT_OVERLAY_MIN_LINES, Math.min(PROMPT_OVERLAY_MAX_LINES, Math.round(raw)));
		}
		function publishPromptOverlayMaxLines(value) {
			const raw = Number(value?.promptOverlayMaxLines);
			if (!Number.isFinite(raw) || typeof window === "undefined") return;
			const next = Math.max(PROMPT_OVERLAY_MIN_LINES, Math.min(PROMPT_OVERLAY_MAX_LINES, Math.round(raw)));
			if (window[PROMPT_OVERLAY_MAX_LINES_GLOBAL] === next) return;
			window[PROMPT_OVERLAY_MAX_LINES_GLOBAL] = next;
			// Nothing else repaints on a settings change, so the card would keep the old height
			// until the next scroll. Ask for a rebuild now.
			if (typeof promptOverlayRefresh === "function") promptOverlayRefresh();
		}
		const PROMPT_OVERLAY_TOP_PROTECTION_PX = 56;
		// Only a fallback: when nothing is measurable the card still needs a sane width.
		const PROMPT_OVERLAY_MAX_WIDTH_PX = 760;
		// Sticky shelf horizontal extent (dsh-client-ui-conversation / chat):
		// 1) CSS var --dsh-chat-content-width on the conversation content / column /
		//    scroll root (official column is max-width:var(...); margin:0 auto).
		// 2) Width-handle inner (then outer) span when the var is missing.
		// 3) Chat message column walk.
		// 4) Last resort: conversation pane with a clear inset — never treat pane−inset
		//    as the happy path when the var is present but unparsable (avoids full-bleed).
		const PROMPT_OVERLAY_EXPAND_PX = 20;
		const PROMPT_OVERLAY_PANE_INSET_PX = 8;
		const PROMPT_OVERLAY_EPSILON = 1;
		const CHAT_CONTENT_WIDTH_VAR = "--dsh-chat-content-width";
		const CHAT_USER_WIDTH_VAR = "--dsh-chat-user-width";
		const CONVERSATION_COLUMN_WIDTH_VAR = "--dsh-conversation-column-width";
		// When expand alone would push the shelf past ~95% of the pane while the content
		// width itself is narrower, shrink expand so the shelf does not read edge-flush.
		const PROMPT_OVERLAY_NEAR_FULL_RATIO = 0.95;
		// Prompt-line budget for the card. Mirrors the desktop pref bounds; clamped here too so
		// a stale value can never produce an unusable card.
		const PROMPT_OVERLAY_MIN_LINES = 2;
		const PROMPT_OVERLAY_MAX_LINES = 21;
		const PROMPT_OVERLAY_DEFAULT_LINES = 5;
		// .86rem font at 1.45 line-height expressed in rem, so CSS does the font math itself.
		const PROMPT_OVERLAY_LINE_HEIGHT_REM = 1.247;
		const PROMPT_OVERLAY_ACTION_DONE_MS = 1400;
		// Symmetric body padding, so a text-only card and an attachments+text card share the
		// same top and bottom inset instead of the old 10px/14px asymmetry.
		const PROMPT_OVERLAY_CONTENT_PAD = 12;
		// Right padding is kept at 0 so the vertical scrollbar sits flush against the right border,
		// maximizing horizontal space for reading prompts.
		const PROMPT_OVERLAY_CONTENT_PAD_RIGHT = 0;
		// The action strip is placed ON the last line of the card instead of owning a row below
		// it. A row below the text was what made a single-line prompt look "offset down", and for
		// an attachment-only card it drifted a whole row lower still. Its own box is the control
		// plus the strip's vertical padding — the number the centring math positions against.
		const PROMPT_OVERLAY_ACTION_SIZE = 22;
		// Vertical breathing room inside the pill. The strip is a compact overlay control, not a
		// second toolbar: at 26px tall with 16px glyphs it crowded the line it hangs on.
		const PROMPT_OVERLAY_STRIP_PAD = 1;
		const PROMPT_OVERLAY_STRIP_PAD_RIGHT = 3;
		const PROMPT_OVERLAY_STRIP_PAD_LEFT = 7;
		const PROMPT_OVERLAY_STRIP_GAP = 2;
		const PROMPT_OVERLAY_STRIP_H = PROMPT_OVERLAY_ACTION_SIZE + PROMPT_OVERLAY_STRIP_PAD * 2;
		// Everything the card spends on chrome rather than content: body padding and the fading
		// peek band. The strip is NOT chrome any more — it floats over the last line, so reserving
		// its row only pushed the text up and left a blank band under it. Reserving the band here
		// is still the point: it must be ADDITIONAL to the configured line budget, otherwise the
		// fade silently shortens it and a "2 lines" card shows fewer than two readable lines.
		const PROMPT_OVERLAY_CHROME_PX = PROMPT_OVERLAY_CONTENT_PAD * 2 + PROMPT_OVERLAY_FADE_PX;
		// Official Chat glyphs, copied verbatim from the installed DSH bundle
		// (IconCopyOutline16 / IconCheckOutline16) so the overlay's controls are the same drawing
		// as Chat's own rather than a lookalike. One filled path each — not the two hand-drawn
		// strokes used before, which were also MIRRORED (front sheet bottom-right, official
		// bottom-left), which is why they read as "ugly" next to the real thing.
		const PROMPT_OVERLAY_ICON_COPY = "M6.14929 4.02032C7.11197 4.02032 7.87983 4.02016 8.49597 4.07598C9.12128 4.13269 9.65792 4.25188 10.1415 4.53106C10.7202 4.8653 11.2008 5.3459 11.535 5.92462C11.8142 6.40818 11.9334 6.94481 11.9901 7.57012C12.0459 8.18625 12.0458 8.95419 12.0458 9.9168C12.0458 10.8795 12.0459 11.6473 11.9901 12.2635C11.9334 12.8888 11.8142 13.4254 11.535 13.909C11.2008 14.4877 10.7202 14.9683 10.1415 15.3025C9.65792 15.5817 9.12128 15.7009 8.49597 15.7576C7.87984 15.8134 7.11196 15.8133 6.14929 15.8133C5.18667 15.8133 4.41874 15.8134 3.80261 15.7576C3.1773 15.7009 2.64067 15.5817 2.1571 15.3025C1.5784 14.9683 1.09778 14.4877 0.76355 13.909C0.484366 13.4254 0.365184 12.8888 0.308472 12.2635C0.252649 11.6473 0.252808 10.8795 0.252808 9.9168C0.252808 8.95418 0.252664 8.18625 0.308472 7.57012C0.365184 6.94481 0.484366 6.40818 0.76355 5.92462C1.09777 5.34589 1.57839 4.86529 2.1571 4.53106C2.64067 4.25188 3.1773 4.13269 3.80261 4.07598C4.41874 4.02017 5.18666 4.02032 6.14929 4.02032ZM6.14929 5.37774C5.16181 5.37774 4.46634 5.37761 3.92566 5.42657C3.39434 5.47472 3.07859 5.56574 2.83582 5.70587C2.4632 5.92106 2.15354 6.2307 1.93835 6.60333C1.79823 6.8461 1.70721 7.16185 1.65906 7.69317C1.6101 8.23385 1.61023 8.92933 1.61023 9.9168C1.61023 10.9043 1.61009 11.5998 1.65906 12.1404C1.70721 12.6717 1.79823 12.9875 1.93835 13.2303C2.15356 13.6029 2.46321 13.9126 2.83582 14.1277C3.07859 14.2679 3.39434 14.3589 3.92566 14.407C4.46634 14.456 5.16182 14.4559 6.14929 14.4559C7.13682 14.4559 7.83224 14.456 8.37292 14.407C8.90425 14.3589 9.21999 14.2679 9.46277 14.1277C9.83535 13.9126 10.145 13.6029 10.3602 13.2303C10.5004 12.9875 10.5914 12.6717 10.6395 12.1404C10.6885 11.5998 10.6884 10.9043 10.6884 9.9168C10.6884 8.92934 10.6885 8.23384 10.6395 7.69317C10.5914 7.16185 10.5004 6.8461 10.3602 6.60333C10.1451 6.23071 9.83536 5.92107 9.46277 5.70587C9.21999 5.56574 8.90424 5.47472 8.37292 5.42657C7.83224 5.3776 7.13682 5.37774 6.14929 5.37774ZM9.80164 0.367975C10.7638 0.367975 11.5314 0.36788 12.1473 0.423639C12.7726 0.480307 13.3093 0.598759 13.7928 0.877741C14.3717 1.21192 14.8521 1.69355 15.1864 2.27227C15.4655 2.75574 15.5857 3.29164 15.6425 3.9168C15.6983 4.53301 15.6971 5.3016 15.6971 6.26446V7.82989C15.6971 8.29264 15.6989 8.58993 15.6649 8.84844C15.4668 10.3525 14.401 11.5738 12.9833 11.9988V10.5467C13.6973 10.1903 14.2105 9.49662 14.3192 8.67169C14.3387 8.52347 14.3407 8.3358 14.3407 7.82989V6.26446C14.3407 5.27706 14.3398 4.58149 14.2909 4.04083C14.2428 3.50968 14.1526 3.19372 14.0126 2.95098C13.7974 2.57849 13.4876 2.26869 13.1151 2.05352C12.8724 1.91347 12.5564 1.82237 12.0253 1.77423C11.4847 1.72528 10.7888 1.7254 9.80164 1.7254H7.71472C6.7562 1.72558 5.92665 2.27697 5.52332 3.07891H4.07019C4.54221 1.51132 5.9932 0.368186 7.71472 0.367975H9.80164Z";
		const PROMPT_OVERLAY_ICON_CHECK = "M15.0498 3.92579L8.49512 12.3818C8.25774 12.6881 8.04517 12.9645 7.84668 13.1689C7.63957 13.3823 7.38732 13.5841 7.04492 13.6719C6.86373 13.7183 6.6757 13.7346 6.48926 13.7197C6.13666 13.6915 5.8528 13.5355 5.6123 13.3604C5.38201 13.1926 5.12573 12.9567 4.83984 12.6953L1.03125 9.21289L1.96875 8.1875L5.77734 11.6699C6.08684 11.9529 6.27773 12.1249 6.43066 12.2363C6.50183 12.2882 6.54699 12.3135 6.57324 12.3252C6.58525 12.3305 6.59269 12.3322 6.5957 12.333C6.59802 12.3336 6.59961 12.334 6.59961 12.334C6.63317 12.3367 6.66758 12.3335 6.7002 12.3252C6.7002 12.3252 6.70211 12.3251 6.7041 12.3242C6.70698 12.3229 6.71348 12.319 6.72461 12.3115C6.74849 12.2956 6.78843 12.2642 6.84961 12.2012C6.98138 12.0654 7.13957 11.8628 7.39648 11.5313L13.9502 3.07422L15.0498 3.92579Z";
		const PROMPT_OVERLAY_ICON_LOAD_OLDER = "M8 3.5L12.5 8H9.5V13.5H6.5V8H3.5L8 3.5Z";
		// Scaled with the 22px control: a 16px glyph inside it looked pinned edge to edge.
		const PROMPT_OVERLAY_ICON_PX = 13;
		// The timestamp is metadata beside a 22px control; at .72rem it stretched the pill wider
		// than the glyph sharing its row.
		const PROMPT_OVERLAY_TIME_REM = ".68rem";
		// Last-resort line height (px) when the browser reports no usable value: .86rem at 1.45.
		const PROMPT_OVERLAY_LINE_FALLBACK = PROMPT_OVERLAY_LINE_HEIGHT_REM * 16;
		// Thumbnail grid metrics; the overflow chip occupies exactly one cell so a 2-row cap
		// stays exact.
		const PROMPT_OVERLAY_THUMB_W = 64;
		const PROMPT_OVERLAY_THUMB_H = 48;
		const PROMPT_OVERLAY_THUMB_GAP = 6;
		const PROMPT_OVERLAY_MEDIA_ROWS = 2;
		// Target grid-track width for file chips; CSS uses exactly the computed column count.
		const PROMPT_OVERLAY_CHIP_AVG_W = 120;
		const PROMPT_OVERLAY_CHIP_ROW_H = 30;
		// Vertical padding the body adds around the attachment block.
		const PROMPT_OVERLAY_BLOCK_PAD = 2;
		function hoverMessageActionsCSS() {
			const root = "html[" + HOVER_MESSAGE_ACTIONS_ATTR + "]";
			const overlayPath = "[" + PROMPT_OVERLAY_ATTR + "]";
			const contentPath = overlayPath + " [" + PROMPT_OVERLAY_CONTENT_ATTR + "]";
			const mediaPath = contentPath + " [" + PROMPT_OVERLAY_MEDIA_ATTR + "]";
			const morePath = contentPath + " [" + PROMPT_OVERLAY_MORE_ATTR + "]";
			const filesPath = contentPath + " [" + PROMPT_OVERLAY_FILES_ATTR + "]";
			const bodyPath = contentPath + " [" + PROMPT_OVERLAY_BODY_ATTR + "]";
			const textPath = contentPath + " [" + PROMPT_OVERLAY_TEXT_ATTR + "]";
			// The toolbar is a child of the overlay, NOT of the scrolling body, so it anchors
			// against the card and never scrolls away with the text.
			const toolbarPath = overlayPath + " [" + PROMPT_OVERLAY_TOOLBAR_ATTR + "]";
			const timePath = toolbarPath + " [" + PROMPT_OVERLAY_TIME_ATTR + "]";
			const actionPath = toolbarPath + " [" + PROMPT_OVERLAY_ACTION_ATTR + "]";
			const loadOlderPath = toolbarPath + " [" + PROMPT_OVERLAY_LOAD_OLDER_ATTR + "]";
			const dividerPath = toolbarPath + " [" + PROMPT_OVERLAY_DIVIDER_ATTR + "]";
			const overlay = root + " " + overlayPath;
			const content = root + " " + contentPath;
			const body = root + " " + bodyPath;
			const media = root + " " + mediaPath;
			const attachments = content + " [" + PROMPT_OVERLAY_ATTACHMENTS_ATTR + "]";
			const more = root + " " + morePath;
			const files = root + " " + filesPath;
			const text = root + " " + textPath;
			const toolbar = root + " " + toolbarPath;
			const time = root + " " + timePath;
			const action = root + " " + actionPath;
			const loadOlder = root + " " + loadOlderPath;
			const divider = root + " " + dividerPath;
			// Descendant paths re-anchored on the overlay element, for `:hover`-prefixed selectors.
			const toolbarSuffix = " [" + PROMPT_OVERLAY_TOOLBAR_ATTR + "]";
			const bodySuffix = " [" + PROMPT_OVERLAY_BODY_ATTR + "]";
			// The bottom fade ramp: opaque until the band starts, then linear to fully transparent at
			// the very bottom edge. Ending it AT the edge (not above it) is what keeps the band a
			// fading peek instead of a strip of invisible content followed by dead space.
			const fadeMask = "linear-gradient(to bottom, #000 calc(100% - " + PROMPT_OVERLAY_FADE_PX + "px), transparent)";
			// Sticky shelf: above chat content (0–6) / with dock chrome (~10), below menus (70/100),
			// float (60), and Modal (1000). DSH 0.1.7-rc.1 has no --dsw-z-index-* tokens (hardcoded
			// layers); prefer --dsw-z-index-sticky if upstream adds it, else fall back to 10.
			// Was --dsw-z-index-popover/30 which covered 「本会话的审阅模型」 and similar dialogs.
			return [
								overlay + " { position: fixed !important; z-index: var(--dsw-z-index-sticky, 10) !important; box-sizing: border-box !important; display: flex !important; flex-direction: column !important; pointer-events: auto !important; opacity: 1 !important; outline: none !important; max-height: min(var(--dsh-desktop-prompt-overlay-avail, 100vh), calc(var(--dsh-desktop-prompt-overlay-lines, " + PROMPT_OVERLAY_DEFAULT_LINES + ") * " + PROMPT_OVERLAY_LINE_HEIGHT_REM + "rem + var(--dsh-desktop-prompt-overlay-extra, 0px) + " + PROMPT_OVERLAY_CHROME_PX + "px)) !important; }",
				content + " { content-visibility: visible !important; display: flex !important; flex-direction: column !important; font-size: .86rem !important; gap: 8px !important; position: relative !important; box-sizing: border-box !important; width: 100% !important; max-width: 100% !important; max-height: min(var(--dsh-desktop-prompt-overlay-avail, 100vh), calc(var(--dsh-desktop-prompt-overlay-lines, " + PROMPT_OVERLAY_DEFAULT_LINES + ") * " + PROMPT_OVERLAY_LINE_HEIGHT_REM + "rem + var(--dsh-desktop-prompt-overlay-extra, 0px) + " + PROMPT_OVERLAY_FADE_PX + "px)) !important; flex: 1 1 auto !important; min-height: 0 !important; margin: 0 !important; overflow: hidden !important; pointer-events: auto !important; padding: " + PROMPT_OVERLAY_CONTENT_PAD + "px " + PROMPT_OVERLAY_CONTENT_PAD_RIGHT + "px " + PROMPT_OVERLAY_CONTENT_PAD + "px " + PROMPT_OVERLAY_CONTENT_PAD + "px !important; border: .5px solid color-mix(in srgb, var(--dsw-alias-border-l2, rgba(127,127,127,.22)) 80%, transparent) !important; border-top: 0 !important; border-radius: 0 0 16px 16px !important; background: color-mix(in srgb, var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-canvas, Canvas)) 90%, transparent) !important; -webkit-backdrop-filter: blur(16px) saturate(1.12) !important; backdrop-filter: blur(16px) saturate(1.12) !important; box-shadow: 0 12px 28px -6px rgba(0, 0, 0, 0.26), 0 3px 12px -7px rgba(0, 0, 0, 0.12) !important; }",
				// The card itself must NOT scroll. Scrolling is delegated to this inner body, which the
				// card's padding insets on every side. A scroll container's own padding-bottom scrolls
				// out of view, so a card that scrolled itself clipped its last line flush against the
				// bottom border while keeping its top padding — the asymmetric look this fixes.
				body + " { display: flex !important; flex-direction: column !important; gap: 8px !important; flex: 1 1 auto !important; min-height: 0 !important; overflow-x: hidden !important; overflow-y: auto !important; overscroll-behavior: contain !important; scrollbar-width: thin !important; scrollbar-color: color-mix(in srgb, var(--dsw-alias-text-tertiary, #8a8a8a) 15%, transparent) transparent !important; transition: scrollbar-color .15s ease !important; padding-right: 6px !important; }",
				overlay + ":hover" + bodySuffix + ", " + overlay + ":focus-within" + bodySuffix + " { scrollbar-color: color-mix(in srgb, var(--dsw-alias-text-tertiary, #8a8a8a) 32%, transparent) transparent !important; }",
				// Text fades out at the very bottom so the next line looks like it continues below. A mask
				// on the scroller is used instead of a painted gradient: the text fades to transparent
				// and the card's own (translucent, blurred) surface shows through, so there is no need
				// to colour-match the card background. The ramp finishes above the bottom edge, so the
				// clipped line is gone rather than half-visible.
				body + "[" + PROMPT_OVERLAY_MORE_BELOW_ATTR + "] { -webkit-mask-image: " + fadeMask + " !important; mask-image: " + fadeMask + " !important; }",
				body + "::-webkit-scrollbar { width: 5px !important; height: 5px !important; }",
				body + "::-webkit-scrollbar-track { background: transparent !important; margin: 4px 0 8px 0 !important; }",
				// Unfocused / default state: lower contrast (subtle 15% opacity), so it doesn't distract when reading.
				body + "::-webkit-scrollbar-thumb { border: none !important; border-radius: 999px !important; background: color-mix(in srgb, var(--dsw-alias-text-tertiary, #8a8a8a) 15%, transparent) !important; background-clip: padding-box !important; transition: background .15s ease !important; }",
				// Restores current contrast (30%) when card is hovered or focused, and 48% when directly hovered on thumb.
				overlay + ":hover" + bodySuffix + "::-webkit-scrollbar-thumb, " + overlay + ":focus-within" + bodySuffix + "::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--dsw-alias-text-tertiary, #8a8a8a) 30%, transparent) !important; background-clip: padding-box !important; }",
				body + "::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--dsw-alias-text-tertiary, #8a8a8a) 48%, transparent) !important; background-clip: padding-box !important; }",
				// Keep the body inset exactly symmetric: whatever block comes first or last must not
				// add its own margin on top of the padding, or a text-only card and an
				// attachments+text card would not line up.
				body + " > :first-child { margin-top: 0 !important; }",
				body + " > :last-child { margin-bottom: 0 !important; }",
				// The action strip hangs on the LAST LINE of the card (JS centres it there) and only
				// appears on hover/focus, on an opaque pill so it never fights the text behind it.
				// It is absolutely positioned: as a flow row BELOW the text it read as offset down
				// for a single-line prompt, and for an attachment-only card it drifted a whole row
				// lower still, because a "last line" of pure attachments is a tall row, not a line.
				toolbar + " { position: absolute !important; z-index: 3 !important; right: " + PROMPT_OVERLAY_CONTENT_PAD + "px !important; box-sizing: content-box !important; max-width: calc(100% - 24px) !important; display: none !important; align-items: stretch !important; justify-content: flex-end !important; min-height: " + PROMPT_OVERLAY_ACTION_SIZE + "px !important; border-radius: 999px !important; background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-canvas, Canvas)) !important; box-shadow: 0 0 0 .5px color-mix(in srgb, var(--dsw-alias-border-l2, rgba(127,127,127,.22)) 92%, transparent), 0 3px 12px -6px rgb(0 0 0 / 32%) !important; overflow: hidden !important; padding: 0 !important; }",
				// Hidden by default and expanded on hover/focus. It must be REMOVED from layout while
				// hidden: an opacity-only hide still reserved its row inside the card, which showed up
				// as a permanent blank band under the text.
				// Hover, or keyboard focus. A pointer click focuses the button too, and bare
				// :focus / :focus-within kept the capsule painted after the pointer left — the
				// checks then sat on screen until something else blurred the control. Keyboard
				// focus still reveals the strip via :focus-visible.
				overlay + ":hover" + toolbarSuffix + ", " + overlay + ":focus-visible" + toolbarSuffix + ", " + overlay + ":has(:focus-visible)" + toolbarSuffix + " { display: flex !important; animation: " + PROMPT_OVERLAY_STRIP_IN + " .12s ease !important; }",
				// A rebuild while the pointer is already on the card replaces this node and would
				// restart the entrance, which reads as the capsule flashing. The settled flag is
				// set only for that replacement; the first reveal still fades in.
				overlay + ":hover" + toolbarSuffix + "[" + PROMPT_OVERLAY_STRIP_SETTLED_ATTR + "], " + overlay + ":focus-visible" + toolbarSuffix + "[" + PROMPT_OVERLAY_STRIP_SETTLED_ATTR + "], " + overlay + ":has(:focus-visible)" + toolbarSuffix + "[" + PROMPT_OVERLAY_STRIP_SETTLED_ATTR + "] { animation: none !important; }",
				// Softens the strip's appearance: revealing it also grows the card, and a hard pop
				// reads as a glitch where a short fade reads as the control sliding in.
				"@keyframes " + PROMPT_OVERLAY_STRIP_IN + " { from { opacity: 0; } to { opacity: 1; } }",
				time + " { margin-right: 3px !important; display: inline-flex !important; align-items: center !important; padding: 0 3px 0 6px !important; color: var(--dsw-alias-text-tertiary, inherit) !important; font-size: " + PROMPT_OVERLAY_TIME_REM + " !important; line-height: 1 !important; white-space: nowrap !important; font-variant-numeric: tabular-nums !important; }",
				// Buttons follow the official Chat control shape: a hairline circle with a dark label tooltip.
				toolbar + " [" + PROMPT_OVERLAY_ACTION_ATTR + "] { position: relative !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; width: " + PROMPT_OVERLAY_ACTION_SIZE + "px !important; height: " + PROMPT_OVERLAY_ACTION_SIZE + "px !important; padding: 0 !important; border: 0 !important; border-radius: 50% !important; background: transparent !important; color: var(--dsw-alias-text-secondary, inherit) !important; cursor: pointer !important; font-size: .84rem !important; line-height: 1 !important; transition: background .12s ease, color .12s ease, transform .12s ease !important; }",
				// ...and BARE while idle: a permanently drawn hairline circle put two nested
				// outlines inside the pill. The official control only paints a disc while it is
				// hovered or pressed, which is exactly the reference the user compared against.
				toolbar + " [" + PROMPT_OVERLAY_ACTION_ATTR + "]:hover { background: color-mix(in srgb, var(--dsw-alias-text-secondary, #6b6b70) 14%, transparent) !important; color: var(--dsw-alias-text-primary, inherit) !important; }",
				toolbar + " [" + PROMPT_OVERLAY_ACTION_ATTR + "]:active { background: color-mix(in srgb, var(--dsw-alias-text-secondary, #6b6b70) 22%, transparent) !important; transform: scale(.94) !important; }",
				// Keyboard reach must stay visible even with the disc gone. Blue, so focus can never
				// be mistaken for the green "copied" state.
				toolbar + " [" + PROMPT_OVERLAY_ACTION_ATTR + "]:focus-visible { background: color-mix(in srgb, var(--dsw-alias-text-secondary, #6b6b70) 14%, transparent) !important; color: var(--dsw-alias-text-primary, inherit) !important; outline: 2px solid color-mix(in srgb, var(--dsw-alias-text-link, #3b74e0) 72%, transparent) !important; outline-offset: 1px !important; }",
				loadOlder + " { position: relative !important; display: inline-flex !important; align-items: center !important; gap: 4px !important; height: 100% !important; min-height: 24px !important; padding: 0 10px !important; border: 0 !important; border-radius: 0 !important; background: transparent !important; color: var(--dsw-alias-text-secondary, #334155) !important; cursor: pointer !important; font-size: .72rem !important; font-weight: 500 !important; line-height: 1 !important; white-space: nowrap !important; transition: background .12s ease, color .12s ease !important; }",
				loadOlder + ":hover { background: color-mix(in srgb, var(--dsw-alias-text-secondary, #6b6b70) 10%, transparent) !important; color: var(--dsw-alias-text-primary, #0f172a) !important; }",
				loadOlder + ":active { background: color-mix(in srgb, var(--dsw-alias-text-secondary, #6b6b70) 18%, transparent) !important; }",
				loadOlder + " [" + PROMPT_OVERLAY_GLYPH_ATTR + "] { display: block !important; width: 11px !important; height: 11px !important; pointer-events: none !important; }",
				divider + " { display: block !important; width: .5px !important; min-width: .5px !important; background: color-mix(in srgb, var(--dsw-alias-border-l2, rgba(127,127,127,.22)) 80%, transparent) !important; margin: 0 !important; align-self: stretch !important; flex-shrink: 0 !important; }",
				// The load-older capsule is already pinned visible. Replaying the hover fade here
				// (including after a rebuild) blinks it from transparent while the pointer rests.
				overlay + "[" + PROMPT_OVERLAY_ENCOUNTER_OLDER_ATTR + "] " + toolbarSuffix + " { display: flex !important; animation: none !important; }",
				overlay + "[" + PROMPT_OVERLAY_ENCOUNTER_OLDER_ATTR + "] [" + PROMPT_OVERLAY_LOAD_OLDER_ATTR + "] { background: color-mix(in srgb, var(--dsw-alias-text-link, #2563eb) 12%, transparent) !important; color: var(--dsw-alias-text-link, #2563eb) !important; }",
				overlay + "[" + PROMPT_OVERLAY_ENCOUNTER_OLDER_ATTR + "] [" + PROMPT_OVERLAY_LOAD_OLDER_ATTR + "]:hover { background: color-mix(in srgb, var(--dsw-alias-text-link, #2563eb) 20%, transparent) !important; }",
				// Confirmed copy: the glyph turns green and NOTHING else changes (the quiet option the
				// user picked). The disc stays suppressed even while hovered, or the state would read
				// as a green check inside a grey circle instead of "only the ✓".
				toolbar + " [" + PROMPT_OVERLAY_ACTION_ATTR + "][" + PROMPT_OVERLAY_ACTION_DONE_ATTR + "] { color: var(--dsw-alias-text-success, #1f9d55) !important; }",
				toolbar + " [" + PROMPT_OVERLAY_ACTION_ATTR + "][" + PROMPT_OVERLAY_ACTION_DONE_ATTR + "]:hover, " + toolbar + " [" + PROMPT_OVERLAY_ACTION_ATTR + "][" + PROMPT_OVERLAY_ACTION_DONE_ATTR + "]:focus-visible { background: transparent !important; }",
				// The glyph is the official 16px Chat drawing, in currentColor so the button's own
				// colour rules still drive it.
				toolbar + " [" + PROMPT_OVERLAY_ACTION_ATTR + "] [" + PROMPT_OVERLAY_GLYPH_ATTR + "] { display: block !important; width: " + PROMPT_OVERLAY_ICON_PX + "px !important; height: " + PROMPT_OVERLAY_ICON_PX + "px !important; pointer-events: none !important; }",
				// One tooltip for the whole strip, shown beside it.
				// either over the card's text or over the composer clamp, because the strip sits
				// between them; the strip is right-aligned, so the lane to its left is empty and
				// outside the card. JS copies the hovered button's label into the hint attribute,
				// which also keeps the confirmation text in the active locale.
				toolbar + "[" + PROMPT_OVERLAY_HINT_ATTR + "]:not([" + PROMPT_OVERLAY_HINT_ATTR + "=''])::after { content: attr(" + PROMPT_OVERLAY_HINT_ATTR + ") !important; position: absolute !important; right: calc(100% + 8px) !important; top: 50% !important; transform: translateY(-50%) !important; padding: 3px 8px !important; border-radius: 6px !important; background: rgba(24, 24, 27, .94) !important; color: #fff !important; font-size: .72rem !important; line-height: 1.35 !important; white-space: nowrap !important; pointer-events: none !important; }",
				// One grid for all attachments; the overflow tile is included in its two-row cap.
				attachments + " { display: grid !important; flex: 0 0 auto !important; grid-template-columns: repeat(var(--dsh-desktop-attachment-columns, 1), minmax(0, 1fr)) !important; grid-auto-rows: var(--dsh-desktop-attachment-height, 48px) !important; gap: 6px !important; min-width: 0 !important; min-height: 0 !important; overflow: hidden !important; }",
				more + " { display: flex !important; align-items: center !important; justify-content: center !important; gap: 5px !important; box-sizing: border-box !important; min-width: 0 !important; width: 100% !important; height: var(--dsh-desktop-attachment-height, 48px) !important; overflow: hidden !important; padding: 0 4px !important; border: 1px solid color-mix(in srgb, var(--dsw-alias-accent, #4f8cff) 18%, transparent) !important; border-radius: 9px !important; background: linear-gradient(145deg, color-mix(in srgb, var(--dsw-alias-accent, #4f8cff) 9%, Canvas), color-mix(in srgb, var(--dsw-alias-accent, #4f8cff) 3%, Canvas)) !important; color: var(--dsw-alias-text-secondary, inherit) !important; font-size: .75rem !important; font-weight: 500 !important; font-variant-numeric: tabular-nums !important; white-space: nowrap !important; cursor: default !important; }",
				media + " img, " + media + " video, " + media + " canvas { display: block !important; flex: 0 0 auto !important; width: 100% !important; min-width: 0 !important; height: var(--dsh-desktop-attachment-height, 48px) !important; max-width: 100% !important; max-height: 48px !important; object-fit: cover !important; border-radius: 9px !important; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, Canvas) 88%, transparent) !important; }",
				// Thumbnails open the official viewer, so they read as clickable.
				media + " [role='button'] { cursor: pointer !important; transition: filter .12s ease, transform .12s ease !important; }",
				media + " [role='button']:hover { filter: brightness(1.06) !important; }",
				media + " [role='button']:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-accent, #4f8cff) 70%, transparent) !important; outline-offset: 2px !important; }",
				files + " > span[" + PROMPT_OVERLAY_ITEM_ATTR + "] { display: inline-flex !important; align-items: center !important; gap: 6px !important; box-sizing: border-box !important; min-width: 0 !important; max-width: 100% !important; height: var(--dsh-desktop-attachment-height, 30px) !important; overflow: hidden !important; white-space: nowrap !important; padding: 5px 8px !important; border: .5px solid color-mix(in srgb, var(--dsw-alias-border-l2, rgba(127,127,127,.22)) 80%, transparent) !important; border-radius: 9px !important; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, Canvas) 72%, transparent) !important; color: var(--dsw-alias-text-secondary, inherit) !important; font-size: .78rem !important; line-height: 1.25 !important; }",
				files + " > span[" + PROMPT_OVERLAY_ITEM_ATTR + "]::before { content: \"▧\"; flex: 0 0 auto; opacity: .72; font-size: .9rem; }",
				files + " bdi { display: block !important; flex: 1 1 auto !important; min-width: 0 !important; overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important; unicode-bidi: isolate !important; }",
				files + " > span[" + PROMPT_OVERLAY_ITEM_ATTR + "] > span { flex: 0 0 auto !important; }",
				more + " svg { display: block !important; width: 20px !important; height: 20px !important; flex: 0 1 20px !important; min-width: 12px !important; opacity: .8 !important; }",
				more + " > span { min-width: 0 !important; overflow: hidden !important; text-overflow: ellipsis !important; }",
				text + " { display: block !important; min-width: 0 !important; font-size: .86rem !important; white-space: pre-wrap !important; overflow-wrap: anywhere !important; word-break: break-word !important; line-height: 1.45 !important; color: var(--dsw-alias-text-primary, inherit) !important; }",
				overlay + ":focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-accent, #4f8cff) 70%, transparent) !important; outline-offset: 2px !important; }",
			].join("\n");
		}
		function setHoverMessageActionsAttr(enabled) {
			const root = typeof document === "undefined" ? null : document.documentElement;
			if (!root || typeof root.setAttribute !== "function") return;
			if (enabled) root.setAttribute(HOVER_MESSAGE_ACTIONS_ATTR, "");
			else if (typeof root.removeAttribute === "function") root.removeAttribute(HOVER_MESSAGE_ACTIONS_ATTR);
		}
		function overflowYScrolls(el) {
			if (!el || typeof getComputedStyle !== "function") return false;
			try {
				const y = String(getComputedStyle(el).overflowY || "");
				return y === "auto" || y === "scroll" || y === "overlay";
			} catch {
				return false;
			}
		}
		function isPromptOverlayNode(node) {
			if (!node) return false;
			if (typeof node.closest === "function") return Boolean(node.closest("[" + PROMPT_OVERLAY_ATTR + "]"));
			let cur = node;
			while (cur) {
				if (typeof cur.hasAttribute === "function" && cur.hasAttribute(PROMPT_OVERLAY_ATTR)) return true;
				cur = cur.parentElement;
			}
			return false;
		}
		function promptHasRenderableArea(node) {
			if (!node || typeof node.getBoundingClientRect !== "function") return false;
			try {
				const computed = typeof getComputedStyle === "function" ? getComputedStyle(node) : null;
				if (computed && (computed.display === "none" || computed.visibility === "hidden")) return false;
			} catch {}
			const rect = node.getBoundingClientRect();
			const width = Number(rect.width) || Math.max(0, Number(rect.right) - Number(rect.left));
			const height = Number(rect.height) || Math.max(0, Number(rect.bottom) - Number(rect.top));
			return width > 0 && height > 0;
		}
		function promptNodes() {
			if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return [];
			const nodes = document.querySelectorAll("[data-chat-flow-kind=user], [data-chat-flow-kind=steering]");
			const out = [];
			for (const node of nodes) {
				if (!node || isPromptOverlayNode(node)) continue;
				if (typeof node.hasAttribute === "function" && (node.hasAttribute("hidden") || node.getAttribute("aria-hidden") === "true")) continue;
				if (!promptHasRenderableArea(node)) continue;
				out.push(node);
			}
			return out;
		}
		function conversationScrollRoot() {
			if (typeof document === "undefined") return null;
			const probe = promptNodes()[0] || (typeof document.querySelector === "function"
				? document.querySelector("[data-chat-flow-key], [data-chat-flow-kind]")
				: null);
			// Prefer DSH's stable scrollport attribute (dsh-client-ui-conversation) when the
			// probe lives under it — more reliable than an overflow-y walk that can stop on a
			// nested scroller inside a message.
			if (probe && typeof probe.closest === "function") {
				const marked = probe.closest("[data-conversation-scroll]");
				if (marked && overflowYScrolls(marked)) return marked;
			}
			let el = probe && probe.parentElement;
			while (el && el !== document.documentElement) {
				if (overflowYScrolls(el)) return el;
				el = el.parentElement;
			}
			const page = typeof document.querySelector === "function"
				? document.querySelector("[data-conversation-scroll]")
				: null;
			if (page && overflowYScrolls(page)) return page;
			return document.scrollingElement || document.documentElement;
		}
		// [data-conversation-content]: AppFrame center body; hosts WidthHandles and the scrollport.
		function conversationPaneRoot(scrollRoot) {
			if (!scrollRoot) return null;
			if (typeof scrollRoot.closest === "function") {
				const content = scrollRoot.closest("[data-conversation-content]");
				if (content) return content;
			}
			const parent = scrollRoot.parentElement;
			if (parent && typeof parent.hasAttribute === "function" && parent.hasAttribute("data-conversation-content")) {
				return parent;
			}
			if (typeof document !== "undefined" && typeof document.querySelector === "function") {
				const page = document.querySelector("[data-conversation-content]");
				if (page) return page;
			}
			return scrollRoot;
		}
		function elementBox(node) {
			if (!node || typeof node.getBoundingClientRect !== "function") return null;
			try {
				const computed = typeof getComputedStyle === "function" ? getComputedStyle(node) : null;
				if (computed && (computed.display === "none" || computed.visibility === "hidden")) return null;
			} catch {}
			const rect = node.getBoundingClientRect();
			const left = Number(rect.left) || 0;
			const right = Number(rect.right) || left;
			const width = Number(rect.width) || Math.max(0, right - left);
			const height = Number(rect.height) || Math.max(0, (Number(rect.bottom) || 0) - (Number(rect.top) || 0));
			if (!(width > 0) || !(height > 0)) return null;
			return { left, right, width, height, element: node };
		}
		function cssVarRaw(node, name) {
			if (!node || typeof getComputedStyle !== "function") return "";
			try {
				const style = getComputedStyle(node);
				if (!style) return "";
				if (typeof style.getPropertyValue === "function") {
					return String(style.getPropertyValue(name) || "").trim();
				}
				return String(style[name] || "").trim();
			} catch {
				return "";
			}
		}
		function parseCssLengthPx(raw, fontSizePx) {
			const s = String(raw || "").trim();
			if (!s) return null;
			const m = /^(-?[\d.]+)\s*(px|rem|em)?$/i.exec(s);
			if (!m) return null;
			const n = Number(m[1]);
			if (!Number.isFinite(n) || !(n > 0)) return null;
			const unit = (m[2] || "px").toLowerCase();
			if (unit === "px") return n;
			const fs = Number(fontSizePx);
			const base = Number.isFinite(fs) && fs > 0 ? fs : 16;
			return n * base;
		}
		// Matches dsh-client-ui-conversation resolveContentWidth(column, null).
		function defaultContentWidthFromColumn(columnWidthPx) {
			const col = Number(columnWidthPx);
			if (!Number.isFinite(col) || !(col > 0)) return null;
			return Math.max(680, Math.min(col * 0.64, 920));
		}
		function hostFontSizePx(node) {
			if (!node || typeof getComputedStyle !== "function") return 16;
			try {
				const fs = Number.parseFloat(getComputedStyle(node).fontSize);
				return Number.isFinite(fs) && fs > 0 ? fs : 16;
			} catch {
				return 16;
			}
		}
		// Read --dsh-chat-content-width (and helpers) from conversation content / column / scroll.
		// Returns { width, declared }. declared means the var was present even if unparsable —
		// callers must not treat pane−inset as success in that case.
		function readChatContentWidth(hosts, paneWidth) {
			const list = (Array.isArray(hosts) ? hosts : [hosts]).filter(Boolean);
			let declared = false;
			for (const host of list) {
				const fontSize = hostFontSizePx(host);
				const contentRaw = cssVarRaw(host, CHAT_CONTENT_WIDTH_VAR);
				if (contentRaw) declared = true;
				const direct = parseCssLengthPx(contentRaw, fontSize);
				if (direct != null) return { width: direct, declared: true };
				const userPx = parseCssLengthPx(cssVarRaw(host, CHAT_USER_WIDTH_VAR), fontSize);
				if (userPx != null) return { width: userPx, declared: true };
				const colPx = parseCssLengthPx(cssVarRaw(host, CONVERSATION_COLUMN_WIDTH_VAR), fontSize);
				if (colPx != null) {
					const fromCol = defaultContentWidthFromColumn(colPx);
					if (fromCol != null) return { width: fromCol, declared: true };
				}
				// Embedded body: min(calc(100% - 32px), 920px) — resolve against the pane.
				if (contentRaw && /100\s*%/.test(contentRaw) && paneWidth > 0) {
					const insetMatch = contentRaw.match(/100\s*%\s*-\s*([\d.]+)\s*px/i);
					const side = insetMatch ? Number(insetMatch[1]) : 32;
					const capMatch = contentRaw.match(/min\s*\([^,]+,\s*([\d.]+)\s*px/i)
						|| contentRaw.match(/,\s*([\d.]+)\s*px/i);
					const cap = capMatch ? Number(capMatch[1]) : 920;
					if (Number.isFinite(side) && Number.isFinite(cap) && side >= 0 && cap > 0) {
						return { width: Math.min(Math.max(1, paneWidth - side), cap), declared: true };
					}
				}
			}
			return { width: null, declared };
		}
		// Center content-width in the pane (official column uses margin:0 auto), then expand.
		function boundsFromContentWidth(paneBox, contentWidth, expand, element) {
			if (!paneBox || !(contentWidth > 0)) return null;
			const paneW = paneBox.width;
			let useExpand = Math.max(0, Number(expand) || 0);
			if (paneW > 0
				&& contentWidth + useExpand * 2 > paneW * PROMPT_OVERLAY_NEAR_FULL_RATIO
				&& contentWidth <= paneW * PROMPT_OVERLAY_NEAR_FULL_RATIO) {
				useExpand = Math.max(0, Math.floor((paneW * PROMPT_OVERLAY_NEAR_FULL_RATIO - contentWidth) / 2));
			}
			const width = contentWidth + useExpand * 2;
			const left = paneBox.left + (paneW - width) / 2;
			return { left, width: Math.max(1, width), element: element || paneBox.element || null };
		}
		// Transcript WidthHandles: CSS places them at ±(content-width/2 + 24px) from center.
		// Inner span ≈ content-width + 48; prefer that, then outer edges.
		function conversationWidthHandleBounds(pane) {
			if (!pane || typeof pane.querySelector !== "function") return null;
			const leftHandle = elementBox(pane.querySelector("[data-width-handle=left], [data-width-handle='left']"));
			const rightHandle = elementBox(pane.querySelector("[data-width-handle=right], [data-width-handle='right']"));
			if (!leftHandle || !rightHandle) return null;
			const handles = [leftHandle.element, rightHandle.element].filter(Boolean);
			if (leftHandle.right < rightHandle.left) {
				return {
					left: leftHandle.right,
					width: Math.max(1, rightHandle.left - leftHandle.right),
					element: rightHandle.element || leftHandle.element,
					handles,
					kind: "inner",
				};
			}
			if (leftHandle.left < rightHandle.right) {
				return {
					left: leftHandle.left,
					width: Math.max(1, rightHandle.right - leftHandle.left),
					element: rightHandle.element || leftHandle.element,
					handles,
					kind: "outer",
				};
			}
			return null;
		}
		// Chat message column: width:100%; max-width: var(--dsh-chat-content-width); margin:0 auto.
		// Class name is hashed, so discover it by walking up from a flow node under the scrollport.
		function conversationColumnBounds(scrollRoot, pane) {
			const paneBox = elementBox(pane) || elementBox(scrollRoot);
			const paneWidth = paneBox ? paneBox.width : 0;
			const probe = promptNodes()[0] || (scrollRoot && typeof scrollRoot.querySelector === "function"
				? scrollRoot.querySelector("[data-chat-flow-kind], [data-chat-flow-key]")
				: null);
			if (!probe) return null;
			let best = null;
			let bestFromMax = null;
			let el = probe.parentElement;
			while (el && el !== scrollRoot && el !== pane && el !== document.documentElement && el !== document.body) {
				const box = elementBox(el);
				if (box && box.width >= 40 && (paneWidth <= 0 || box.width <= paneWidth + PROMPT_OVERLAY_EPSILON)) {
					// Prefer the widest ancestor that is still within the pane — that is the centered column.
					if (!best || box.width >= best.width) best = box;
				}
				// Used width may be nearly full pane while max-width still carries content-width.
				try {
					const maxRaw = typeof getComputedStyle === "function" ? getComputedStyle(el).maxWidth : "";
					const maxPx = parseCssLengthPx(maxRaw, hostFontSizePx(el));
					if (maxPx != null && maxPx >= 40 && (paneWidth <= 0 || maxPx <= paneWidth + PROMPT_OVERLAY_EPSILON)) {
						if (!bestFromMax || maxPx >= bestFromMax.width) {
							bestFromMax = { left: paneBox ? paneBox.left + (paneWidth - maxPx) / 2 : box?.left || 0, width: maxPx, element: el };
						}
					}
				} catch {}
				el = el.parentElement;
			}
			if (bestFromMax) return bestFromMax;
			if (!best) return null;
			// Reject a "column" that is effectively the full pane — that is not content-width.
			if (paneWidth > 0 && best.width > paneWidth * PROMPT_OVERLAY_NEAR_FULL_RATIO) return null;
			return { left: best.left, width: best.width, element: best.element };
		}
		function clampOverlayHoriz(left, width, paneBox, inset) {
			const pad = Math.max(0, Number(inset) || 0);
			if (!paneBox) return { left, width: Math.max(1, width) };
			const minLeft = paneBox.left + pad;
			const maxRight = paneBox.right - pad;
			let nextLeft = Math.max(left, minLeft);
			let nextRight = Math.min(left + width, maxRight);
			if (nextRight <= nextLeft) {
				nextLeft = minLeft;
				nextRight = Math.max(minLeft + 1, maxRight);
			}
			return { left: nextLeft, width: Math.max(1, nextRight - nextLeft) };
		}
		function promptScrolledPast(node, top) {
			if (!node || typeof node.getBoundingClientRect !== "function") return false;
			const rect = node.getBoundingClientRect();
			return Number(rect.bottom) <= Number(top) + PROMPT_OVERLAY_EPSILON;
		}
		function pickStickyPrompt(root) {
			if (!root || typeof root.getBoundingClientRect !== "function") return null;
			const rootRect = root.getBoundingClientRect();
			const top = Number(rootRect.top) || 0;
			const bottom = Number(rootRect.bottom) > top
				? Number(rootRect.bottom)
				: top + (Number(root.clientHeight) || (typeof window !== "undefined" && Number(window.innerHeight) > top ? Number(window.innerHeight) - top : 0));
			const prompts = promptNodes();
			let candidate = null;
			let passedVisibleBoundary = false;
			const visible = [];
			for (const node of prompts) {
				if (!node || typeof node.getBoundingClientRect !== "function") continue;
				const rect = node.getBoundingClientRect();
				if (!passedVisibleBoundary && promptScrolledPast(node, top)) {
					candidate = node;
					continue;
				}
				passedVisibleBoundary = true;
				if (Number(rect.bottom) > top + PROMPT_OVERLAY_EPSILON && Number(rect.top) < bottom - PROMPT_OVERLAY_EPSILON) visible.push({ node, rect });
			}
			// Two prompt bubbles in the viewport are already enough context; never add a third visual layer.
			if (visible.length > 1) return null;
			// The protection band covers the actual top edge, not a source-node marker.
			if (visible.some(({ rect }) => Number(rect.top) < top + PROMPT_OVERLAY_TOP_PROTECTION_PX && Number(rect.bottom) > top + PROMPT_OVERLAY_EPSILON)) return null;
			// If the candidate itself is visible in the viewport, it must never duplicate as a sticky overlay.
			if (candidate && visible.some(({ node }) => node === candidate)) return null;
			return candidate;
		}
		// 悬浮卡片绝不能遮挡底部 Chat 输入框：向上查找输入框外层包裹盒的上沿，
		// 同时排除对话流内部的行内消息编辑框以及占满对话区的外层布局容器。
		function composerLayout(scrollRoot) {
			if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") {
				return { top: null, hosts: [] };
			}
			const root = scrollRoot || conversationScrollRoot();
			const pane = conversationPaneRoot(root);
			const rootRect = root && typeof root.getBoundingClientRect === "function" ? root.getBoundingClientRect() : null;
			const rootTop = rootRect ? Number(rootRect.top) || 0 : 0;
			const vh = typeof window !== "undefined" && Number(window.innerHeight) > 0 ? Number(window.innerHeight) : 0;
			let edge = Infinity;
			const hosts = [];
			for (const area of document.querySelectorAll("textarea, [contenteditable='true']")) {
				if (!area || isPromptOverlayNode(area)) continue;
				// 排除对话滚动容器内部的行内编辑框（如编辑历史消息时的 textarea）
				if (root && (area === root || (typeof root.contains === "function" && root.contains(area)))) continue;
				if (!promptHasRenderableArea(area)) continue;
				let candidate = Infinity;
				let hostNode = null;
				let node = area;
				for (let depth = 0; node && depth < 6; depth += 1, node = node.parentElement) {
					if (node === document.body || node === document.documentElement || node === root || node === pane) break;
					// 若祖先节点已包含对话滚动区，说明已到达外层列/面板容器，停止继续向上合并
					if (root && typeof node.contains === "function" && node.contains(root)) break;
					if (typeof node.getBoundingClientRect !== "function") continue;
					const rect = node.getBoundingClientRect();
					if (!rect) continue;
					const boxTop = Number(rect.top);
					const boxHeight = Number(rect.height) || Number(rect.bottom) - Number(rect.top);
					if (!Number.isFinite(boxTop) || !Number.isFinite(boxHeight) || !(boxHeight > 0)) continue;
					if (rootTop > 0 && boxTop <= rootTop + PROMPT_OVERLAY_EPSILON) break;
					if (vh > 0 && boxHeight >= vh * 0.75) break;
					if (boxTop <= candidate) {
						candidate = boxTop;
						hostNode = node;
					}
				}
				if (Number.isFinite(candidate)) {
					edge = Math.min(edge, candidate);
					if (hostNode) hosts.push(hostNode);
				}
			}
			return { top: Number.isFinite(edge) ? edge : null, hosts };
		}
		function composerTopEdge(scrollRoot) {
			return composerLayout(scrollRoot).top;
		}
		// DSH owns the older-history control. Find it structurally instead of matching one locale's
		// label, so the overlay can reserve its lane without replacing or duplicating the native UI.
		function officialLoadOlderButton(root) {
			if (!root || typeof document === "undefined") return null;
			const buttons = typeof root.querySelectorAll === "function"
				? root.querySelectorAll("button")
				: (typeof document.querySelectorAll === "function" ? document.querySelectorAll("button") : []);
			const localizedOlder = normalizePreviewText(t("bridge.overlay_load_older"));
			for (const button of buttons) {
				if (!button || isPromptOverlayNode(button)) continue;
				let parent = button.parentElement;
				for (let depth = 0; parent && parent !== root && depth < 5; depth += 1, parent = parent.parentElement) {
					if (hasPreviewClass(parent, "older") || parent.hasAttribute?.("data-chat-load-older")) return button;
				}
				const label = normalizePreviewText(button.textContent || button.innerText || "");
				if (localizedOlder && label === localizedOlder) return button;
				if (/load\s+older|加载更早|ältere\s+laden|charger\s+les\s+plus\s+anciens|cargar\s+anteriores|さらに読み込む|過去のメッセージを読み込む|이전\s*내용\s*불러오기|더\s*불러오기|carregar\s+anteriores/i.test(label)) return button;
			}
			return null;
		}
		function isOfficialLoadOlderEncountered(root, rootRect, left, width, top, floor) {
			const button = officialLoadOlderButton(root);
			if (!button || typeof button.getBoundingClientRect !== "function") return false;
			const rect = button.getBoundingClientRect() || {};
			const buttonTop = Number(rect.top);
			const buttonBottom = Number(rect.bottom);
			const buttonLeft = Number(rect.left);
			const buttonRight = Number(rect.right);
			if (!(buttonBottom > buttonTop) || !Number.isFinite(buttonBottom) || !Number.isFinite(buttonTop)) return false;
			const overlayTop = Number.isFinite(Number(top)) ? Number(top) : (Number(rootRect?.top) || 0);
			// 仅当原生“加载更早”按钮进入顶部悬浮窗可覆盖范围（含附件与顶部保护带）时才视为遭遇，
			// 避免按钮在视口中下部、未与顶部悬浮窗重叠时提前触发常驻高亮。
			const maxCardSpan = promptOverlayMaxLines() * PROMPT_OVERLAY_LINE_FALLBACK
				+ PROMPT_OVERLAY_CHROME_PX
				+ PROMPT_OVERLAY_THUMB_H * PROMPT_OVERLAY_MEDIA_ROWS
				+ PROMPT_OVERLAY_TOP_PROTECTION_PX;
			const encounterCeiling = Math.min(floor, overlayTop + maxCardSpan);
			if (buttonBottom <= overlayTop || buttonTop >= encounterCeiling) return false;
			return buttonRight > left && buttonLeft < left + width;
		}
		function computeOverlayMetrics(root, node) {
			if (!root || typeof root.getBoundingClientRect !== "function") return null;
			const rootRect = root.getBoundingClientRect();
			let top = Math.max(0, Number(rootRect.top) || 0);
			// TOP stays on the scroll root. WIDTH prefers --dsh-chat-content-width (centered like
			// the official column), then width-handle span, then column walk; pane−inset last.
			const pane = conversationPaneRoot(root) || root;
			const paneBox = elementBox(pane) || {
				left: Number(rootRect.left) || 0,
				right: Number(rootRect.right) || 0,
				width: Number(root.clientWidth) || Math.max(0, (Number(rootRect.right) || 0) - (Number(rootRect.left) || 0)),
				element: pane,
			};
			const inset = PROMPT_OVERLAY_PANE_INSET_PX;
			const expand = PROMPT_OVERLAY_EXPAND_PX;
			const columnBounds = conversationColumnBounds(root, pane);
			const widthHosts = [
				pane,
				root,
				columnBounds?.element,
				typeof document !== "undefined" ? document.documentElement : null,
			].filter(Boolean);
			const contentWidthInfo = readChatContentWidth(widthHosts, paneBox.width);
			const handleBounds = contentWidthInfo.width != null ? null : conversationWidthHandleBounds(pane);
			let left;
			let width;
			let widthTarget;
			const observeExtras = [];
			if (contentWidthInfo.width != null) {
				const fromVar = boundsFromContentWidth(paneBox, contentWidthInfo.width, expand, pane);
				left = fromVar.left;
				width = fromVar.width;
				widthTarget = columnBounds?.element || pane;
			} else if (handleBounds) {
				// Inner span ≈ content + 48; derive content-width and center+expand like the var path.
				const derived = handleBounds.kind === "inner"
					? Math.max(1, handleBounds.width - 48)
					: handleBounds.width;
				const fromHandle = boundsFromContentWidth(paneBox, derived, handleBounds.kind === "inner" ? expand : 0, handleBounds.element);
				if (fromHandle) {
					left = fromHandle.left;
					width = fromHandle.width;
				} else {
					left = handleBounds.left;
					width = handleBounds.width;
				}
				widthTarget = columnBounds?.element || handleBounds.element;
				if (handleBounds.handles) observeExtras.push(...handleBounds.handles);
			} else if (columnBounds) {
				left = columnBounds.left - expand;
				width = columnBounds.width + expand * 2;
				widthTarget = columnBounds.element;
			} else {
				// Last resort only — clear inset so a missing var does not look edge-flush.
				left = paneBox.left + inset;
				width = Math.max(1, paneBox.width - inset * 2);
				widthTarget = pane;
			}
			// Observe column + pane: width-handle drags rewrite --dsh-chat-user-width / column
			// used width; ResizeObserver + style MutationObserver keep the shelf tracking.
			if (columnBounds?.element) observeExtras.push(columnBounds.element);
			observeExtras.push(pane);
			const clamped = clampOverlayHoriz(left, width, paneBox, inset);
			left = clamped.left;
			width = clamped.width;
			const maxWidth = Math.max(1, paneBox.width - inset * 2);
			const viewportHeight = typeof window !== "undefined" && Number(window.innerHeight) > 0 ? Number(window.innerHeight) : Math.max(1, Number(rootRect.bottom) || 1);
			const composerInfo = composerLayout(root);
			const composer = composerInfo.top;
			for (const hostNode of composerInfo.hosts) observeExtras.push(hostNode);
			const floor = composer !== null && composer > top ? composer : viewportHeight;
			const encounterOlder = isOfficialLoadOlderEncountered(root, rootRect, left, width, top, floor);
			const availHeight = Math.max(1, floor - top - 8);
			return {
				top, left, width, maxWidth, availHeight, encounterOlder,
				widthTarget,
				widthObserve: observeExtras,
			};
		}
		function applyOverlayStyle(host, metrics, extras) {
			if (!host || !host.style || !metrics) return;
			const set = (prop, value) => {
				if (typeof host.style.setProperty === "function") host.style.setProperty(prop, value, "important");
				else host.style[prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value;
			};
			set("top", metrics.top + "px");
			set("left", metrics.left + "px");
			set("width", metrics.width + "px");
			set("max-width", metrics.maxWidth + "px");
			// No inline max-height: an inline declaration with !important OUTRANKS the stylesheet's
			// !important clamp, so setting it here silently disabled the line budget and left the
			// card capped only by the composer gap (the reported "I set 2 lines but it shows many").
			// The stylesheet owns the height, capping at min(avail, line budget + attachments).
			// The card height is the configured prompt-line budget plus whatever the attachments
			// occupy. The CSS calc keeps rem math in the browser; the avail var is the hard cap.
			set("--dsh-desktop-prompt-overlay-lines", String(promptOverlayMaxLines()));
			set("--dsh-desktop-prompt-overlay-extra", Math.max(0, Number(extras) || 0) + "px");
			set("--dsh-desktop-prompt-overlay-avail", Math.max(1, metrics.availHeight) + "px");
		}

        const PREVIEW_ACTION_ROLES = new Set(["button", "menuitem", "checkbox", "radio", "switch", "tab"]);
        // Extensions decide whether a clickable element that wraps an image is a thumbnail
        // (the image IS the content) or a file card (the image is just a type icon).
        // Upstream action labels, in the languages DSH ships. Used only to decide whether a
        // media-wrapping control is a message action or an attachment.
        // 覆盖全部 8 种支持语言的原生操作按钮文案，用于区分消息操作按钮与图片/文件附件
        const PREVIEW_ACTION_LABEL = /复制|复制全文|编辑|重试|重新生成|分支|删除|撤销|copy|edit|retry|regenerate|branch|delete|undo|duplicate|kopieren|bearbeiten|wiederholen|neu\s+generieren|zweig|abzweigen|löschen|rückgängig|copier|modifier|réessayer|régénérer|branche|bifurquer|supprimer|annuler|copiar|editar|reintentar|regenerar|rama|bifurcar|eliminar|deshacer|コピー|編集|再試行|再生成|ブランチ|分岐|削除|元に戻す|복사|편집|재시도|다시\s*생성|브랜치|분기|삭제|실행\s*취소|tentar\s+novamente|ramificar|excluir|desfazer/i;
        const PREVIEW_IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|svg|heic|tiff?)(?![a-z0-9])/i;
        const PREVIEW_FILE_EXT = /\.(pdf|docx?|xlsx?|pptx?|csv|tsv|zip|tar|gz|rar|7z|txt|md|json|ya?ml|go|ts|tsx|js|jsx|py|rs|rb|java|c|cpp|h|sh|sql|log|mp4|mov|webm|m4v|mp3|wav|m4a|flac)(?![a-z0-9])/i;
        function previewAttr(node, name) {
            return node && typeof node.getAttribute === "function" ? String(node.getAttribute(name) || "").trim() : "";
        }
        function previewTag(node) {
            return String(node && node.tagName || "").toUpperCase();
        }
        function normalizePreviewText(value) {
            return String(value || "").replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
        }
        function isTimestampText(value) {
            const text = normalizePreviewText(value).replace(/\s+/g, " ");
            if (!text || text.length > 64) return false;
            return /^\d{1,2}:\d{2}(?::\d{2})?$/.test(text)
                || /^\d{1,2}[月/-]\d{1,2}(?:日)?(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/.test(text)
                || /^\d{4}[年/-]\d{1,2}[月/-]\d{1,2}(?:日)?(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/.test(text)
                || /^[A-Za-z]{3,9}\s+\d{1,2}(?:,\s*|\s+)\d{4}(?:\s+\d{1,2}:\d{2})?$/.test(text);
        }
        function isPreviewMedia(node) {
            return ["IMG", "VIDEO", "CANVAS"].includes(previewTag(node));
        }
        function hasPreviewMediaDescendant(node) {
            for (const child of node?.childNodes || []) {
                if (isPreviewMedia(child) || hasPreviewMediaDescendant(child)) return true;
            }
            return false;
        }
        function isPreviewImageName(name) {
            return PREVIEW_IMAGE_EXT.test(String(name || ""));
        }
        function isPreviewFileName(name) {
            return PREVIEW_FILE_EXT.test(String(name || ""));
        }
        // A clickable element that WRAPS an image is normally a thumbnail: DSH renders image
        // attachments as a button/role=button carrying a native filename tooltip (e.g.
        // "image.png，点击查看原图") around the <img>. Treating it as an operation hid the
        // thumbnail AND proxied the attachment into the action strip. Only claim it as an
        // attachment with real evidence, so an icon-bearing action button stays an action.
        function looksLikeAttachmentGroup(node) {
            if (!node || !hasPreviewMediaDescendant(node)) return false;
            // An explicit action marker always wins: this is a control, not an attachment.
            if (previewAttr(node, "data-action") || previewAttr(node, "data-operation")) return false;
            for (const name of ["data-attachment", "data-file", "data-upload", "data-filename", "data-file-name", "data-mime", "data-content-type"]) {
                if (typeof node.hasAttribute === "function" && node.hasAttribute(name)) return true;
            }
            const label = normalizePreviewText(previewAttr(node, "data-filename") || previewAttr(node, "data-file-name") || previewAttr(node, "aria-label") || previewAttr(node, "title") || "");
            if (isPreviewImageName(label) || isPreviewFileName(label)) return true;
            const hints = [previewAttr(node, "class"), previewAttr(node, "data-testid")].join(" ").toLowerCase();
            if (/attachment|upload|thumbnail/.test(hints)) return true;
            // Default to content: a media wrapper with no label, or with a label that does not
            // read like a message action, is an attachment. Upstream may put the filename on an
            // inner element, and missing a thumbnail is far worse than hiding an icon button.
            return !PREVIEW_ACTION_LABEL.test(label);
        }
        function hasPreviewClass(node, suffix) {
            return previewAttr(node, "class").split(/\s+/).some((token) => token === suffix || token.endsWith("_" + suffix));
        }
        function isNativePreviewFile(node) {
            if (!hasPreviewClass(node, "fileCard")) return false;
            for (let parent = node.parentElement; parent; parent = parent.parentElement) {
                if (parent.hasAttribute?.("data-message-attachments") || hasPreviewClass(parent, "attachmentRow")) return true;
                if (parent.hasAttribute?.("data-chat-flow-kind")) break;
            }
            return false;
        }
        function isPreviewAttachment(node) {
            if (!node || !node.tagName || isPreviewMedia(node)) return false;
            if (node.hasAttribute?.("data-action") || node.hasAttribute?.("data-operation")) return false;
            // The row is a container, never a file. Ordinary prose (including paths and titles)
            // supplies no attachment evidence; only actual cards or explicit metadata do.
            if (node.hasAttribute?.("data-message-attachments") || hasPreviewClass(node, "attachmentRow")) return false;
            if (isNativePreviewFile(node)) return true;
            const named = previewAttr(node, "data-filename") || previewAttr(node, "data-file-name");
            if (hasPreviewMediaDescendant(node)) {
                // Explicit file names can describe a type icon; otherwise descend to images.
                return Boolean(named && isPreviewFileName(named) && !isPreviewImageName(named));
            }
            return ["data-attachment", "data-file", "data-upload", "data-filename", "data-file-name", "data-mime", "data-content-type"]
                .some((name) => node.hasAttribute?.(name));
        }
        function safePreviewFileLabel(value) {
            // Make invisible direction/control characters visible instead of letting a filename
            // spoof an extension or reorder adjacent labels. Never interpret path/URL syntax.
            return String(value || "").replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,
                (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"));
        }
        function previewAttachmentLabel(node) {
            return normalizePreviewText(previewAttr(node, "data-filename") || previewAttr(node, "data-file-name") || previewAttr(node, "title") || previewAttr(node, "aria-label") || node?.textContent || t("bridge.overlay_attachment"));
        }
        function isPreviewOperation(node) {
            if (!node || !node.tagName) return false;
            const tag = previewTag(node);
            const role = previewAttr(node, "role").toLowerCase();
            if (tag === "TIME" || isTimestampText(node.textContent)) return true;
            if (tag === "BUTTON" || tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || PREVIEW_ACTION_ROLES.has(role)) return true;
            if (node.hasAttribute?.("data-action") || node.hasAttribute?.("data-operation")) return true;
            if ((tag === "A" || tag === "SPAN") && (previewAttr(node, "aria-label") || previewAttr(node, "title"))) return true;
            return false;
        }
        function promptIdentity(source) {
            return String(previewAttr(source, "data-chat-flow-key") || previewAttr(source, "data-message-key") || previewAttr(source, "id") || "").trim();
        }
        function promptTurn(source) {
            let node = source;
            while (node) {
                const raw = previewAttr(node, "data-chat-turn");
                const turn = Number(raw);
                if (raw !== "" && Number.isSafeInteger(turn) && turn >= 0) return turn;
                node = node.parentElement;
            }
            return null;
        }
        function normalizedPromptIdentity(value) {
            return normalizePreviewText(value).replace(/\s+/g, " ").trim();
        }
        function promptMatchesHistoryEntry(source, entry) {
            if (!source || !entry) return false;
            const turn = Number(entry.turn);
            const sourceTurn = promptTurn(source);
            // A real turn marker is authoritative. Only nodes without one need the text fallback;
            // otherwise two different turns with identical wording could be mistaken for one.
            if (sourceTurn !== null) return Number.isSafeInteger(turn) && sourceTurn === turn;
            const expected = normalizedPromptIdentity(entry.prompt);
            if (!expected) return false;
            const actual = normalizedPromptIdentity(collectPromptPreviewParts(source)
                .filter((part) => part.kind === "text")
                .map((part) => part.value)
                .join(" "));
            if (!actual) return false;
            // 完整文本精确相等时无需 8 字符门槛（否则“继续”“看下报错”等短提示词会漏配并重复悬浮）
            if (actual === expected) return true;
            if (expected.length < 8) return false;
            const prefix = expected.slice(0, Math.min(64, expected.length)).replace(/[.…]+$/, "").trim();
            return prefix.length >= 8 && actual.includes(prefix);
        }
        function outlineEntries(value) {
            if (!Array.isArray(value)) return [];
            return value.filter((entry) => {
                if (!entry || typeof entry !== "object") return false;
                const turn = Number(entry.turn);
                const seq = Number(entry.seq);
                return Number.isSafeInteger(turn) && turn >= 0 && Number.isSafeInteger(seq) && seq >= 0;
            }).map((entry) => ({
                turn: Number(entry.turn),
                seq: Number(entry.seq),
                prompt: typeof entry.prompt === "string" ? entry.prompt : "",
                response: typeof entry.response === "string" ? entry.response : ""
            }));
        }
        // Keep a bounded signature for session hand-off gating. It distinguishes an old prompt
        // node that is still mounted from the same node after DSH rehydrates it with new content,
        // while avoiding a full DOM serialization on every animation frame.
        function promptRenderSignature(source) {
            if (!source) return "";
            const parts = [];
            const attrs = [
                "data-chat-flow-key", "data-chat-turn", "data-message-key", "data-filename", "data-file-name",
                "data-file-path", "data-attachment", "data-mime", "title", "alt", "src",
                "aria-label"
            ];
            let visited = 0;
            const walk = (node) => {
                if (!node || visited >= 256) return;
                visited += 1;
                const values = attrs.map((name) => previewAttr(node, name)).filter(Boolean);
                const text = normalizePreviewText(node.textContent || "").slice(0, 512);
                parts.push(previewTag(node) + "|" + values.join("\u001f") + "|" + text);
                for (const child of node.childNodes || []) walk(child);
            };
            walk(source);
            return parts.join("\u001e").slice(0, 16000);
        }
        function hasPromptRelation(node, source) {
            const key = promptIdentity(source);
            if (!node || !key) return false;
            const accepted = new Set([key]);
            const sourceId = previewAttr(source, "id");
            if (sourceId) accepted.add(sourceId);
            let cur = node;
            while (cur) {
                for (const name of ["data-chat-flow-key", "data-message-key", "data-chat-flow-for", "data-message-for", "aria-controls", "aria-labelledby"]) {
                    const value = previewAttr(cur, name);
                    if (value && value.split(/[\s,]+/).some((part) => accepted.has(part))) return true;
                }
                cur = cur.parentElement;
            }
            return false;
        }
        // The overlay renders read-only clones, so a click must be forwarded to the official
        // media element. DSH opens its image viewer from that element, so clicking the native
        // node reproduces the native "click to zoom" behaviour without copying any of it.
        function nativeMediaTarget(source, media) {
            // A stale proxy fails closed; never resolve a different attachment by name or URL.
            if (!source || !media || !source.contains?.(media)) return null;
            // DSH normally opens the viewer from the control that WRAPS the image, so click
            // that when it exists and fall back to the image itself.
            let node = media.parentElement;
            while (node && node !== source) {
                const tag = previewTag(node);
                const role = previewAttr(node, "role").toLowerCase();
                if (tag === "BUTTON" || tag === "A" || role === "button") return node;
                node = node.parentElement;
            }
            return media;
        }
        function collectNativeOperationControls(source) {
            if (!source) return [];
            const out = [];
            const seen = new Set();
            const add = (node) => {
                // Attachments must never be proxied into the action strip, even when the
                // official element is a button carrying a filename tooltip.
                if (!node || seen.has(node) || isPreviewAttachment(node) || looksLikeAttachmentGroup(node) || previewTag(node) === "TIME" || isTimestampText(node.textContent) || !isPreviewOperation(node)) return;
                seen.add(node);
                out.push(node);
            };
            const walk = (node) => {
                for (const child of node?.childNodes || []) {
                    add(child);
                    walk(child);
                }
            };
            walk(source);
            const key = promptIdentity(source);
            if (key && typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
                for (const node of document.querySelectorAll("button, a, [role='button'], [role='menuitem'], [data-action], [data-operation]")) {
                    if (!node || (source.contains && source.contains(node)) || isPromptOverlayNode(node)) continue;
                    if (hasPromptRelation(node, source)) add(node);
                }
            }
            return out;
        }
        function operationLabel(node) {
            const fallback = t("bridge.overlay_action");
            return normalizePreviewText(previewAttr(node, "aria-label") || previewAttr(node, "title") || previewAttr(node, "data-action") || previewAttr(node, "data-operation") || node?.textContent || fallback).slice(0, 48) || fallback;
        }
        // Copy confirmations collapse "复制" and the transient "复制成功" onto one token so a
        // native re-render does not look like a different control. The ordinal keeps two
        // same-labeled controls apart: without it, clicking one copy paints a check on both.
        function canonicalActionLabel(node) {
            const actionAttr = previewAttr(node, "data-action") || previewAttr(node, "data-operation");
            if (/^copy$/i.test(actionAttr)) return "copy";
            const raw = previewAttr(node, "aria-label") || previewAttr(node, "title") || operationLabel(node);
            return isCopyOperation(raw, node) ? "copy" : raw;
        }
        function operationSignature(node, source) {
            for (const name of ["data-action", "data-operation", "data-testid"]) {
                const value = previewAttr(node, name);
                if (value) return name + ":" + value;
            }
            const aria = previewAttr(node, "aria-label");
            const title = previewAttr(node, "title");
            const label = canonicalActionLabel(node);
            let ordinal = 0;
            const root = source && source !== node ? source : null;
            if (root) {
                for (const candidate of collectNativeOperationControls(root)) {
                    if (candidate === node) break;
                    if (canonicalActionLabel(candidate) === label) ordinal += 1;
                }
            }
            const key = aria ? "aria-label" : title ? "title" : "text";
            return key + ":" + label + "#" + ordinal;
        }
        // 识别全部 8 种支持语言下的“复制”操作（以及显式的 data-action="copy"）
        function isCopyOperation(label, node) {
            const actionAttr = node ? (previewAttr(node, "data-action") || previewAttr(node, "data-operation")) : "";
            if (/^copy$/i.test(actionAttr)) return true;
            return /复制|copy|kopieren|copier|copiar|コピー|복사/i.test(String(label || ""));
        }
        function actionGlyph(label, node) {
            // Copy is drawn with the official Chat path; the rest keep a text glyph because no
            // official path was extracted for them, and a wrong drawing is worse than a plain one.
            if (isCopyOperation(label, node)) return { path: PROMPT_OVERLAY_ICON_COPY, text: "⧉" };
            if (/编辑|edit|bearbeiten|modifier|editar|編集|편집/i.test(label)) return { path: "", text: "✎" };
            if (/重试|重新生成|retry|regenerate|wiederholen|neu\s+generieren|réessayer|régénérer|reintentar|regenerar|再試行|再生成|재시도|다시\s*생성|tentar\s+novamente/i.test(label)) return { path: "", text: "↻" };
            if (/分支|branch|zweig|abzweigen|branche|bifurquer|rama|bifurcar|ブランチ|分岐|브랜치|분기|ramificar/i.test(label)) return { path: "", text: "⑂" };
            return { path: "", text: "⋯" };
        }
        // One filled official path inside a 16x16 viewBox. createElementNS (not innerHTML) because
        // the Chat page may enforce Trusted Types, where an innerHTML assignment throws.
        function promptGlyphNode(path) {
            if (!path || typeof document === "undefined" || typeof document.createElementNS !== "function") return null;
            const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            if (!svg || typeof svg.setAttribute !== "function") return null;
            svg.setAttribute("viewBox", "0 0 16 16");
            svg.setAttribute("fill", "none");
            svg.setAttribute("aria-hidden", "true");
            svg.setAttribute("focusable", "false");
            svg.setAttribute(PROMPT_OVERLAY_GLYPH_ATTR, "");
            const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
            if (!shape || typeof shape.setAttribute !== "function") return null;
            shape.setAttribute("d", path);
            shape.setAttribute("fill", "currentColor");
            svg.appendChild(shape);
            return svg;
        }
        // Draws the glyph, falling back to the text form when the engine has no SVG support or no
        // official path is known for this action.
        function setActionGlyph(button, glyph) {
            if (!button || typeof button.setAttribute !== "function") return;
            const spec = glyph && typeof glyph === "object" ? glyph : { path: "", text: String(glyph || "") };
            clearElementChildren(button);
            const node = promptGlyphNode(spec.path);
            if (node) {
                button.appendChild(node);
                return;
            }
            button.textContent = spec.text;
        }
        function collectPromptTimes(source) {
            const out = [];
            const seen = new Set();
            const walk = (node) => {
                for (const child of node?.childNodes || []) {
                    const tag = previewTag(child);
                    const text = normalizePreviewText(child?.textContent || "");
                    if ((tag === "TIME" || isTimestampText(text)) && !seen.has(text)) {
                        seen.add(text);
                        out.push(text);
                    }
                    walk(child);
                }
            };
            walk(source);
            return out;
        }
        function resolveNativeOperation(descriptor, state) {
            if (!descriptor || !state?.source) return null;
            const current = descriptor.target;
            if (current && isPreviewOperation(current) && !isPreviewAttachment(current) && (state.source.contains?.(current) || hasPromptRelation(current, state.source))) return current;
            const matches = collectNativeOperationControls(state.source).filter((node) => operationSignature(node, state.source) === descriptor.signature);
            return matches.length === 1 ? matches[0] : null;
        }
        // Confirmed actions are tracked per operation signature, not per button: proxying an
        // official control makes DSH re-render the message, which rebuilds the card and would
        // otherwise wipe the confirmation on the very next frame. An entry also lets a fresh
        // button re-render already-confirmed, so one click is enough (no double-click needed).
        const promptActionConfirmations = new Map();
        let promptOverlayRefresh = null;
        // Repaints the live buttons in place. Rebuilding the card here would restart the
        // strip's entrance animation under a resting pointer.
        let promptActionRepaint = null;
        function promptActionConfirmed(signature) {
            const until = promptActionConfirmations.get(signature);
            if (!until) return false;
            if (Date.now() >= until) {
                promptActionConfirmations.delete(signature);
                return false;
            }
            return true;
        }
        function dismissPromptActionConfirmations(options) {
            promptActionConfirmations.clear();
            if (typeof promptActionRepaint === "function") promptActionRepaint(options || {});
        }
        function markPromptActionDone(button, confirmLabel, signature) {
            if (signature) {
                const until = Date.now() + PROMPT_OVERLAY_ACTION_DONE_MS;
                promptActionConfirmations.set(signature, until);
                if (typeof setTimeout === "function") {
                    setTimeout(() => {
                        // A newer click, or a pointer leave, replaced this deadline. Do not
                        // clobber it, and do not rebuild the card — that flashes the capsule.
                        if (promptActionConfirmations.get(signature) !== until) return;
                        promptActionConfirmations.delete(signature);
                        if (typeof promptActionRepaint === "function") promptActionRepaint();
                    }, PROMPT_OVERLAY_ACTION_DONE_MS);
                }
            }
            if (!button || typeof button.setAttribute !== "function") return;
            // The label is carried as the attribute value so the CSS tooltip stays locale-free.
            if (confirmLabel) button.setAttribute(PROMPT_OVERLAY_ACTION_DONE_ATTR, confirmLabel);
            // Official Chat swaps to its own check drawing, so the overlay does too.
            setActionGlyph(button, { path: PROMPT_OVERLAY_ICON_CHECK, text: "✓" });
        }
        function isPromptTextTruncated(source, state) {
            if (!source) return false;
            if (typeof source.hasAttribute === "function" && source.hasAttribute("data-dsh-desktop-history-preview")) return true;
            const parts = collectPromptPreviewParts(source);
            if (parts.some((p) => p.kind === "text" && /[.…]{2,}$/.test(p.value))) return true;
            const text = normalizePreviewText(source.textContent || "");
            if (/[.…]{2,}$/.test(text)) return true;
            // 仅当 state.body 属于当前正在渲染的同一条提示词时，才参考其滚动容器的溢出测量结果，
            // 避免从上一条溢出长提示词切换到短提示词时误读旧 body 的 more-below 状态。
            if (state && state.body && state.source === source) {
                if (typeof state.body.hasAttribute === "function" && state.body.hasAttribute(PROMPT_OVERLAY_MORE_BELOW_ATTR)) return true;
                const scrollH = Number(state.body.scrollHeight) || 0;
                const clientH = Number(state.body.clientHeight) || 0;
                if (scrollH > clientH + 2) return true;
            }
            return false;
        }
        function shouldShowLoadOlder(source, state) {
            if (!source) return false;
            // 1. 遇到 DSH Web 原生“加载更早”（encounterOlder）时：即使提示词没有截断（短提示词），
            // 悬浮框也必须提供“加载更早”入口，避免遮盖原生按钮后用户无法拉取更早记录
            if (state && state.encounterOlder) return true;
            // 2. 当前消息确实处于截断状态（未水合摘要、省略号、或高度预算溢出淡出）时，
            // 检查当前会话是否确实存在更早历史可供加载
            if (isPromptTextTruncated(source, state)) {
                const root = conversationScrollRoot();
                const hasOlderButton = Boolean(root && officialLoadOlderButton(root));
                const hasOlderTarget = Boolean(state?.hasOlderTarget);
                const hasMore = Boolean(state?.hasMore);
                return hasOlderButton || hasOlderTarget || hasMore;
            }
            // 3. 中段阅读且提示词完整未截断：严格互斥隐藏，绝不展示“加载更早”
            return false;
        }
        function createPromptToolbar(source, state) {
            const times = collectPromptTimes(source);
            // Copy is dropped when the card mirrors no text at all (an image/file-only prompt has
            // nothing to copy). Upstream would not offer it there either, but the card must not
            // re-introduce it just because the official strip happened to be rendered.
            const hasText = !(state && state.hasText === false);
            const controls = collectNativeOperationControls(source)
                .filter((target) => hasText || !isCopyOperation(operationLabel(target), target));
            const showOlder = shouldShowLoadOlder(source, state);
            if (!times.length && !controls.length && !showOlder) return null;
            const toolbar = document.createElement("div");
            toolbar.setAttribute(PROMPT_OVERLAY_TOOLBAR_ATTR, "");
            toolbar.setAttribute("aria-label", t("bridge.overlay_toolbar"));
            // 1. Load-older button on the far left of the toolbar
            if (showOlder) {
                const olderBtn = document.createElement("button");
                olderBtn.setAttribute("type", "button");
                olderBtn.setAttribute(PROMPT_OVERLAY_LOAD_OLDER_ATTR, "");
                olderBtn.setAttribute("aria-label", t("bridge.overlay_load_older"));
                const glyphNode = promptGlyphNode(PROMPT_OVERLAY_ICON_LOAD_OLDER);
                if (glyphNode) olderBtn.appendChild(glyphNode);
                const span = document.createElement("span");
                // 若点击“加载更早”后因上游 DOM 变更触发了工具栏重建，在加载窗口内保持禁用与 loading 文案
                const loadingStillActive = Boolean(state && Number(state.loadOlderUntil) > Date.now());
                span.textContent = t(loadingStillActive ? "bridge.overlay_loading" : "bridge.overlay_load_older");
                if (loadingStillActive) olderBtn.disabled = true;
                olderBtn.appendChild(span);
                olderBtn.addEventListener("click", (event) => {
                    event.preventDefault?.();
                    event.stopPropagation?.();
                    if (olderBtn.disabled) return;
                    olderBtn.disabled = true;
                    span.textContent = t("bridge.overlay_loading");
                    const until = Date.now() + 1200;
                    if (state) state.loadOlderUntil = until;
                    try {
                        if (typeof state?.onLoadOlder === "function") {
                            state.onLoadOlder();
                        } else {
                            const root = conversationScrollRoot();
                            const officialBtn = officialLoadOlderButton(root);
                            if (officialBtn && typeof officialBtn.click === "function") {
                                officialBtn.click();
                            }
                        }
                    } catch (_) {}
                    setTimeout(() => {
                        if (state && state.loadOlderUntil === until) state.loadOlderUntil = 0;
                        const currentBtn = state?.toolbar?.querySelector?.("[" + PROMPT_OVERLAY_LOAD_OLDER_ATTR + "]") || olderBtn;
                        if (currentBtn) {
                            currentBtn.disabled = false;
                            const labelSpan = currentBtn.querySelector?.("span") || span;
                            if (labelSpan) labelSpan.textContent = t("bridge.overlay_load_older");
                        }
                    }, 1200);
                });
                toolbar.appendChild(olderBtn);

                // Divider when there are also times or action buttons
                if (times.length > 0 || controls.length > 0) {
                    const divider = document.createElement("span");
                    divider.setAttribute(PROMPT_OVERLAY_DIVIDER_ATTR, "");
                    toolbar.appendChild(divider);
                }
            }
            // 2. Metadata time
            if (times.length) {
                const time = document.createElement("time");
                time.setAttribute(PROMPT_OVERLAY_TIME_ATTR, "");
                time.textContent = times[0];
                toolbar.appendChild(time);
            }
            for (const target of controls) {
                const label = operationLabel(target);
                const button = document.createElement("button");
                button.setAttribute("type", "button");
                button.setAttribute(PROMPT_OVERLAY_ACTION_ATTR, "");
                button.setAttribute("aria-label", label);
                const signature = operationSignature(target, source);
                button.setAttribute(PROMPT_OVERLAY_ACTION_KEY_ATTR, signature);
                const confirmLabel = isCopyOperation(label, target) ? t("bridge.overlay_copied") : "";
                // A rebuilt card must keep showing a confirmation that is still within its window.
                if (confirmLabel && promptActionConfirmed(signature)) {
                    button.setAttribute(PROMPT_OVERLAY_ACTION_DONE_ATTR, confirmLabel);
                    setActionGlyph(button, { path: PROMPT_OVERLAY_ICON_CHECK, text: "✓" });
                } else {
                    setActionGlyph(button, actionGlyph(label, target));
                }
                const showHint = () => {
                    // Read the label at hover time so a confirmation replaces the action name.
                    const text = button.getAttribute(PROMPT_OVERLAY_ACTION_DONE_ATTR) || button.getAttribute("aria-label") || "";
                    if (text) toolbar.setAttribute(PROMPT_OVERLAY_HINT_ATTR, text);
                };
                const hideHint = () => toolbar.removeAttribute?.(PROMPT_OVERLAY_HINT_ATTR);
                button.addEventListener?.("mouseenter", showHint);
                button.addEventListener?.("focus", showHint);
                button.addEventListener?.("mouseleave", hideHint);
                button.addEventListener?.("blur", hideHint);
                const descriptor = { proxy: button, target, signature };
                button.addEventListener?.("click", (event) => {
                    const current = resolveNativeOperation(descriptor, state);
                    if (!current || typeof current.click !== "function") return;
                    event.preventDefault?.();
                    event.stopPropagation?.();
                    try { current.click(); } catch (_) { /* fail closed after an upstream rerender */ }
                    markPromptActionDone(button, confirmLabel, signature);
                    // Pointer activation focuses the button. Blur it so a later pointer-leave
                    // can hide the strip; a keyboard click (detail 0) keeps focus.
                    if (Number(event.detail) > 0 && typeof button.blur === "function") button.blur();
                });
                toolbar.appendChild(button);
                state.proxyDescriptors.push(descriptor);
            }
            return toolbar;
        }
        function isPreviewTextNode(node) {
            return Boolean(node && (node.nodeType === 3 || (!node.tagName && typeof node.textContent === "string")));
        }
        function appendPreviewText(parts, seen, value) {
            const text = normalizePreviewText(value);
            if (!text || isTimestampText(text)) return;
            const key = text.replace(/\s+/g, " ");
            if (seen.has(key)) return;
            seen.add(key);
            parts.push({ kind: "text", value: text });
        }
        function collectPromptPreviewParts(source) {
            const parts = [];
            const seenText = new Set();
            const seenMedia = new Set();
            const seenFiles = new Set(); // DOM identity, never a display name.
            const addMedia = (node) => {
                const srcset = previewAttr(node, "srcset");
                const firstSrcset = srcset ? srcset.split(",")[0].trim().split(/\s+/)[0] : "";
                const src = previewAttr(node, "src") || previewAttr(node, "data-src") || previewAttr(node, "poster") || firstSrcset;
                if (!src || seenMedia.has(node)) return;
                seenMedia.add(node);
                parts.push({ kind: "media", tag: previewTag(node) === "VIDEO" ? "video" : "img", src, alt: previewAttr(node, "alt"), node });
            };
            const addFile = (node) => {
                const name = previewAttachmentLabel(node);
                if (!name || seenFiles.has(node)) return;
                seenFiles.add(node);
                const path = previewAttr(node, "data-file-path") || previewAttr(node, "data-path");
                parts.push({ kind: "file", value: name, path, node });
            };
            const visit = (node, isRoot = false) => {
                if (!node) return;
                if (isPreviewTextNode(node)) {
                    appendPreviewText(parts, seenText, node.textContent);
                    return;
                }
                if (isPreviewMedia(node)) {
                    addMedia(node);
                    return;
                }
                if (isPreviewAttachment(node)) {
                    addFile(node);
                    return;
                }
                // A genuine action control is skipped, but one that merely WRAPS an
                // attachment is content: descend so the thumbnail or file chip still renders.
                if (!isRoot && isPreviewOperation(node) && !looksLikeAttachmentGroup(node)) return;
                if (typeof node._textContent === "string" && node._textContent) appendPreviewText(parts, seenText, node._textContent);
                const children = [...(node.childNodes || [])];
                if (children.length) {
                    for (const child of children) visit(child);
                } else if (typeof node.textContent === "string") {
                    appendPreviewText(parts, seenText, node.textContent);
                }
            };
            visit(source, true);
            if (!parts.length) {
                const fallback = normalizePreviewText(source?.innerText || source?.textContent || "");
                if (fallback && !isTimestampText(fallback)) parts.push({ kind: "text", value: fallback });
            }
            return parts;
        }
        function appendPreviewTextNode(host, value) {
            const node = document.createElement("div");
            node.setAttribute(PROMPT_OVERLAY_TEXT_ATTR, "");
            node.textContent = value;
            host.appendChild(node);
        }
        function createAttachmentMore(count) {
            const more = document.createElement("span");
            more.setAttribute(PROMPT_OVERLAY_MORE_ATTR, "");
            more.setAttribute("role", "img");
            more.setAttribute("aria-label", t("bridge.overlay_more", count));
            more.setAttribute("title", t("bridge.overlay_more", count));
            // Layered-card outline + ellipsis: scalable, theme-aware and safe under Trusted Types.
            if (typeof document.createElementNS === "function") {
                const ns = "http://www.w3.org/2000/svg";
                const svg = document.createElementNS(ns, "svg");
                svg.setAttribute("viewBox", "0 0 20 20");
                svg.setAttribute("aria-hidden", "true");
                svg.setAttribute("focusable", "false");
                svg.setAttribute("fill", "none");
                svg.setAttribute("stroke", "currentColor");
                svg.setAttribute("stroke-width", "1.35");
                svg.setAttribute("stroke-linecap", "round");
                svg.setAttribute("stroke-linejoin", "round");
                const path = document.createElementNS(ns, "path");
                path.setAttribute("d", "M6 3h9a2 2 0 0 1 2 2v9M5 6h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z");
                svg.appendChild(path);
                for (const x of [6, 9, 12]) {
                    const dot = document.createElementNS(ns, "circle");
                    dot.setAttribute("cx", String(x));
                    dot.setAttribute("cy", "11.5");
                    dot.setAttribute("r", ".65");
                    dot.setAttribute("fill", "currentColor");
                    dot.setAttribute("stroke", "none");
                    svg.appendChild(dot);
                }
                more.appendChild(svg);
            }
            const label = document.createElement("span");
            label.textContent = "+" + count;
            more.appendChild(label);
            return more;
        }
        function attachmentColumns(cardWidth, tileWidth) {
            const contentWidth = Math.max(1, cardWidth - PROMPT_OVERLAY_CONTENT_PAD * 2 - 1);
            return Math.max(1, Math.floor((contentWidth + PROMPT_OVERLAY_THUMB_GAP) / (tileWidth + PROMPT_OVERLAY_THUMB_GAP)));
        }
        function buildPromptPreview(source, state, metrics) {
            if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
            const content = document.createElement("div");
            content.setAttribute(PROMPT_OVERLAY_CONTENT_ATTR, "");
            // Keep the visible preview accessible: it contains focusable thumbnails and a
            // labelled overflow indicator. Hiding an ancestor would mask both from readers.
            // All parts go into the inner scrolling body; the card only supplies padding/chrome.
            const body = document.createElement("div");
            body.setAttribute(PROMPT_OVERLAY_BODY_ATTR, "");
            // Bound here rather than in the caller: every rebuild creates a new body, so the
            // listener has to travel with the element.
            body.addEventListener?.("scroll", () => {
                syncOverlayFade(body);
                if (state && state.body === body) {
                    syncToolbarOlderState(state, overlayPointerResting(state.host));
                    positionOverlayStrip(state);
                }
            });
            content.appendChild(body);
            const parts = collectPromptPreviewParts(source);
            const mediaParts = parts.filter((part) => part.kind === "media");
            const fileParts = parts.filter((part) => part.kind === "file");
            const textParts = parts.filter((part) => part.kind === "text");
            // Allocation and resize invalidation share the exact same width calculation.
            const cardWidth = Number(metrics && metrics.width) || Number(source?.clientWidth) || PROMPT_OVERLAY_MAX_WIDTH_PX;
            // One shared grid: media, files and the overflow indicator consume the same cells.
            const attachments = [...mediaParts, ...fileParts];
            const tileWidth = fileParts.length ? PROMPT_OVERLAY_CHIP_AVG_W : PROMPT_OVERLAY_THUMB_W;
            const columns = attachmentColumns(cardWidth, tileWidth);
            const capacity = columns * PROMPT_OVERLAY_MEDIA_ROWS;
            const visibleCount = attachments.length <= capacity ? attachments.length : capacity - 1;
            const visible = attachments.slice(0, visibleCount);
            const hiddenCount = attachments.length - visible.length;
            const rowHeight = mediaParts.length ? PROMPT_OVERLAY_THUMB_H : PROMPT_OVERLAY_CHIP_ROW_H;
            const attachmentRows = Math.ceil((visible.length + (hiddenCount ? 1 : 0)) / columns);
            if (attachments.length) {
                const row = document.createElement("div");
                row.setAttribute(PROMPT_OVERLAY_ATTACHMENTS_ATTR, "");
                // Retain semantic hooks, but both kinds now refer to the SAME physical grid.
                if (mediaParts.length) row.setAttribute(PROMPT_OVERLAY_MEDIA_ATTR, "");
                if (fileParts.length) row.setAttribute(PROMPT_OVERLAY_FILES_ATTR, "");
                row.style.setProperty("--dsh-desktop-attachment-columns", String(columns));
                row.style.setProperty("--dsh-desktop-attachment-height", rowHeight + "px");
                const counts = new Map();
                const occurrences = new Map();
                for (const part of fileParts) {
                    const label = safePreviewFileLabel(part.path || part.value);
                    counts.set(label, (counts.get(label) || 0) + 1);
                }
                for (const part of visible) {
                    if (part.kind === "media") {
                        const media = document.createElement(part.tag || "img");
                        media.setAttribute(PROMPT_OVERLAY_ITEM_ATTR, "");
                        media.setAttribute("src", part.src);
                        media.setAttribute("alt", part.alt || "");
                        media.setAttribute("role", "button");
                        media.setAttribute("tabindex", "0");
                        media.setAttribute("aria-label", part.alt || t("bridge.overlay_attachment"));
                        const openNative = (event) => {
                            const native = nativeMediaTarget(source, part.node);
                            if (!native || typeof native.click !== "function") return;
                            event.preventDefault?.();
                            event.stopPropagation?.();
                            try { native.click(); } catch (_) { /* fail closed after an upstream rerender */ }
                        };
                        media.addEventListener?.("click", openNative);
                        media.addEventListener?.("contextmenu", (event) => {
                            const native = nativeMediaTarget(source, part.node);
                            if (!native || typeof native.dispatchEvent !== "function" || typeof MouseEvent !== "function") return;
                            const forwarded = new MouseEvent("contextmenu", {
                                bubbles: true,
                                cancelable: true,
                                clientX: Number(event?.clientX) || 0,
                                clientY: Number(event?.clientY) || 0
                            });
                            if (native.dispatchEvent(forwarded) === false || forwarded.defaultPrevented) {
                                event.preventDefault?.();
                                event.stopPropagation?.();
                            }
                        });
                        media.addEventListener?.("keydown", (event) => {
                            if (event.key === "Enter" || event.key === " ") openNative(event);
                        });
                        row.appendChild(media);
                        continue;
                    }
                    const file = document.createElement("span");
                    file.setAttribute(PROMPT_OVERLAY_ITEM_ATTR, "");
                    if (part.path) file.setAttribute("data-dsh-desktop-file-path", part.path);
                    const fullLabel = safePreviewFileLabel(part.path || part.value);
                    const index = (occurrences.get(fullLabel) || 0) + 1;
                    occurrences.set(fullLabel, index);
                    // Inert text only. The full name remains in the native hover tooltip.
                    const label = document.createElement("bdi");
                    label.textContent = fullLabel;
                    file.appendChild(label);
                    if (counts.get(fullLabel) > 1) {
                        const ordinal = document.createElement("span");
                        ordinal.textContent = " (" + index + "/" + counts.get(fullLabel) + ")";
                        file.appendChild(ordinal);
                    }
                    file.setAttribute("title", fullLabel);
                    file.addEventListener?.("click", (event) => {
                        const native = nativeMediaTarget(source, part.node);
                        if (!native || typeof native.click !== "function") return;
                        event.preventDefault?.();
                        event.stopPropagation?.();
                        try { native.click(); } catch (_) {}
                    });
                    file.addEventListener?.("contextmenu", (event) => {
                        const native = nativeMediaTarget(source, part.node);
                        if (!native || typeof native.dispatchEvent !== "function" || typeof MouseEvent !== "function") return;
                        const forwarded = new MouseEvent("contextmenu", {
                            bubbles: true,
                            cancelable: true,
                            clientX: Number(event?.clientX) || 0,
                            clientY: Number(event?.clientY) || 0
                        });
                        if (native.dispatchEvent(forwarded) === false || forwarded.defaultPrevented) {
                            event.preventDefault?.();
                            event.stopPropagation?.();
                        }
                    });
                    row.appendChild(file);
                }
                if (hiddenCount > 0) row.appendChild(createAttachmentMore(hiddenCount));
                body.appendChild(row);
            }
            for (const part of textParts) appendPreviewTextNode(body, part.value);
            if (!mediaParts.length && !fileParts.length && !textParts.length) appendPreviewTextNode(body, t("bridge.overlay_hidden"));
            // The action strip is a SIBLING of the scrolling body, absolutely placed on the last
            // line of the card: it must not scroll with the text, and it must not reserve a row.
            // hasText tells it whether this prompt carries any copyable text at all.
            if (state) {
                state.proxyDescriptors = [];
                state.hasText = textParts.length > 0;
                state.body = body;
            }
            const toolbar = createPromptToolbar(source, state || {
                proxyDescriptors: [],
                hasText: textParts.length > 0,
                body,
            });
            const extra = attachmentRows * rowHeight
                + Math.max(0, attachmentRows - 1) * PROMPT_OVERLAY_THUMB_GAP
                + (attachmentRows ? PROMPT_OVERLAY_THUMB_GAP + PROMPT_OVERLAY_BLOCK_PAD : 0);
            return {
                content,
                body,
                toolbar,
                extra,
                variant: mediaParts.length || fileParts.length ? "rich" : "capsule",
                attachmentLayout: attachments.length ? { columns, tileWidth } : null
            };
        }
        function clearElementChildren(node) {
            if (!node || typeof node.removeChild !== "function") return;
            while (node.firstChild) node.removeChild(node.firstChild);
        }
        function detachOverlayEvents(_host, state) {
            if (state) state.proxyDescriptors = [];
        }
		function removeOverlayHost(state) {
			if (!state || !state.host) return;
			// The card is going away. A confirmation must not resurrect on the next one.
			dismissPromptActionConfirmations({ clearHint: true });
			detachOverlayEvents(state.host, state);
			if (state.host.parentNode && typeof state.host.parentNode.removeChild === "function") state.host.parentNode.removeChild(state.host);
			state.host = null;
			state.content = null;
			state.body = null;
			state.toolbar = null;
			state.source = null;
			state.widthTarget = null;
			state.widthObserve = [];
			state.attachmentLayout = null;
			state.proxyDescriptors = [];
			state.isLongDisplay = false;
			state.hasOlderAction = false;
			state.encounterOlder = false;
			state.loadOlderUntil = 0;
		}
		// Fade the last visible line only while there is more to scroll to. Hiding it at the
		// bottom matters: a permanent fade would keep suggesting content that is no longer there.
		function syncOverlayFade(body) {
			if (!body || typeof body.setAttribute !== "function") return;
			const full = Number(body.scrollHeight) || 0;
			const view = Number(body.clientHeight) || 0;
			const top = Number(body.scrollTop) || 0;
			const moreBelow = full > view + 1 && top + view < full - 2;
			if (moreBelow) body.setAttribute(PROMPT_OVERLAY_MORE_BELOW_ATTR, "");
			else if (typeof body.removeAttribute === "function") body.removeAttribute(PROMPT_OVERLAY_MORE_BELOW_ATTR);
		}
		// Line height of a text element in px, so the last LINE BOX can be located inside a block
		// holding several lines. A zero-height marker would NOT do: an inline box sits on the
		// baseline, which biases every measurement by several px.
		function previewLineHeight(node) {
			if (!node || typeof getComputedStyle !== "function") return PROMPT_OVERLAY_LINE_FALLBACK;
			let style = null;
			try { style = getComputedStyle(node); } catch (_) { style = null; }
			if (!style) return PROMPT_OVERLAY_LINE_FALLBACK;
			const size = Number.parseFloat(style.fontSize);
			const raw = String(style.lineHeight == null ? "" : style.lineHeight);
			const value = Number.parseFloat(raw);
			const fallback = isFinite(size) && size > 0 ? size * 1.2 : PROMPT_OVERLAY_LINE_FALLBACK;
			if (!isFinite(value) || value <= 0) return fallback;                 // "normal"
			if (/%$/.test(raw)) return isFinite(size) && size > 0 ? size * value / 100 : fallback;
			if (/[a-z%]+$/i.test(raw)) return value;                             // already a length
			return isFinite(size) && size > 0 ? value * size : PROMPT_OVERLAY_LINE_FALLBACK;
		}
		// The line the strip must hang on: the LAST LINE BOX of the last text block, or the middle
		// of the last row when the card holds no text (an attachment-only prompt). A row is not a
		// line — that difference is exactly why a flow-row strip drifted a whole row lower there.
		function overlayStripReference(body) {
			if (!body || typeof body.getBoundingClientRect !== "function") return null;
			const children = body.childNodes || [];
			for (let i = children.length - 1; i >= 0; i--) {
				const node = children[i];
				if (!node || typeof node.getBoundingClientRect !== "function") continue;
				if (previewTag(node) === "TIME") continue;
				const rect = node.getBoundingClientRect() || {};
				const top = Number(rect.top);
				const bottom = Number(rect.bottom);
				if (!(bottom > top)) continue;
                if (node.hasAttribute?.(PROMPT_OVERLAY_ATTACHMENTS_ATTR)) {
                    // Two grid rows are one body child. Anchor to the final rendered cell,
                    // including the more tile, instead of the centre between the rows.
                    const cells = node.childNodes || [];
                    for (let j = cells.length - 1; j >= 0; j--) {
                        const cell = cells[j].getBoundingClientRect?.();
                        if (cell && Number(cell.bottom) > Number(cell.top)) {
                            return { centre: (Number(cell.top) + Number(cell.bottom)) / 2, text: false };
                        }
                    }
                }
				const isText = typeof node.hasAttribute === "function" && node.hasAttribute(PROMPT_OVERLAY_TEXT_ATTR);
				return isText
					? { centre: bottom - previewLineHeight(node) / 2, text: true }
					: { centre: top + (bottom - top) / 2, text: false };
			}
			return null;
		}
		// Centres the strip on that reference, then keeps it inside the visible body box, so a last
		// line scrolled out of sight pins the strip to the bottom edge rather than floating it
		// outside the card. Runs on every sync, which is what makes it follow a scroll.
		function positionOverlayStrip(state) {
			const strip = state && state.toolbar;
			const body = state && state.body;
			const host = state && state.host;
			if (!strip || !strip.style || !body || !host) return;
			if (typeof host.getBoundingClientRect !== "function" || typeof strip.getBoundingClientRect !== "function") return;
			const clearTop = () => {
				if (typeof strip.style.removeProperty === "function") strip.style.removeProperty("top");
				else strip.style.top = "";
			};
			const hostRect = host.getBoundingClientRect() || {};
			if (!(Number(hostRect.bottom) > Number(hostRect.top))) { clearTop(); return; }
			const reference = overlayStripReference(body);
			if (!reference) { clearTop(); return; }
			const stripRect = strip.getBoundingClientRect() || {};
			const measured = Number(stripRect.bottom) - Number(stripRect.top);
			// Hidden by default (display: none), so there is no box to measure in the common case;
			// the constant mirrors the strip's own CSS height.
			const height = measured > 4 ? measured : PROMPT_OVERLAY_STRIP_H;
			const bodyRect = body.getBoundingClientRect() || {};
			let top = reference.centre - Number(hostRect.top) - height / 2;
			if (!isFinite(top)) { clearTop(); return; }
			const min = Number(bodyRect.top) - Number(hostRect.top);
			const max = Number(bodyRect.bottom) - Number(hostRect.top) - height;
			if (isFinite(min) && isFinite(max) && max >= min) top = Math.min(Math.max(top, min), max);
			const value = Math.round(top) + "px";
			if (typeof strip.style.setProperty === "function") strip.style.setProperty("top", value, "important");
			else strip.style.top = value;
		}
		// 仅在“加载更早”按钮显隐或顶部遭遇状态变化时局部同步工具栏与常驻属性，
		// 避免因跨过顶部边界而整卡重建 content/body 及图片缩略图。
		function syncToolbarOlderState(state, preserveStripMotion) {
			if (!state || !state.source || !state.host) return;
			const resolvedShowOlder = shouldShowLoadOlder(state.source, state);
			if (resolvedShowOlder !== Boolean(state.hasOlderAction)) {
				state.hasOlderAction = resolvedShowOlder;
				state.proxyDescriptors = [];
				if (state.toolbar && state.toolbar.parentNode === state.host) {
					state.host.removeChild(state.toolbar);
				}
				state.toolbar = createPromptToolbar(state.source, state);
				if (state.toolbar) {
					state.host.appendChild(state.toolbar);
					if (preserveStripMotion && typeof state.toolbar.setAttribute === "function") {
						state.toolbar.setAttribute(PROMPT_OVERLAY_STRIP_SETTLED_ATTR, "");
					}
				}
			}
			const resolvedLongDisplay = Boolean(state.encounterOlder && state.hasOlderAction);
			state.isLongDisplay = resolvedLongDisplay;
			if (resolvedLongDisplay) state.host.setAttribute(PROMPT_OVERLAY_ENCOUNTER_OLDER_ATTR, "");
			else if (typeof state.host.removeAttribute === "function") state.host.removeAttribute(PROMPT_OVERLAY_ENCOUNTER_OLDER_ATTR);
		}
		function setStickyPrompt(next, root, state) {
			if (typeof document === "undefined" || typeof document.querySelectorAll !== "function" || !state) return;
			for (const host of document.querySelectorAll("[" + PROMPT_OVERLAY_ATTR + "]")) {
				if (host !== state.host && host.parentNode && typeof host.parentNode.removeChild === "function") host.parentNode.removeChild(host);
			}
			if (!next || !root || !document.body || typeof document.createElement !== "function") {
				removeOverlayHost(state);
				return;
			}
			if (state.host && state.host.parentNode !== document.body) removeOverlayHost(state);
			if (!state.host) {
				state.host = document.createElement("div");
				state.host.setAttribute(PROMPT_OVERLAY_ATTR, "");
				state.host.setAttribute("tabindex", "0");
				// Leaving the card drops the check immediately. Re-entering must show the
				// original glyph, not a confirmation that outlived the pointer.
				state.host.addEventListener?.("pointerleave", () => {
					dismissPromptActionConfirmations({ clearHint: true });
				});
				document.body.appendChild(state.host);
			}
			// Re-applied every paint: the host outlives a language switch, so a label set only
			// at creation could stay in the previous locale.
			state.host.setAttribute("aria-label", t("bridge.overlay_label"));
			// Metrics first: the attachment grid budgets its rows from the card's own resolved
			// width, so the width has to be known before the body is built.
			const metrics = computeOverlayMetrics(root, next);
			state.widthTarget = metrics?.widthTarget || null;
			state.widthObserve = Array.isArray(metrics?.widthObserve) ? metrics.widthObserve.filter(Boolean) : [];
			const encounterOlder = Boolean(metrics?.encounterOlder);
			state.encounterOlder = encounterOlder;
			// A locale, line-budget or width change must also re-render the card body.
			const locale = currentLocale();
			const maxLines = promptOverlayMaxLines();
			const layout = state.attachmentLayout;
			// Never miss a column boundary, even when crossed by 1px. Inside a column band,
			// CSS resizes the existing cells without recreating thumbnails or losing focus.
			const widthChanged = Boolean(layout && metrics && attachmentColumns(metrics.width, layout.tileWidth) !== layout.columns);
			let restoreScrollTop = null;
			// Same prompt, pointer already on the card: the replacement strip must not fade in again.
			const preserveStripMotion = state.source === next && state.toolbar && overlayPointerResting(state.host);
			if (state.source !== next || state.needsRefresh || !state.content || state.locale !== locale || state.maxLines !== maxLines || widthChanged) {
				restoreScrollTop = state.source === next ? Number(state.body?.scrollTop) || 0 : 0;
				// 切换消息源时先清空旧 body 引用，避免构建新工具栏时误读上一条提示词的溢出属性
				if (state.source !== next) state.body = null;
				clearElementChildren(state.host);
				state.source = next;
				const built = buildPromptPreview(next, state, metrics);
				state.content = built && built.content ? built.content : null;
				state.body = built && built.body ? built.body : null;
				state.toolbar = built && built.toolbar ? built.toolbar : null;
				state.extra = built ? built.extra || 0 : 0;
				state.hasOlderAction = Boolean(state.toolbar && state.toolbar.querySelector?.("[" + PROMPT_OVERLAY_LOAD_OLDER_ATTR + "]"));
				if (state.content) state.host.appendChild(state.content);
				// The toolbar is a sibling of the body, not a child, so it never scrolls with it.
				if (state.toolbar) state.host.appendChild(state.toolbar);
				if (preserveStripMotion && state.toolbar && typeof state.toolbar.setAttribute === "function") {
					state.toolbar.setAttribute(PROMPT_OVERLAY_STRIP_SETTLED_ATTR, "");
				}
				state.needsRefresh = false;
				state.locale = locale;
				state.maxLines = maxLines;
				state.attachmentLayout = built?.attachmentLayout || null;
			}
			applyOverlayStyle(state.host, metrics, state.extra);
			// Restore after sizing so the browser can clamp naturally if the body got shorter.
			if (restoreScrollTop !== null && state.body) state.body.scrollTop = restoreScrollTop;
			// After the size lands: reading the scroller's geometry before this would measure the
			// previous frame's box.
			syncOverlayFade(state.body);
			syncToolbarOlderState(state, preserveStripMotion);
			// Same reason: the strip is centred on a measured line box, so it can only be placed
			// once the card has its final width and height.
			positionOverlayStrip(state);
		}
		function overlayPointerResting(host) {
			if (!host || typeof host.matches !== "function") return false;
			try {
				return host.matches(":hover") || host.matches(":focus-visible") || host.matches(":has(:focus-visible)");
			} catch (_) {
				return false;
			}
		}
		function installHoverMessageActions(ctx) {
			if (typeof document === "undefined") return () => {};
			let style = typeof document.querySelector === "function"
				? document.querySelector("style[data-plugin-css=\"" + HOVER_MESSAGE_ACTIONS_STYLE_ID + "\"]")
				: null;
			if (!style && typeof document.createElement === "function") {
				style = document.createElement("style");
				style.dataset.plugin = STYLE_ID;
				style.dataset.pluginCss = HOVER_MESSAGE_ACTIONS_STYLE_ID;
				if (document.head && typeof document.head.appendChild === "function") document.head.appendChild(style);
			}
			let enabled = typeof window === "undefined" ? true : window[HOVER_MESSAGE_ACTIONS_GLOBAL] !== false;
			let frame = 0;
			const initialSessionKey = (() => {
				if (typeof window !== "undefined") {
					const globalId = normalizeActiveSessionId(window[ACTIVE_SESSION_GLOBAL]);
					if (globalId) return globalId;
				}
				try {
					if (typeof localStorage !== "undefined") {
						const parsed = JSON.parse(localStorage.getItem("dsh.sessions.current") || "null");
						return normalizeActiveSessionId(parsed?.sessionId);
					}
				} catch (_) {}
				return "";
			})();
			const state = {
				host: null, content: null, body: null, toolbar: null, extra: 0, maxLines: 0, source: null,
				proxyDescriptors: [], needsRefresh: false, syncing: false, pending: false,
				isLongDisplay: false, hasOlderAction: false, encounterOlder: false, loadOlderUntil: 0,
				sessionKey: initialSessionKey, awaitingSessionSync: false, stalePrompts: null
			};
			const writeCSS = () => {
				if (!style) return;
				if (document.head && style.parentNode !== document.head && typeof document.head.appendChild === "function") document.head.appendChild(style);
				const css = hoverMessageActionsCSS();
				if (style.textContent !== css) style.textContent = css;
			};
			let observeLayout = () => {};
			const sessionServices = ctx && ctx.sessions;
			const history = {
				sessionId: "",
				session: null,
				outlineFace: null,
				outline: [],
				stopSession: null,
				stopOutline: null,
				loadKey: "",
				loadPromise: null,
				requested: new Set(),
				previewTarget: null,
				previewNode: null,
				previewKey: "",
				boundaryPreviewNode: null,
				boundaryPreviewKey: ""
			};
			const updateHistoryState = () => {
				state.hasOlderTarget = Boolean(history.previewTarget && typeof history.session?.loadThrough === "function");
				state.hasMore = Boolean(history.session?.hasMore);
			};
			state.onLoadOlder = () => {
				const root = conversationScrollRoot();
				const officialBtn = officialLoadOlderButton(root);
				if (officialBtn && typeof officialBtn.click === "function") {
					try { officialBtn.click(); return; } catch (_) {}
				}
				if (history.previewTarget && typeof history.session?.loadThrough === "function") {
					void history.session.loadThrough(history.previewTarget.seq);
					return;
				}
				if (typeof history.session?.loadOlder === "function") {
					void history.session.loadOlder();
				}
			};
			const resolveOverlaySessionId = () => {
				if (typeof window !== "undefined") {
					const globalId = normalizeActiveSessionId(window[ACTIVE_SESSION_GLOBAL]);
					if (globalId) return globalId;
				}
				try {
					const current = sessionServices?.list?.getSnapshot?.()?.current;
					if (current) return String(current).trim();
				} catch (_) {}
				try {
					const uiWorkspace = typeof ctx?.get === "function" ? ctx.get("uiWorkspace") : ctx?.uiWorkspace;
					const current = uiWorkspace?.mainReference?.sessionId || uiWorkspace?.selection?.getSnapshot?.()?.sessionId;
					if (current) return String(current).trim();
				} catch (_) {}
				return "";
			};
			const stopHistoryBinding = () => {
				if (typeof history.stopSession === "function") history.stopSession();
				if (typeof history.stopOutline === "function") history.stopOutline();
				history.stopSession = null;
				history.stopOutline = null;
				history.session = null;
				history.outlineFace = null;
				history.outline = [];
				history.loadKey = "";
				history.loadPromise = null;
				history.requested.clear();
				history.previewTarget = null;
				history.previewNode = null;
				history.previewKey = "";
				history.boundaryPreviewNode = null;
				history.boundaryPreviewKey = "";
			};
			const outlineSignature = (entries) => (entries || []).map((entry) => [entry?.turn, entry?.seq, entry?.prompt].join("\u001f")).join("\u001e");
			const readHistoryOutline = () => {
				const value = history.outlineFace?.getSnapshot?.() ?? history.session?.projections?.get?.("turnOutline");
				history.outline = outlineEntries(value);
				history.outlineSignature = outlineSignature(history.outline);
				return history.outline;
			};
			const syncHistoryBinding = () => {
				const sessionId = resolveOverlaySessionId();
				if (!sessionId) {
					if (history.sessionId) stopHistoryBinding();
					history.sessionId = "";
					return;
				}
				if (history.sessionId === sessionId && history.session) {
					readHistoryOutline();
					return;
				}
				stopHistoryBinding();
				history.sessionId = sessionId;
				try {
					history.session = sessionServices?.binding?.(sessionId)?.session || null;
					history.outlineFace = history.session?.projections?.faceOf?.("turnOutline") || null;
					readHistoryOutline();
					const onHistoryChange = () => {
						const previous = history.outlineSignature;
						readHistoryOutline();
						// Streaming tokens notify the whole session, and often the outline face, on
						// every chunk. Rebuilding the card for an unchanged prompt restarts the hover
						// fade and the lower-right capsule blinks. Refresh only when the mirrored
						// prompt identity actually changes.
						if (previous !== history.outlineSignature) state.needsRefresh = true;
						schedule();
					};
					if (typeof history.outlineFace?.subscribe === "function") history.stopOutline = history.outlineFace.subscribe(onHistoryChange);
					if (typeof history.session?.subscribe === "function") history.stopSession = history.session.subscribe(onHistoryChange);
				} catch (_) {
					stopHistoryBinding();
				}
			};
			const snapshotPromptNodes = () => {
				const snapshot = new Map();
				for (const node of promptNodes()) snapshot.set(node, promptRenderSignature(node));
				return snapshot;
			};
			const invalidateForSession = (value) => {
				const next = normalizeActiveSessionId(value);
				if (state.sessionKey === next) return;
				state.sessionKey = next;
				state.stalePrompts = snapshotPromptNodes();
				state.awaitingSessionSync = state.stalePrompts.size > 0;
				state.needsRefresh = true;
				// Do not let a previous session remain visible while the new history is loading.
				removeOverlayHost(state);
				schedule();
			};
			const acceptFreshSessionPrompt = (candidate) => {
				if (!state.awaitingSessionSync) return candidate;
				if (!candidate) return null;
				const signature = promptRenderSignature(candidate);
				const oldSignature = state.stalePrompts?.get(candidate);
				const isOldNode = state.stalePrompts?.has(candidate);
				const isOldContent = [...(state.stalePrompts?.values() || [])].includes(signature);
				// Virtualized Chat may replace an unchanged old bubble with a new DOM node. Node
				// identity alone is therefore not enough: reject the old signature until the new
				// session either changes its content in place or mounts genuinely new content.
				if ((isOldNode && signature !== oldSignature) || (!isOldNode && !isOldContent)) {
					state.awaitingSessionSync = false;
					state.stalePrompts = null;
					return candidate;
				}
				return null;
			};
			// 仅将位于对话消息流与桌面设置面板之外、且具备轮次跳转语义的按钮识别为官方轮次导航控件，
			// 避免页面上其它带数字的 aria-current / tooltip 按钮误触发历史预览或分页加载。
			const isOfficialHistoryRailButton = (button, scrollRoot) => {
				if (!button || isPromptOverlayNode(button)) return false;
				if (button.hasAttribute?.("hidden") || button.getAttribute?.("aria-hidden") === "true") return false;
				if (scrollRoot && (button === scrollRoot || (typeof scrollRoot.contains === "function" && scrollRoot.contains(button)))) return false;
				if (typeof button.closest === "function" && button.closest("[data-chat-flow-kind], [data-chat-flow-key], .dshDesktopBridge, .dshDesktopArchivedSection")) return false;
				return true;
			};
			const extractOfficialTurnNumber = (label, button) => {
				const explicitTurn = button ? (previewAttr(button, "data-turn") || previewAttr(button, "data-chat-turn")) : "";
				if (explicitTurn !== "" && Number.isSafeInteger(Number(explicitTurn))) return Number(explicitTurn);
				const text = String(label || "");
				if (!/轮|turn|jump|跳转|scroll|message|消息|对话|prompt|#/i.test(text)) return NaN;
				const match = text.match(/(\d+)(?!.*\d)/);
				return match ? Number(match[1]) : NaN;
			};
			const findOfficialHistoryTarget = () => {
				if (!history.outline.length || typeof document === "undefined" || typeof document.querySelectorAll !== "function") return null;
				const scrollRoot = conversationScrollRoot();
				const buttons = [...document.querySelectorAll("button")].filter((btn) => isOfficialHistoryRailButton(btn, scrollRoot));
				const activeTarget = () => {
					for (const button of buttons) {
						if (previewAttr(button, "aria-current") !== "true") continue;
						const label = previewAttr(button, "aria-label");
						const turn = extractOfficialTurnNumber(label, button);
						const entry = history.outline.find((candidate) => candidate.turn === turn);
						if (entry) return { entry, explicit: false };
					}
					return null;
				};
				const describedBy = new Map();
				for (const button of buttons) {
					const tooltipId = previewAttr(button, "aria-describedby");
					if (tooltipId) describedBy.set(tooltipId, { label: previewAttr(button, "aria-label"), button });
				}
				if (!describedBy.size) return activeTarget();
				for (const tooltip of document.querySelectorAll("[role=tooltip]")) {
					if (!tooltip || isPromptOverlayNode(tooltip) || tooltip.hasAttribute?.("hidden") || tooltip.getAttribute?.("aria-hidden") === "true") continue;
					const tooltipId = previewAttr(tooltip, "id");
					const ref = tooltipId ? describedBy.get(tooltipId) : null;
					const label = ref?.label || "";
					if (!label) continue;
					const text = normalizePreviewText(tooltip.textContent || "");
					if (!text) continue;
					const byPrompt = history.outline.find((entry) => {
						const prompt = normalizePreviewText(entry.prompt);
						if (prompt && text === prompt) return true;
						const prefix = prompt.slice(0, Math.min(40, prompt.length)).replace(/[.…]+$/, "");
						return prefix.length >= 8 && text.includes(prefix);
					});
					if (byPrompt) return { entry: byPrompt, explicit: true };
					const turn = extractOfficialTurnNumber(label, ref?.button);
					const byTurn = history.outline.find((entry) => entry.turn === turn);
					if (byTurn) return { entry: byTurn, explicit: true };
				}
				return activeTarget();
			};
			const createHistoryPreview = (entry) => {
				if (!entry || !entry.prompt || typeof document === "undefined" || typeof document.createElement !== "function") return null;
				const key = history.sessionId + ":" + entry.turn + ":" + entry.seq;
				if (history.previewNode && history.previewKey === key) return history.previewNode;
				const preview = document.createElement("div");
				preview.setAttribute("data-chat-flow-kind", "user");
				preview.setAttribute("data-chat-flow-key", "dsh-history-preview-" + key);
				preview.setAttribute("data-chat-turn", String(entry.turn));
				preview.setAttribute("data-dsh-desktop-history-preview", "");
				preview.textContent = entry.prompt;
				history.previewNode = preview;
				history.previewKey = key;
				return preview;
			};
			const requestHistoryTurn = (entry) => {
				const session = history.session;
				if (!session || !entry || typeof session.loadThrough !== "function") return;
				const key = history.sessionId + ":" + entry.turn + ":" + entry.seq;
				if (history.requested.has(key)) return;
				history.requested.add(key);
				history.loadKey = key;
				history.loadPromise = Promise.resolve().then(() => session.loadThrough(entry.seq)).catch(() => {}).finally(() => {
					if (history.loadKey !== key) return;
					history.loadPromise = null;
					state.needsRefresh = true;
					schedule();
				});
			};
			const syncOfficialHistoryPreview = () => {
				const targetInfo = findOfficialHistoryTarget();
				const target = targetInfo?.entry || null;
				if (target) {
					history.previewTarget = target;
					// The active rail marker is passive state. Only an explicit tooltip hover/focus
					// may start a potentially multi-page jump; otherwise use turnOutline text and
					// preserve DSH Web's lazy-history CPU budget.
					if (targetInfo.explicit && !promptNodes().some((node) => promptTurn(node) === target.turn)) requestHistoryTurn(target);
					return targetInfo;
				}
				history.previewTarget = null;
				// Keep the lightweight preview node cached. The native-boundary fallback can be
				// selected on consecutive scroll frames; clearing it here would create a fresh DOM
				// source every frame and re-enter MutationObserver-driven sync indefinitely.
				return null;
			};
			// When the native older-history control is visible but no rail tooltip was hovered,
			// content-visibility may leave us without a measurable offscreen DOM candidate. Use the
			// newest outline entry before the visible prompt as a passive text fallback; never choose
			// the same entry as a prompt that is already visible in the conversation.
			const historyBoundaryFallback = (root) => {
				if (!history.outline.length) return null;
				const prompts = promptNodes();
				const rootRect = root && typeof root.getBoundingClientRect === "function" ? root.getBoundingClientRect() : null;
				const top = rootRect ? Number(rootRect.top) || 0 : 0;
				const bottom = rootRect && Number(rootRect.bottom) > top
					? Number(rootRect.bottom)
					: top + (Number(root?.clientHeight) || (typeof window !== "undefined" ? Number(window.innerHeight) || 0 : 0));
				const visible = prompts.filter((node) => {
					if (!node || typeof node.getBoundingClientRect !== "function") return false;
					const rect = node.getBoundingClientRect();
					return Number(rect.bottom) > top + PROMPT_OVERLAY_EPSILON && Number(rect.top) < bottom - PROMPT_OVERLAY_EPSILON;
				});
				const ordered = [...history.outline].sort((a, b) => Number(a.turn) - Number(b.turn));
				const visibleEntries = ordered.filter((entry) => visible.some((node) => promptMatchesHistoryEntry(node, entry)));
				const firstVisibleTurn = visibleEntries.length ? Math.min(...visibleEntries.map((entry) => Number(entry.turn))) : Infinity;
				const candidate = [...ordered].reverse().find((entry) => {
					if (Number(entry.turn) >= firstVisibleTurn) return false;
					return !prompts.some((node) => promptMatchesHistoryEntry(node, entry));
				}) || (!visibleEntries.length ? [...ordered].reverse().find((entry) => !prompts.some((node) => promptMatchesHistoryEntry(node, entry))) : null);
				if (!candidate) return null;
				const key = history.sessionId + ":" + candidate.turn + ":" + candidate.seq + ":" + normalizedPromptIdentity(candidate.prompt);
				if (!history.boundaryPreviewNode || history.boundaryPreviewKey !== key) {
					history.boundaryPreviewNode = createHistoryPreview(candidate);
					history.boundaryPreviewKey = key;
				}
				history.previewTarget = candidate;
				return history.boundaryPreviewNode;
			};
			const historyPreviewSource = (target, root) => {
				if (!target) return null;
				const scrollRoot = root || conversationScrollRoot();
				const top = scrollRoot && typeof scrollRoot.getBoundingClientRect === "function"
					? Number(scrollRoot.getBoundingClientRect().top) || 0
					: 0;
				// DSH's rail metadata is more stable than the message DOM, but it can point at a
				// mounted prompt whose node has no data-chat-turn. Match by turn first and by the
				// normalized prompt text as a fallback so a visible bubble cannot be mirrored above itself.
				const matchingPrompt = promptNodes().find((node) => promptMatchesHistoryEntry(node, target));
				if (matchingPrompt) {
					// A matching bubble that has re-entered the conversation viewport owns the display;
					// only its fully scrolled-past state may be represented by the detached mirror.
					if (!promptScrolledPast(matchingPrompt, top)) return null;
					return matchingPrompt;
				}
				return createHistoryPreview(target);
			};
			// Lets a settled action confirmation rebuild the card to drop its ✓ again.
			promptOverlayRefresh = () => schedule();
			// Expiry and pointer-leave repaint the buttons that are already on screen.
			// Scheduling a card rebuild here restarts the strip entrance and the capsule flashes.
			promptActionRepaint = (options) => {
				const toolbar = state.toolbar;
				if (!toolbar || typeof toolbar.querySelectorAll !== "function") return;
				const buttons = toolbar.querySelectorAll("[" + PROMPT_OVERLAY_ACTION_ATTR + "]");
				const hint = typeof toolbar.getAttribute === "function" ? (toolbar.getAttribute(PROMPT_OVERLAY_HINT_ATTR) || "") : "";
				let hintReplacement = "";
				for (const button of buttons) {
					const signature = button.getAttribute(PROMPT_OVERLAY_ACTION_KEY_ATTR) || "";
					const label = button.getAttribute("aria-label") || "";
					const confirmLabel = isCopyOperation(label) ? t("bridge.overlay_copied") : "";
					const wasDone = button.getAttribute(PROMPT_OVERLAY_ACTION_DONE_ATTR) || "";
					if (signature && confirmLabel && promptActionConfirmed(signature)) {
						button.setAttribute(PROMPT_OVERLAY_ACTION_DONE_ATTR, confirmLabel);
						setActionGlyph(button, { path: PROMPT_OVERLAY_ICON_CHECK, text: "✓" });
						continue;
					}
					if (typeof button.removeAttribute === "function") button.removeAttribute(PROMPT_OVERLAY_ACTION_DONE_ATTR);
					setActionGlyph(button, actionGlyph(label));
					if (hint && wasDone && hint === wasDone) hintReplacement = label;
				}
				if (typeof toolbar.removeAttribute !== "function") return;
				if (options && options.clearHint) {
					toolbar.removeAttribute(PROMPT_OVERLAY_HINT_ATTR);
					return;
				}
				if (!hint) return;
				if (hintReplacement) {
					toolbar.setAttribute(PROMPT_OVERLAY_HINT_ATTR, hintReplacement);
					return;
				}
				let live = false;
				for (const button of buttons) {
					const shown = button.getAttribute(PROMPT_OVERLAY_ACTION_DONE_ATTR) || button.getAttribute("aria-label") || "";
					if (shown === hint) live = true;
				}
				if (!live) toolbar.removeAttribute(PROMPT_OVERLAY_HINT_ATTR);
			};
			const syncOverlay = () => {
				if (state.syncing) {
					state.pending = true;
					return;
				}
				state.syncing = true;
				try {
					writeCSS();
					if (!enabled) {
						setStickyPrompt(null, null, state);
						return;
					}
					const root = conversationScrollRoot();
					if (!root && !state.source) {
						observeLayout();
						return;
					}
					syncHistoryBinding();
					const historyTargetInfo = state.awaitingSessionSync ? null : syncOfficialHistoryPreview();
					const historyTarget = historyTargetInfo?.entry || null;
					const historyExplicit = historyTargetInfo?.explicit === true;
					updateHistoryState();
					const rootRect = root && typeof root.getBoundingClientRect === "function" ? root.getBoundingClientRect() : null;
					const boundaryTop = rootRect ? Number(rootRect.top) || 0 : 0;
					const boundaryLeft = rootRect ? Number(rootRect.left) || 0 : 0;
					const boundaryWidth = Number(root?.clientWidth) || (rootRect ? Math.max(0, Number(rootRect.right) - boundaryLeft) : 0);
					const boundaryFloor = rootRect && Number(rootRect.bottom) > boundaryTop ? Number(rootRect.bottom) : boundaryTop;
					// Probe the native boundary before choosing a candidate. This is deliberately cheaper than
					// computeOverlayMetrics(): a full metrics pass is not needed to decide whether DSH's
					// own load-older control is currently in the conversation lane.
					const encounterOlder = Boolean(root && rootRect && isOfficialLoadOlderEncountered(root, rootRect, boundaryLeft, boundaryWidth, boundaryTop, boundaryFloor));
					const protectedPrompt = promptNodes().some((node) => {
						const rect = node?.getBoundingClientRect?.();
						return rect && Number(rect.top) < boundaryTop + PROMPT_OVERLAY_TOP_PROTECTION_PX
							&& Number(rect.bottom) > boundaryTop + PROMPT_OVERLAY_EPSILON;
					});
					// 被动轮次高亮（aria-current）与普通粘性卡片一样遵守 56px 顶部保护带退让，
					// 仅当用户主动悬停/聚焦轮次预览 tooltip（explicit）时才允许立即展示目标轮次。
					const historySource = (!protectedPrompt || historyExplicit) ? historyPreviewSource(historyTarget, root) : null;
					const stickyCandidate = acceptFreshSessionPrompt(pickStickyPrompt(root));
					const boundarySource = !state.awaitingSessionSync && !protectedPrompt && !historyTarget && !historySource && !stickyCandidate && encounterOlder
						? historyBoundaryFallback(root)
						: null;
					const rawCandidate = historySource || stickyCandidate || boundarySource;
					const topEdge = boundaryTop;
					// Mutual exclusion: if candidate is a loaded DOM prompt in the chat, it must only
					// appear as a sticky overlay when it has scrolled past the top of the viewport.
					// When the prompt bubble is still in the chat view, the overlay must yield.
					const candidate = rawCandidate && rawCandidate.hasAttribute?.("data-dsh-desktop-history-preview")
						? rawCandidate
						: (rawCandidate && !promptScrolledPast(rawCandidate, topEdge) ? null : rawCandidate);
					setStickyPrompt(candidate, candidate ? root : null, state);
					observeLayout();
				} finally {
					state.syncing = false;
					if (state.pending) {
						state.pending = false;
						schedule();
					}
				}
			};
			const schedule = () => {
				if (typeof requestAnimationFrame === "function") {
					if (frame) return;
					frame = requestAnimationFrame(() => {
						frame = 0;
						syncOverlay();
					});
					return;
				}
				syncOverlay();
			};
			const applyEnabled = (value) => {
				enabled = value !== false;
				setHoverMessageActionsAttr(enabled);
				writeCSS();
				if (enabled) schedule();
				else { setStickyPrompt(null, null, state); observeLayout(); }
			};
			applyEnabled(enabled);
			const onSettingChange = (event) => applyEnabled(event.detail !== false);
			const onSessionChange = (event) => invalidateForSession(event?.detail);
			const onOfficialPreview = (event) => {
				const target = event?.target;
				// Pointer/focus changes inside our detached card are not official rail preview changes.
				// Re-running selection there can swap the source under the pointer and restart the
				// toolbar reveal animation, which appears as copy/time flicker on first hover.
				if (state.host && target && (target === state.host || state.host.contains?.(target))) return;
				// Pointer events are noisy around the animated capsule: entering the native load-older
				// action must not be mistaken for hovering DSH's official history preview. Only let
				// pointerover/pointermove from an official history control refresh selection; focus events
				// still handle keyboard entry into the control and tooltip itself.
				if ((event?.type === "pointerover" || event?.type === "pointermove") && target) {
					const control = typeof target.closest === "function"
						? target.closest("button, [role='button'], [role='tooltip']")
						: null;
					const official = control && (
						previewAttr(control, "aria-current") === "true"
						|| Boolean(previewAttr(control, "aria-describedby"))
						|| previewAttr(control, "role") === "tooltip"
					);
					if (!official) return;
				}
				schedule();
			};
			const onScroll = () => schedule();
			if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
				window.addEventListener(HOVER_MESSAGE_ACTIONS_EVENT, onSettingChange);
				window.addEventListener(ACTIVE_SESSION_EVENT, onSessionChange);
				window.addEventListener("pointerover", onOfficialPreview, true);
				window.addEventListener("pointermove", onOfficialPreview, true);
				window.addEventListener("focusin", onOfficialPreview, true);
				window.addEventListener("focusout", onOfficialPreview, true);
				window.addEventListener("scroll", onScroll, true);
				window.addEventListener("resize", onScroll);
			}
			let observer = null;
			if (typeof MutationObserver === "function" && document.documentElement) {
				observer = new MutationObserver((records) => {
					let relevant = false;
					for (const record of records || []) {
						const target = record && record.target;
						if (!target || (state.host && (target === state.host || (state.host.contains && state.host.contains(target))))) continue;
						if (typeof target.closest === "function" && target.closest("[data-shortcut-modal], [data-slot='sidebar']")) continue;
						// Prompt previews are assembled in detached subtrees before the host is mounted.
						// Browser MutationObserver delivery is asynchronous, but the replay harness and some
						// WebView shims can invoke callbacks during appendChild; do not schedule a re-entrant
						// frame for a node that is not connected to the document yet.
						let connected = target === document.documentElement || target === document.body;
						for (let current = target, depth = 0; !connected && current && depth < 64; depth += 1, current = current.parentNode) {
							connected = current === document.documentElement;
						}
						if (!connected) continue;
						relevant = true;
						if (state.source && (target === state.source || (state.source.contains && state.source.contains(target)) || hasPromptRelation(target, state.source))) state.needsRefresh = true;
					}
					if (relevant) schedule();
				});
				observer.observe(document.documentElement, {
					childList: true,
					subtree: true,
					characterData: true,
					attributes: true,
					attributeFilter: [
						"data-chat-flow-kind", "data-chat-flow-key", "data-chat-turn", "data-message-key", "data-session-id",
						"data-attachment", "data-filename", "data-file-name", "data-file-path", "data-mime",
						"title", "alt", "src", "aria-label", "aria-describedby", "aria-current", "role", "hidden", "aria-hidden",
						// ConversationWidthControls writes --dsh-chat-user-width on the content host while dragging.
						"style", "data-width-handle", "data-dragging"
					]
				});
			}
			let resizeObserver = null;
            let resizeTargets = new Set();
			observeLayout = () => {
				if (typeof ResizeObserver !== "function") return;
				const root = conversationScrollRoot();
                const targets = new Set(enabled ? [root, root?.parentElement, state.source, state.host, state.widthTarget, ...(state.widthObserve || [])].filter(Boolean) : []);
                // Re-observing sends another initial notification in real browsers. Keep the
                // subscriptions stable so a settled resize does not turn into an endless RAF loop.
                if (targets.size === resizeTargets.size && [...targets].every((node) => resizeTargets.has(node))) return;
				if (!resizeObserver) resizeObserver = new ResizeObserver(() => schedule());
				try { resizeObserver.disconnect(); } catch {}
                resizeTargets = targets;
                for (const node of targets) resizeObserver.observe(node, { box: "border-box" });
			};
			observeLayout();
			return () => {
				if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
					window.removeEventListener(HOVER_MESSAGE_ACTIONS_EVENT, onSettingChange);
					window.removeEventListener(ACTIVE_SESSION_EVENT, onSessionChange);
					window.removeEventListener("pointerover", onOfficialPreview, true);
					window.removeEventListener("pointermove", onOfficialPreview, true);
					window.removeEventListener("focusin", onOfficialPreview, true);
					window.removeEventListener("focusout", onOfficialPreview, true);
					window.removeEventListener("scroll", onScroll, true);
					window.removeEventListener("resize", onScroll);
				}
				stopHistoryBinding();
				if (observer) observer.disconnect();
				if (resizeObserver) { try { resizeObserver.disconnect(); } catch {} }
				if (frame && typeof cancelAnimationFrame === "function") cancelAnimationFrame(frame);
				removeOverlayHost(state);
				setHoverMessageActionsAttr(false);
				if (style && style.parentNode && typeof style.parentNode.removeChild === "function") style.parentNode.removeChild(style);
			};
		}
		const CHAT_CONTENT_VISIBILITY_GLOBAL = "__DSH_DESKTOP_CHAT_CONTENT_VISIBILITY__";
		const CHAT_CONTENT_VISIBILITY_EVENT = "dsh-desktop-chat-content-visibility";
		const CHAT_CONTENT_VISIBILITY_ATTR = "data-dsh-desktop-chat-cv";
		const CHAT_CONTENT_VISIBILITY_STYLE_ID = "deepseek-harness-desktop-chat-content-visibility";
		if (typeof window !== "undefined" && typeof window[CHAT_CONTENT_VISIBILITY_GLOBAL] !== "boolean") {
			window[CHAT_CONTENT_VISIBILITY_GLOBAL] = true;
		}
		let chatContentVisibilityPublished = false;
		function publishChatContentVisibility(value) {
			if (typeof value?.chatContentVisibility !== "boolean" || typeof window === "undefined") return;
			const enabled = value.chatContentVisibility;
			if (chatContentVisibilityPublished && window[CHAT_CONTENT_VISIBILITY_GLOBAL] === enabled) return;
			chatContentVisibilityPublished = true;
			window[CHAT_CONTENT_VISIBILITY_GLOBAL] = enabled;
			if (typeof window.dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
			window.dispatchEvent(new CustomEvent(CHAT_CONTENT_VISIBILITY_EVENT, { detail: enabled }));
		}
		// 避免 content-visibility:auto 影响 DSH 原生行为：
		// 1. 排除 [hidden]（含 hidden="until-found"，浏览器 UA 靠 content-visibility:hidden 隐藏）、
		//    [data-turn-process-hidden]、折叠动画节点 [data-chat-motion] 与空节点，防止折叠过程节点重新露出或被撑出 80px 高度；
		// 2. 排除 ChatGroupSeat 内部嵌套的二级 [data-chat-flow-key]（避免干扰 useProcessScroll 高度测量），
		//    并在节点 :hover / :focus-within 时恢复 content-visibility:visible，解除 contain:paint 对底部操作栏
		//    .hWmORq_actions / .TS9iAW_actions 左侧 margin-left:-6px 悬停圆角背景与焦点环的裁剪；
		// 3. 将 .md-table-wide 约束回 100% 容器宽度并改用 overflow-x:auto，解决宽表格被 contain:paint 裁剪、
		//    滚动条不出现/拉不到最右以及拉宽时不自适应的问题。
		function chatContentVisibilityCSS() {
			const root = "html[" + CHAT_CONTENT_VISIBILITY_ATTR + "]";
			return [
				root + " [data-chat-flow-key]:not([hidden]):not([data-turn-process-hidden]):not([data-chat-motion]):not(:empty):not(:has(>[data-slot=\"conversation.chat.node\"]:empty)){content-visibility:auto;contain-intrinsic-size:auto 80px;}",
				root + " [data-chat-flow-key] [data-chat-flow-key]," + root + " [data-chat-flow-key]:is(:hover,:focus-within){content-visibility:visible;contain-intrinsic-size:none;}",
				".md-table-wide,.md-table-wide:hover,.md-table-wide:focus-visible{box-sizing:border-box !important;width:100% !important;max-width:100% !important;margin-left:0 !important;padding-left:0 !important;padding-bottom:0 !important;overflow-x:auto !important;}",
				".md-table-wide>table{min-width:100%;}"
			].join("");
		}
		function setChatContentVisibilityAttr(enabled) {
			const root = typeof document === "undefined" ? null : document.documentElement;
			if (!root || typeof root.setAttribute !== "function") return;
			if (enabled) root.setAttribute(CHAT_CONTENT_VISIBILITY_ATTR, "");
			else if (typeof root.removeAttribute === "function") root.removeAttribute(CHAT_CONTENT_VISIBILITY_ATTR);
		}
		function installChatContentVisibility() {
			if (typeof document === "undefined") return () => {};
			let style = typeof document.querySelector === "function"
				? document.querySelector('style[data-plugin-css="' + CHAT_CONTENT_VISIBILITY_STYLE_ID + '"]')
				: null;
			if (!style && typeof document.createElement === "function") {
				style = document.createElement("style");
				style.dataset.plugin = STYLE_ID;
				style.dataset.pluginCss = CHAT_CONTENT_VISIBILITY_STYLE_ID;
				if (document.head && typeof document.head.appendChild === "function") document.head.appendChild(style);
			}
			const writeCSS = () => {
				if (!style) return;
				const css = chatContentVisibilityCSS();
				if (style.textContent !== css) style.textContent = css;
			};
			const applyEnabled = (enabled) => {
				setChatContentVisibilityAttr(enabled !== false);
				writeCSS();
			};
			applyEnabled(typeof window === "undefined" ? true : window[CHAT_CONTENT_VISIBILITY_GLOBAL] !== false);
			const onSettingChange = (event) => applyEnabled(event.detail !== false);
			if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
				window.addEventListener(CHAT_CONTENT_VISIBILITY_EVENT, onSettingChange);
			}
			return () => {
				if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
					window.removeEventListener(CHAT_CONTENT_VISIBILITY_EVENT, onSettingChange);
				}
				setChatContentVisibilityAttr(false);
				if (style && style.parentNode && typeof style.parentNode.removeChild === "function") {
					style.parentNode.removeChild(style);
				}
			};
		}

		function installStyle() {
			if (typeof document === "undefined") return;
			let style = document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`);
			if (!style) {
				style = document.createElement("style");
				style.dataset.plugin = STYLE_ID;
				style.dataset.pluginCss = STYLE_ID;
				document.head.appendChild(style);
			}
			style.textContent = `
				.dshDesktopBridge {
					color: var(--dsw-alias-label-primary);
					flex-direction: column;
					gap: 12px;
					width: 100%;
					max-width: 760px;
					display: flex;
				}
				.dshDesktopBridgeCard {
					border: .5px solid var(--dsw-alias-border-l4);
					background: var(--dsw-alias-bg-layer-3);
					border-radius: 16px;
					padding: 4px 16px 8px;
					min-width: 0;
				}
				.dshDesktopBridgeCardTitle {
					color: var(--dsw-alias-label-primary);
					font-size: 15px;
					font-weight: 700;
					line-height: 22px;
					letter-spacing: 0.01em;
					padding: 14px 0 6px;
				}
				.dshDesktopBridgeCard > .dshDesktopBridgeRow:last-child,
				.dshDesktopBridgeCard > .dshDesktopBridgeStack:last-child {
					border-bottom: none;
				}
				.dshDesktopBridgeRow {
					border-bottom: .5px solid var(--dsw-alias-border-l2);
					align-items: center;
					gap: 8px;
					padding: 16px 0;
					display: flex;
					min-width: 0;
				}
				.dshDesktopBridgeStack {
					border-bottom: .5px solid var(--dsw-alias-border-l2);
					flex-direction: column;
					gap: 12px;
					padding: 16px 0;
					display: flex;
					min-width: 0;
				}
				.dshDesktopBridgeStackMain {
					align-items: center;
					gap: 8px;
					display: flex;
					min-width: 0;
				}
				.dshDesktopBridgeRowText {
					flex-direction: column;
					flex: 1;
					gap: 4px;
					min-width: 0;
					padding-right: 48px;
					display: flex;
				}
				.dshDesktopBridgeTitle {
					color: var(--dsw-alias-label-primary);
					font-size: 14px;
					font-weight: 400;
					line-height: 22px;
				}
				.dshDesktopBridgeDesc {
					color: var(--dsw-alias-label-tertiary);
					font-size: 12px;
					font-weight: 400;
					line-height: 18px;
				}
				.dshDesktopBridgeControl {
					align-items: center;
					gap: 8px;
					display: inline-flex;
					flex: none;
					min-width: 0;
				}
				.dshDesktopBridgeStatus {
					align-items: center;
					gap: 8px;
					display: inline-flex;
					color: var(--dsw-alias-label-primary);
					font-size: 14px;
					font-weight: 400;
					line-height: 22px;
					white-space: nowrap;
				}
				.dshDesktopBridgeDot {
					width: 8px;
					height: 8px;
					border-radius: 50%;
					background: var(--dsw-alias-label-tertiary);
					flex: 0 0 auto;
				}
				.dshDesktopBridgeDot[data-state="running"],
				.dshDesktopBridgeDot[data-link="connected"] {
					background: var(--dsw-alias-state-success-primary, #18a058);
				}
				.dshDesktopBridgeDot[data-state="starting"],
				.dshDesktopBridgeDot[data-state="stopping"],
				.dshDesktopBridgeDot[data-link="reconnecting"] {
					background: var(--dsw-alias-state-warn-primary, #d99000);
				}
				.dshDesktopBridgeDot[data-state="failed"],
				.dshDesktopBridgeDot[data-link="desktop-not-running"] {
					background: var(--dsw-alias-state-error-primary, #dc4446);
				}
				.dshDesktopBridgeSelector,
				.dshDesktopBridgeActions button,
				.dshDesktopBridgePathRow button,
				.dshDesktopBridgeControl select {
					box-sizing: border-box;
					background: var(--dsw-alias-bg-module-platform);
					height: 36px;
					font: inherit;
					color: var(--dsw-alias-label-primary);
					cursor: pointer;
					border: none;
					border-radius: 18px;
					align-items: center;
					gap: 12px;
					padding: 0 14px;
					font-size: 14px;
					line-height: 22px;
					display: inline-flex;
				}
				.dshDesktopBridgeSelector:hover:not(:disabled),
				.dshDesktopBridgeActions button:hover:not(:disabled),
				.dshDesktopBridgePathRow button:hover:not(:disabled),
				.dshDesktopBridgeControl select:hover:not(:disabled) {
					background: var(--dsw-alias-interactive-bg-hover);
				}
				.dshDesktopBridgeSelector:disabled,
				.dshDesktopBridgeActions button:disabled,
				.dshDesktopBridgePathRow button:disabled,
				.dshDesktopBridgeControl select:disabled {
					cursor: default;
					opacity: .4;
				}
				.dshDesktopBridgeSelector:focus-visible,
				.dshDesktopBridgeActions button:focus-visible,
				.dshDesktopBridgePathRow button:focus-visible,
				.dshDesktopBridgeControl select:focus-visible,
				.dshDesktopBridgeInput:focus-visible {
					outline: 2px solid var(--dsw-alias-brand-primary);
					outline-offset: 1px;
				}
				.dshDesktopBridgePrimary {
					background: var(--dsw-alias-label-primary) !important;
					color: var(--dsw-alias-bg-layer-3) !important;
				}
				.dshDesktopBridgePrimary:hover:not(:disabled) {
					background: var(--dsw-alias-label-primary) !important;
					color: var(--dsw-alias-bg-layer-3) !important;
					opacity: .92;
				}
				.dshDesktopBridgeActions {
					display: flex;
					flex-wrap: wrap;
					align-items: center;
					gap: 8px;
					min-width: 0;
				}
				.dshDesktopBridgeRow:has(.dshDesktopBridgePathRow) .dshDesktopBridgeRowText {
					flex: 0 1 auto;
					padding-right: 16px;
				}
				.dshDesktopBridgeRow:has(.dshDesktopBridgeActions) .dshDesktopBridgeRowText {
					flex: 0 1 auto;
					padding-right: 16px;
				}
				.dshDesktopNotificationSettings { padding-block-end: 16px; }
				.dshDesktopNotificationSettings .dshDesktopBridgeCardTitle { margin: 0; }
				.dshDesktopNotificationSettings .dshDesktopBridgeRowText { padding-inline: 0 8px; overflow-wrap: anywhere; }
				.dshDesktopNotificationSettings label:has(+ :enabled) { cursor: pointer; }
				.dshDesktopNotificationStatus { flex-wrap: wrap; gap: 8px 16px; }
				.dshDesktopNotificationStatus.dshDesktopBridgeRow .dshDesktopBridgeRowText { flex: 1 1 160px; padding-inline: 0; }
				.dshDesktopNotificationStatus .dshDesktopBridgeActions { margin-inline-start: auto; justify-content: flex-end; }
				.dshDesktopNotificationStatus .dshDesktopBridgeSelector { min-height: 36px; height: auto; max-width: 100%; padding-block: 6px; overflow-wrap: anywhere; text-align: start; }
				.dshDesktopNotificationError { color: var(--dsw-alias-state-error-primary); }
				.dshDesktopBridgePathRow {
					display: flex;
					align-items: center;
					gap: 8px;
					flex: 1;
					min-width: 0;
					max-width: 100%;
				}
				.dshDesktopBridgeInput {
					box-sizing: border-box;
					flex: 1;
					min-width: 0;
					height: 36px;
					font: inherit;
					font-size: 14px;
					line-height: 22px;
					color: var(--dsw-alias-label-primary);
					background: var(--dsw-alias-bg-module-platform);
					border: none;
					border-radius: 18px;
					padding: 0 14px;
				}
				.dshDesktopBridgeInput:disabled {
					color: var(--dsw-alias-label-tertiary);
					cursor: default;
				}
				.dshDesktopBridgeControl select {
					appearance: none;
					-webkit-appearance: none;
					max-width: 220px;
					padding-right: 28px;
					background-image: linear-gradient(45deg, transparent 50%, var(--dsw-alias-label-secondary) 50%), linear-gradient(135deg, var(--dsw-alias-label-secondary) 50%, transparent 50%);
					background-position: calc(100% - 16px) calc(50% - 2px), calc(100% - 11px) calc(50% - 2px);
					background-size: 5px 5px, 5px 5px;
					background-repeat: no-repeat;
				}
				/* One setting on two lines: the outer row owns the bottom divider only, so the two
				   lines never get a rule between them. */
				.dshDesktopBridgeRowStacked { flex-direction: column !important; align-items: stretch !important; gap: 0 !important; padding: 0 !important; }
				.dshDesktopBridgeRowStacked > .dshDesktopBridgeRow { border-bottom: none !important; padding: 16px 0 0 !important; }
				.dshDesktopBridgeRowStacked > .dshDesktopBridgeRow:last-child { padding-bottom: 16px !important; }
				.dshDesktopBridgeNumber { width: 66px !important; padding: 5px 8px !important; border: .5px solid color-mix(in srgb, var(--dsw-alias-border-l2, rgba(127,127,127,.3)) 92%, transparent) !important; border-radius: 8px !important; background: var(--dsw-alias-bg-layer-2, Canvas) !important; color: var(--dsw-alias-text-primary, inherit) !important; font-size: .82rem !important; font-variant-numeric: tabular-nums !important; text-align: center !important; }
				.dshDesktopBridgeNumber:disabled { opacity: .5 !important; cursor: not-allowed !important; }
				.dshDesktopBridgeToggle {
					appearance: none;
					-webkit-appearance: none;
					box-sizing: border-box;
					margin: 0;
					width: 36px;
					height: 20px;
					border: none;
					border-radius: 999px;
					background: var(--dsw-alias-border-l3, rgba(120, 120, 128, .32));
					position: relative;
					flex: none;
					cursor: pointer;
					transition: background-color .15s ease;
				}
				.dshDesktopBridgeToggle::before {
					content: "";
					position: absolute;
					top: 2px;
					left: 2px;
					width: 16px;
					height: 16px;
					border-radius: 50%;
					background: var(--dsw-alias-switch-thumb, #fff);
					box-shadow: 0 1px 2px rgba(0, 0, 0, .2);
					transition: transform .15s ease, background-color .15s ease;
				}
				.dshDesktopBridgeToggle:checked {
					background: var(--dsw-alias-brand-primary, var(--dsw-alias-label-primary, #111));
				}
				.dshDesktopBridgeToggle:checked::before {
					background: var(--dsw-alias-label-primary-foreground, #fff);
					transform: translateX(16px);
				}
				.dshDesktopBridgeToggle:disabled {
					cursor: default;
					opacity: .4;
				}
				.dshDesktopBridgeToggle:focus-visible {
					outline: 2px solid var(--dsw-alias-brand-primary);
					outline-offset: 2px;
				}
				.dshDesktopBridgeAppearanceGroup {
					border-bottom: .5px solid var(--dsw-alias-border-l2);
					flex-direction: column;
					gap: 8px;
					padding: 16px 0;
					display: flex;
				}
				.dshDesktopBridgeAppearanceTitle {
					color: var(--dsw-alias-label-primary);
					font-size: 14px;
					font-weight: 400;
					line-height: 22px;
				}
				.dshDesktopBridgeAppearanceCubeRow {
					flex-wrap: wrap;
					align-items: stretch;
					gap: 8px;
					display: flex;
				}
				.dshDesktopBridgeThemeCube {
					box-sizing: border-box;
					border: .5px solid var(--dsw-alias-border-l4);
					border-radius: var(--dsw-radius-xl, 20px);
					font: inherit;
					color: var(--dsw-alias-label-primary);
					cursor: pointer;
					background: 0 0;
					flex-direction: column;
					flex: 1 1 120px;
					justify-content: center;
					align-items: center;
					gap: 4px;
					padding: 20px 16px;
					font-size: 14px;
					line-height: 22px;
					display: flex;
					transition: background-color .15s ease, border-color .15s ease;
				}
				.dshDesktopBridgeThemeCube:hover {
					background: var(--dsw-alias-interactive-bg-hover);
				}
				.dshDesktopBridgeThemeCube:focus-visible {
					outline: 2px solid var(--dsw-alias-brand-primary);
					outline-offset: 2px;
				}
				.dshDesktopBridgeThemeCube.is-selected,
				.dshDesktopBridgeThemeCube.is-selected:hover {
					background: var(--dsw-alias-bg-module-platform);
					border-color: var(--dsw-static-neutral-bluish-400, var(--dsw-alias-border-l4));
				}
				body[data-dsh-desktop-theme="idea-dark"] div:has(> [data-slot="sidebar"]) {
					background: var(--dsw-specific-sidebar-fill) !important;
				}
				body[data-dsh-desktop-theme="idea-dark"] .dshDesktopBridgePrimary {
					background: var(--dsw-alias-button-primary-fill) !important;
					color: var(--dsw-alias-label-primary-foreground) !important;
				}
				body[data-dsh-desktop-theme="idea-dark"] .dshDesktopBridgePrimary:hover:not(:disabled) {
					background: var(--dsw-alias-button-primary-hover) !important;
					color: var(--dsw-alias-label-primary-foreground) !important;
					opacity: 1;
				}
				.dshDesktopBridgePillSelect {
					position: relative;
					flex: none;
					max-width: 100%;
				}
				.dshDesktopBridgePillTrigger {
					box-sizing: border-box;
					appearance: none;
					-webkit-appearance: none;
					align-items: center;
					gap: 8px;
					height: 36px;
					max-width: 260px;
					padding: 0 12px 0 14px;
					border: none;
					border-radius: 18px;
					background: var(--dsw-alias-bg-module-platform);
					color: var(--dsw-alias-label-primary);
					font: inherit;
					font-size: 14px;
					line-height: 22px;
					cursor: pointer;
					display: inline-flex;
					white-space: nowrap;
				}
				.dshDesktopBridgePillTrigger:hover:not(:disabled) {
					background: var(--dsw-alias-interactive-bg-hover);
				}
				.dshDesktopBridgePillTrigger:disabled {
					cursor: default;
					opacity: .4;
				}
				.dshDesktopBridgePillTrigger:focus-visible {
					outline: 2px solid var(--dsw-alias-brand-primary);
					outline-offset: 1px;
				}
				.dshDesktopBridgePillLabel {
					overflow: hidden;
					text-overflow: ellipsis;
				}
				.dshDesktopBridgePillChevron {
					flex: none;
					display: block;
					width: 14px;
					height: 14px;
					color: var(--dsw-alias-label-secondary);
					transition: transform .15s ease;
				}
				.dshDesktopBridgePillChevron[data-open="true"] {
					transform: rotate(180deg);
				}
				.dshDesktopBridgeInlineKbd {
					display: inline-block;
					font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
					font-size: 12px;
					font-style: normal;
					padding: 0 6px;
					margin: 0 1px;
					border-radius: 6px;
					border: 1px solid var(--dsw-alias-border-subtle, rgba(127,127,127,.28));
					background: var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));
					line-height: 18px;
					vertical-align: 1px;
					white-space: nowrap;
				}
				.dshDesktopBridgePillMenu {
					position: absolute;
					right: 0;
					top: calc(100% + 6px);
					z-index: 50;
					min-width: max(100%, 168px);
					padding: 6px;
					border-radius: 14px;
					background: var(--dsw-alias-bg-layer-3, #fff);
					border: .5px solid var(--dsw-alias-border-l4);
					box-shadow: 0 10px 28px rgba(0, 0, 0, .14);
				}
				.dshDesktopBridgePillOption {
					box-sizing: border-box;
					width: 100%;
					align-items: center;
					justify-content: space-between;
					gap: 16px;
					padding: 10px 12px;
					border: none;
					border-radius: 10px;
					background: transparent;
					color: var(--dsw-alias-label-primary);
					font: inherit;
					font-size: 14px;
					line-height: 22px;
					cursor: pointer;
					display: flex;
					text-align: left;
				}
				.dshDesktopBridgePillOption:hover {
					background: var(--dsw-alias-interactive-bg-hover);
				}
				.dshDesktopBridgePillCheck {
					flex: none;
					font-size: 13px;
					line-height: 1;
				}
				.dshDesktopBridgeMsg {
					margin: 12px 0 0 !important;
					font-size: 12px !important;
					line-height: 18px !important;
				}
				.dshDesktopBridgeError {
					color: var(--dsw-alias-label-error) !important;
				}
				.dshDesktopBridgeOk {
					color: var(--dsw-alias-label-secondary) !important;
				}
			
				.dshDesktopBridgeCardTitleButton {
					box-sizing: border-box;
					width: 100%;
					margin: 0;
					padding: 14px 0 6px;
					border: none;
					background: transparent;
					color: var(--dsw-alias-label-primary);
					font: inherit;
					font-size: 15px;
					font-weight: 700;
					line-height: 22px;
					letter-spacing: 0.01em;
					display: flex;
					align-items: center;
					justify-content: space-between;
					gap: 8px;
					cursor: pointer;
					text-align: left;
				}
				.dshDesktopBridgeCardTitleButton:hover {
					opacity: .88;
				}
				.dshDesktopBridgeCardTitleButton:focus-visible {
					outline: 2px solid var(--dsw-alias-brand-primary);
					outline-offset: 2px;
					border-radius: 8px;
				}
				.dshDesktopBridgeCardChevron {
					flex: none;
					width: 16px;
					height: 16px;
					color: var(--dsw-alias-label-tertiary);
					transition: transform .15s ease;
				}
				.dshDesktopBridgeCardChevron[data-open="true"] {
					transform: rotate(180deg);
				}
				.dshDesktopBridgeCardBody {
					min-width: 0;
				}
				.dshDesktopBridgeCardBody[hidden] {
					display: none !important;
				}
				.dshDesktopBridgeStatusHeader {
					padding: 8px 0;
					user-select: none;
				}
				.dshDesktopBridgeStatusHeader[aria-expanded="true"] {
					padding: 14px 0 6px;
				}
				.dshDesktopBridgeStatusHeaderLeft {
					display: flex;
					align-items: center;
					gap: 10px;
					min-width: 0;
					flex-wrap: wrap;
				}
				.dshCLIInline, .dshCLICollapsed, .dshCLIReaderHead, .dshCLIControls, .dshCLIReaderFoot {
					display: flex;
					align-items: center;
					flex-wrap: wrap;
					gap: 6px 10px;
					min-width: 0;
				}
				.dshCLICollapsed {
					justify-content: space-between;
					border-top: .5px solid var(--dsw-alias-border-l2);
					padding: 7px 0 2px;
				}
				.dshCLILocal { color: var(--dsw-alias-label-secondary); font-size: 12px; overflow-wrap: anywhere; }
				.dshCLILocal strong { color: var(--dsw-alias-label-primary); margin-inline-start: 6px; font-size: 13px; font-variant-numeric: tabular-nums; }
				.dshCLIInline svg, .dshCLIReader svg, .dshDesktopBridgeCardChevron > svg { display: block; width: 16px; height: 16px; flex: none; }
				.dshCLIEntry, .dshCLIReader button:not(.dshDesktopBridgeSelector) {
					background: transparent;
					border: 0;
					color: inherit;
					font: inherit;
					cursor: pointer;
				}
				.dshCLIInline .dshCLIEntry {
					display: inline-flex;
					align-items: center;
					gap: 5px;
					max-width: 100%;
					min-height: 32px;
					padding: 4px 9px;
					border-radius: 18px;
					background: var(--dsw-alias-bg-module-platform);
					font-size: 12px;
					text-align: start;
					overflow-wrap: anywhere;
				}
				.dshCLIInline .dshCLIEntry[data-available] { color: var(--dsw-alias-label-link); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, var(--dsw-alias-bg-layer-2)); }
				.dshCLIInline .dshCLIEntry:hover, .dshCLIReader button:not(.dshDesktopBridgeSelector):hover { background: var(--dsw-alias-interactive-bg-hover); }
				.dshCLIEntry[aria-expanded=true] svg:last-child { transform: rotate(180deg); }
				.dshCLIEntry:focus-visible, .dshCLIReader :is(button, a, select):focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
				.dshCLIReader { container-type: inline-size; min-width: 0; border: .5px solid var(--dsw-alias-border-l4); border-radius: 13px; background: var(--dsw-alias-bg-layer-2); }
				.dshCLIReaderHead { justify-content: space-between; padding: 10px 12px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
				.dshCLIReaderHead h3 { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 650; margin: 0; }
				.dshCLIReaderHead h3 svg, .dshCLIControls > span { color: var(--dsw-alias-label-secondary); }
				.dshCLIControls { gap: 7px; font-size: 12px; }
				.dshCLITags { display: flex; gap: 2px; padding: 2px; border-radius: 9px; background: var(--dsw-alias-bg-layer-3); border: .5px solid var(--dsw-alias-border-l2); }
				.dshCLIReader .dshCLITags button { min-width: 53px; min-height: 29px; padding: 0 5px; border-radius: 6px; display: flex; align-items: center; justify-content: center; gap: 3px; color: var(--dsw-alias-label-secondary); }
				.dshCLIReader .dshCLITags button[aria-pressed=true] { background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-primary); font-weight: 650; box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l2); }
				.dshCLITags button svg { width: 11px; height: 11px; }
				.dshCLITags button[aria-pressed=false] svg { visibility: hidden; }
				.dshCLIReader button.dshCLIRefresh { display: grid; place-items: center; width: 35px; min-height: 35px; border: .5px solid var(--dsw-alias-border-l4); border-radius: 9px; color: var(--dsw-alias-label-secondary); }
				.dshCLIRefresh[aria-disabled=true] { cursor: default !important; }
				.dshCLIRefresh[data-loading] svg { animation: dshCLISpin .85s linear infinite; }
				@keyframes dshCLISpin { to { transform: rotate(360deg); } }
				@media (prefers-reduced-motion: reduce) { .dshCLIRefresh[data-loading] svg { animation: none; } }
				.dshCLIGrid { display: grid; grid-template-columns: minmax(165px, .44fr) minmax(0, 1fr); }
				.dshCLIRail { padding: 12px 8px 10px 10px; min-width: 0; border-inline-end: .5px solid var(--dsw-alias-border-l2); }
				.dshCLIRailCaption, .dshCLINotes time, .dshCLIFeedback { color: var(--dsw-alias-label-secondary); font-size: 12px; }
				.dshCLIRailCaption { padding: 0 5px 4px; }
				.dshCLIRail ol { margin: 0; padding: 2px; list-style: none; max-height: 252px; overflow: auto; scroll-padding: 4px; }
				.dshCLIRail li { position: relative; }
				.dshCLIRail li:not(:last-child)::before { content: ""; position: absolute; inset-inline-start: 12px; top: 50%; height: 100%; border-inline-start: 1px solid var(--dsw-alias-border-l3); pointer-events: none; }
				.dshCLIReader .dshCLIRail button { position: relative; display: flex; align-items: center; gap: 6px; width: 100%; min-height: 35px; padding: 4px 7px; border-radius: 7px; font-size: 12px; text-align: start; font-variant-numeric: tabular-nums; }
				.dshCLIRail button > span { min-width: 0; overflow-wrap: anywhere; }
				.dshCLIRail button small { margin-inline-start: auto; text-align: end; color: var(--dsw-alias-label-secondary); font-size: 11px; }
				.dshCLIRail button i { flex: 0 0 9px; height: 9px; border: 1px solid var(--dsw-alias-label-secondary); border-radius: 50%; background: var(--dsw-alias-bg-layer-2); }
				.dshCLIRail button[data-installed] i { border-width: 2px; }
				.dshCLIReader .dshCLIRail button[aria-current=true] { color: var(--dsw-alias-label-link); font-weight: 650; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-2)); box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l3); }
				.dshCLIRail button[aria-current=true] i { background: var(--dsw-alias-label-link); border-color: var(--dsw-alias-label-link); }
				.dshCLICompactPicker { display: none; }
				.dshCLINotes { min-width: 0; padding: 13px 15px 14px; overflow-wrap: anywhere; }
				.dshCLINotes header { display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: 4px 10px; }
				.dshCLINotes h4 { font-size: 23px; font-weight: 650; letter-spacing: -.025em; font-variant-numeric: tabular-nums; line-height: 1.25; margin: 0 0 3px; }
				.dshCLINoteBody { margin-top: 9px; max-height: 252px; overflow: auto; font-size: 13px; line-height: 1.6; scroll-padding: 4px; }
				.dshCLINoteBody h5, .dshCLINoteBody p, .dshCLINoteBody ul { margin: 0 0 6px; }
				.dshCLINoteBody h5 { font-size: inherit; font-weight: 650; }
				.dshCLINoteBody ul { padding-inline-start: 17px; }
				.dshCLINoteBody li + li { margin-top: 4px; }
				.dshCLIReader > .dshCLIFeedback { padding: 7px 12px; }
				.dshCLIFeedback .dshCLIExternal, .dshCLIFeedback button { margin-inline-start: 8px; }
				.dshCLIExternal, .dshCLIReader button.dshCLILinkButton { display: inline-flex; align-items: center; gap: 4px; min-height: 31px; font-size: 12px; color: var(--dsw-alias-label-link); text-decoration: none; }
				.dshCLIExternal:hover, .dshCLIReader button.dshCLILinkButton:hover { text-decoration: underline; text-underline-offset: 3px; }
				.dshCLIExternal svg, .dshCLILinkButton svg { width: 13px; height: 13px; }
				.dshCLILinkButton[aria-expanded=true] svg { transform: rotate(90deg); }
				.dshCLIReaderFoot { justify-content: space-between; padding: 5px 12px; border-top: .5px solid var(--dsw-alias-border-l2); }
				.dshCLIReaderFoot > span { color: var(--dsw-alias-label-secondary); display: inline-flex; align-items: center; gap: 6px; font-size: 12px; }
				.dshCLIGuide { padding: 10px 12px; border-top: .5px solid var(--dsw-alias-border-l2); font-size: 13px; }
				.dshCLIGuide p { color: var(--dsw-alias-label-secondary); margin: 5px 0; }
				.dshCLIGuide > div { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px; }
				.dshCLIGuide code { overflow-wrap: anywhere; user-select: all; color: var(--dsw-alias-label-link); }
				@container (max-width: 430px) {
					.dshCLIGrid { grid-template-columns: minmax(0, 1fr); }
					.dshCLIRail { border-inline-end: none; border-bottom: .5px solid var(--dsw-alias-border-l2); padding: 8px 12px; }
					.dshCLIRail ol, .dshCLIRailCaption, .dshCLIControls > span { display: none; }
					.dshCLICompactPicker { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
					.dshCLICompactPicker select { min-width: 0; max-width: 100%; min-height: 34px; border-radius: 7px; padding: 3px 6px; background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary); border: .5px solid var(--dsw-alias-border-l4); font: inherit; }
				}
				@media (pointer: coarse) { .dshCLIInline .dshCLIEntry, .dshCLIReader :is(.dshCLIRail button, .dshCLITags button, button.dshCLIRefresh, button.dshCLILinkButton, select) { min-height: 44px; } }
				.dshDesktopBridgePill {
					display: inline-flex;
					align-items: center;
					gap: 6px;
					padding: 2px 8px;
					background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.04));
					border: .5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.08));
					border-radius: 9999px;
					font-size: 12px;
					font-weight: 500;
					line-height: 18px;
					color: var(--dsw-alias-label-secondary);
					white-space: nowrap;
				}
				.dshDesktopBridgeHeaderAction {
					height: 28px !important;
					padding: 0 12px !important;
					font-size: 13px !important;
					line-height: 26px !important;
				}

				.dshDesktopArchivedSection {
					width: 100%; max-width: 760px; color: var(--dsw-alias-label-primary);
					flex-direction: column; gap: 12px; display: flex;
					/* Settings options pane has padding-top:0; match Desktop Settings card-title inset so search clears the chrome header. */
					box-sizing: border-box; padding-top: 14px;
				}
				.dshDesktopArchivedStatus {
					color: var(--dsw-alias-label-tertiary); margin: 0; font-size: 13px; line-height: 20px;
				}
				.dshDesktopArchivedSearch {
					width: 100%; color: var(--dsw-alias-label-tertiary); align-items: center; display: flex; position: relative;
				}
				.dshDesktopArchivedSearch > svg { pointer-events: none; position: absolute; left: 12px; }
				.dshDesktopArchivedSearch input {
					border: .5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base);
					width: 100%; height: 32px; color: var(--dsw-alias-label-primary); font: inherit;
					border-radius: 8px; padding: 0 12px 0 36px;
				}
				.dshDesktopArchivedBatch {
					display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
					min-height: 36px; margin: 0; padding: 6px 8px;
					border: .5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .08));
					border-radius: 8px; background: var(--dsw-alias-bg-layer-1, rgba(0, 0, 0, .025));
					color: var(--dsw-alias-label-secondary, #5f6368); font-size: 12px;
				}
				.dshDesktopArchivedBatch > label {
					display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
					color: var(--dsw-alias-label-primary, #1f2329); white-space: nowrap;
				}
				.dshDesktopArchivedBatch input[type="checkbox"],
				.dshDesktopArchivedRow input[type="checkbox"] {
					width: 15px; height: 15px; margin: 0; flex: none;
					accent-color: var(--dsw-alias-brand-primary, #3370ff);
				}
				.dshDesktopArchivedList {
					flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; display: flex;
				}
				.dshDesktopArchivedRow {
					border-radius: 8px; align-items: center; gap: 12px; padding: 8px 10px; display: flex;
				}
				.dshDesktopArchivedRow:hover { background: var(--dsw-alias-bg-layer-1); }
				.dshDesktopArchivedIdentity {
					flex-direction: column; flex: 1; gap: 2px; min-width: 0; display: flex;
				}
				.dshDesktopArchivedTitle {
					text-overflow: ellipsis; white-space: nowrap; font-size: 13px; line-height: 20px; overflow: hidden;
				}
				.dshDesktopArchivedMeta {
					color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px;
				}
				.dshDesktopArchivedAction {
					height: 28px; padding: 0 10px; border: .5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));
					border-radius: 7px; background: var(--dsw-alias-bg-base, #fff);
					color: var(--dsw-alias-label-primary, #1f2329); font: inherit; font-size: 12px; cursor: pointer;
					flex: none;
				}
				.dshDesktopArchivedAction:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, .06)); }
				.dshDesktopArchivedAction:disabled { cursor: default; opacity: .45; }
				.dshDesktopArchivedActionDanger { color: var(--dsw-alias-state-error-primary, #c93c42) !important; }
				[data-dsh-archived-batch] {
					display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
					min-height: 36px; margin: 2px 0 8px; padding: 6px 8px;
					border: .5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .08));
					border-radius: 8px; background: var(--dsw-alias-bg-layer-1, rgba(0, 0, 0, .025));
					color: var(--dsw-alias-label-secondary, #5f6368); font-size: 12px;
				}
				[data-dsh-archived-batch] > label {
					display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
					color: var(--dsw-alias-label-primary, #1f2329); white-space: nowrap;
				}
				[data-dsh-archived-batch] input[type="checkbox"] {
					width: 15px; height: 15px; margin: 0; accent-color: var(--dsw-alias-brand-primary, #3370ff);
				}
				[data-dsh-archived-batch-count] { white-space: nowrap; }
				[data-dsh-archived-batch-actions] { display: inline-flex; gap: 6px; margin-left: auto; }
				[data-dsh-archived-batch] button {
					height: 28px; padding: 0 10px; border: .5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));
					border-radius: 7px; background: var(--dsw-alias-bg-base, #fff); color: var(--dsw-alias-label-primary, #1f2329);
					font: inherit; font-size: 12px; cursor: pointer;
				}
				[data-dsh-archived-batch] button:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, .06)); }
				[data-dsh-archived-batch] button:disabled { cursor: default; opacity: .45; }
				[data-dsh-archived-batch-delete] { color: var(--dsw-alias-state-error-primary, #c93c42) !important; }
				[data-dsh-archived-session-select] { flex: none; }
				[data-dsh-archived-batch-progress] {
					position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center; justify-content: center;
					padding: 24px; background: rgba(0, 0, 0, .38);
				}
				[data-dsh-archived-batch-progress-panel] {
					box-sizing: border-box; width: min(460px, 100%); padding: 22px 24px 20px; border-radius: 16px;
					background: var(--dsw-alias-bg-layer-3, #fff); color: var(--dsw-alias-label-primary, #1f2329);
					box-shadow: 0 18px 60px rgba(0, 0, 0, .24);
				}
				[data-dsh-archived-batch-progress-title] { font-size: 16px; font-weight: 650; line-height: 24px; }
				[data-dsh-archived-batch-progress-detail] { margin-top: 10px; color: var(--dsw-alias-label-secondary, #5f6368); font-size: 13px; line-height: 20px; }
				[data-dsh-archived-batch-progress-track] { height: 6px; margin-top: 16px; overflow: hidden; border-radius: 999px; background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, .08)); }
				[data-dsh-archived-batch-progress-bar] { width: 0; height: 100%; border-radius: inherit; background: var(--dsw-alias-brand-primary, #3370ff); transition: width .18s ease; }
				[data-dsh-archived-batch-progress-result] { margin-top: 12px; color: var(--dsw-alias-label-secondary, #5f6368); font-size: 13px; line-height: 20px; white-space: pre-wrap; }
				[data-dsh-archived-batch-progress-close] { display: none; min-width: 72px; height: 34px; margin-top: 18px; padding: 0 14px; border: 0; border-radius: 9px; background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, .06)); color: var(--dsw-alias-label-primary, #1f2329); font: inherit; font-size: 13px; cursor: pointer; }
				[data-dsh-archived-batch-progress][data-dsh-archived-batch-progress-done] [data-dsh-archived-batch-progress-close] { display: block; margin-left: auto; }
				[data-dsh-batch-confirm-neutral] { background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, .06)) !important; color: var(--dsw-alias-label-primary, #1f2329) !important; }
				[data-dsh-delete-session-confirm] {
					position: fixed; inset: 0; z-index: 2147483647;
					display: flex; align-items: center; justify-content: center;
					padding: 24px; background: rgba(0, 0, 0, .38);
				}
				[data-dsh-delete-session-confirm-panel] {
					box-sizing: border-box; width: min(420px, 100%);
					padding: 22px 24px 20px; border-radius: 16px;
					background: var(--dsw-alias-bg-layer-3, #fff);
					color: var(--dsw-alias-label-primary, #1f2329);
					box-shadow: 0 18px 60px rgba(0, 0, 0, .24);
				}
				[data-dsh-delete-session-confirm-title] {
					font-size: 16px; font-weight: 650; line-height: 24px;
				}
				[data-dsh-delete-session-confirm-message] {
					margin-top: 10px; color: var(--dsw-alias-label-secondary, #5f6368);
					font-size: 13px; line-height: 20px;
				}
				[data-dsh-delete-session-confirm-actions] {
					display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px;
				}
				[data-dsh-delete-session-confirm-actions] button {
					min-width: 72px; height: 34px; padding: 0 14px; border-radius: 9px;
					border: 0; font: inherit; font-size: 13px; cursor: pointer;
				}
				[data-dsh-delete-session-confirm-cancel] {
					background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, .06));
					color: var(--dsw-alias-label-primary, #1f2329);
				}
				[data-dsh-delete-session-confirm-submit] {
					background: var(--dsw-alias-state-error-primary, #c93c42); color: #fff;
				}
`;
		}

		function classifyLinkError(error) {
			const code = error?.code || "";
			if (code === "desktop-bridge/desktop-not-running") return "desktop-not-running";
			if (code === "desktop-bridge/unavailable" || code === "desktop-bridge/rejected") return "reconnecting";
			return "reconnecting";
		}

		function PillSelect({ value, options, disabled, onChange }) {
			const [open, setOpen] = react.useState(false);
			const rootRef = react.useRef(null);
			const selected = options.find((item) => item.value === value) || options[0];
			react.useEffect(() => {
				if (!open) return undefined;
				const onPointer = (event) => {
					if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
				};
				const onKey = (event) => {
					if (event.key === "Escape") setOpen(false);
				};
				document.addEventListener("mousedown", onPointer);
				document.addEventListener("keydown", onKey);
				return () => {
					document.removeEventListener("mousedown", onPointer);
					document.removeEventListener("keydown", onKey);
				};
			}, [open]);
			return jsxs("div", {
				className: "dshDesktopBridgePillSelect",
				ref: rootRef,
				children: [
					jsxs("button", {
						type: "button",
						className: "dshDesktopBridgePillTrigger",
						disabled,
						"aria-haspopup": "listbox",
						"aria-expanded": open,
						onClick: () => setOpen((prev) => !prev),
						children: [
							jsx("span", { className: "dshDesktopBridgePillLabel", children: selected?.label || "" }),
							jsx("svg", {
								className: "dshDesktopBridgePillChevron",
								"data-open": open ? "true" : "false",
								viewBox: "0 0 16 16",
								fill: "none",
								"aria-hidden": true,
								children: jsx("path", {
									d: "M4 6.5L8 10.5L12 6.5",
									stroke: "currentColor",
									strokeWidth: "1.5",
									strokeLinecap: "round",
									strokeLinejoin: "round"
								})
							})
						]
					}),
					open
						? jsx("div", {
							className: "dshDesktopBridgePillMenu",
							role: "listbox",
							children: options.map((item) => {
								const active = item.value === value;
								return jsxs("button", {
									type: "button",
									className: "dshDesktopBridgePillOption",
									role: "option",
									"aria-selected": active,
									onClick: () => {
										setOpen(false);
										if (item.value !== value) onChange(item.value);
									},
									children: [
										jsx("span", { children: item.label }),
										active ? jsx("span", { className: "dshDesktopBridgePillCheck", "aria-hidden": true, children: "✓" }) : null
									]
								}, item.value === "" ? "__system__" : item.value);
							})
						})
						: null
				]
			});
		}


		// dshweb maps unknown settings.section ids to IconSettingsOutline16 (same as 通用设置).
		// Swap the nav glyph for 「桌面设置」 to a distinct desktop/monitor outline in the same 16px stroke language.
		// The nav row is located by text, so accept the localized label and the English
		// fallback: the section may have been registered before the catalog loaded.
		const DESKTOP_NAV_LABEL = "Desktop settings";
		const desktopNavLabels = () => {
			const localized = t("tray.open_settings");
			return localized === DESKTOP_NAV_LABEL ? [localized] : [localized, DESKTOP_NAV_LABEL];
		};
		function desktopNavIconSVG(className) {
			const ns = "http://www.w3.org/2000/svg";
			const svg = document.createElementNS(ns, "svg");
			svg.setAttribute("width", "16");
			svg.setAttribute("height", "16");
			svg.setAttribute("viewBox", "0 0 16 16");
			svg.setAttribute("fill", "none");
			svg.setAttribute("aria-hidden", "true");
			// Keep host navIcon class so flex/size match sibling glyphs; draw fuller so optical weight ≈ gear.
			svg.setAttribute("class", [className, "dshDesktopBridgeNavIcon"].filter(Boolean).join(" "));
			const mk = (tag, attrs) => {
				const el = document.createElementNS(ns, tag);
				for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
				return el;
			};
			svg.appendChild(mk("rect", { x: "1.25", y: "1.5", width: "13.5", height: "9.25", rx: "1.75", stroke: "currentColor", "stroke-width": "1.5" }));
			svg.appendChild(mk("path", { d: "M5 14.25h6M8 10.75v3.5", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" }));
			return svg;
		}
		function installDesktopNavIcon() {
			if (typeof document === "undefined") return () => {};
			const paintCandidates = (labels, accepted) => {
				let painted = false;
				for (const el of labels) {
					if (el.children && el.children.length > 4) continue;
					if (!accepted.includes((el.textContent || "").trim())) continue;
					const row = el.closest("button") || el.parentElement;
					if (!row) continue;
					const existing = row.querySelector("svg.dshDesktopBridgeNavIcon");
					if (existing) {
						painted = true;
						continue;
					}
					const oldSvg = row.querySelector("svg");
					if (!oldSvg) continue;
					oldSvg.replaceWith(desktopNavIconSVG(oldSvg.getAttribute("class") || ""));
					painted = true;
				}
				return painted;
			};
			let scheduled = false;
			const paint = () => {
				scheduled = false;
				if (typeof document.querySelector === "function" && document.querySelector("svg.dshDesktopBridgeNavIcon")) {
					return;
				}
				const hasAppRoot = typeof document.getElementById === "function" && Boolean(document.getElementById("root"));
				const settingsContainer = typeof document.querySelector === "function"
					? document.querySelector("[data-shortcut-modal='settings'], [role='dialog'] nav, nav")
					: null;
				// 真实页面中设置弹窗未打开时，直接跳过全文档 DOM 扫描，避免冷启动及对话流期间的高频全树查询。
				if (hasAppRoot && !settingsContainer) return;
				const accepted = desktopNavLabels();
				const buttons = document.querySelectorAll(
					hasAppRoot
						? "[data-shortcut-modal='settings'] button, [role='dialog'] nav button, nav button"
						: "nav button, [data-shortcut-modal='settings'] button, button, [role='button']"
				);
				if (paintCandidates(buttons, accepted)) return;
				if (!hasAppRoot) {
					const fallback = document.querySelectorAll("div, span");
					if (fallback && fallback.length <= 240) {
						paintCandidates(fallback, accepted);
					}
				}
			};
			const schedulePaint = () => {
				if (scheduled) return;
				scheduled = true;
				if (typeof queueMicrotask === "function") queueMicrotask(paint);
				else paint();
			};
			paint();
			const obs = new MutationObserver((records) => {
				if (typeof document.querySelector === "function" && document.querySelector("svg.dshDesktopBridgeNavIcon")) {
					return;
				}
				if (typeof document.getElementById === "function" && document.getElementById("root")) {
					if (typeof document.querySelector === "function" && !document.querySelector("[data-shortcut-modal='settings'], [role='dialog'] nav, nav")) {
						return;
					}
				}
				const isConnected = (node) => {
					if (!node) return false;
					if (node === document.documentElement || node === document.body) return true;
					let current = node;
					for (let depth = 0; current && depth < 64; depth += 1, current = current.parentNode) {
						if (current === document.documentElement) return true;
					}
					return false;
				};
				const relevant = (records || []).some((record) => {
					if (record?.addedNodes && record.addedNodes.length === 0 && record?.removedNodes && record.removedNodes.length === 0) return false;
					const target = record?.target;
					if (!isConnected(target)) return false;
					if (target === document.body) {
						const added = record?.addedNodes;
						if (!added || !added.length) return false;
						for (const node of added) {
							if (node && node.nodeType === 1 && !node.hasAttribute?.(PROMPT_OVERLAY_ATTR)) {
								return true;
							}
						}
						return false;
					}
					return !(target.hasAttribute?.(PROMPT_OVERLAY_ATTR) || target.closest?.("[" + PROMPT_OVERLAY_ATTR + "]"));
				});
				if (relevant) schedulePaint();
			});
			obs.observe(document.documentElement, { childList: true, subtree: true });
			return () => obs.disconnect();
		}


		// 复制会话 ID 使用官方入口，桌面通过官方 contextMenus 服务（兼容旧槽）补充删除会话与选中文本菜单。
		const SESSION_MENU_ITEM_SLOT = "sidebar.workspaces.session.menu.item";
		const DELETE_SESSION_MENU_ORDER = 700;
		const DELETE_SESSION_MENU_LABELS = Object.freeze({ zh: "删除会话", en: "Delete session", de: "Sitzung löschen", fr: "Supprimer la session", es: "Eliminar sesión", ja: "セッションを削除", ko: "세션 삭제", pt: "Excluir sessão" });
		const COPIED_MENU_LABELS = Object.freeze({ zh: "已复制", en: "Copied", de: "Kopiert", fr: "Copié", es: "Copiado", ja: "コピーしました", ko: "복사됨", pt: "Copiado" });
		const DELETE_SESSION_CONFIRM_ATTRIBUTE = "data-dsh-delete-session-confirm";
		const DELETE_SESSION_CONFIRM_PANEL_ATTRIBUTE = "data-dsh-delete-session-confirm-panel";
		const DELETE_SESSION_CONFIRM_TITLE_ATTRIBUTE = "data-dsh-delete-session-confirm-title";
		const DELETE_SESSION_CONFIRM_MESSAGE_ATTRIBUTE = "data-dsh-delete-session-confirm-message";
		const DELETE_SESSION_CONFIRM_ACTIONS_ATTRIBUTE = "data-dsh-delete-session-confirm-actions";
		const DELETE_SESSION_CONFIRM_CANCEL_ATTRIBUTE = "data-dsh-delete-session-confirm-cancel";
		const DELETE_SESSION_CONFIRM_SUBMIT_ATTRIBUTE = "data-dsh-delete-session-confirm-submit";
		let deleteSessionConfirmCloser = null;
		function closeDeleteSessionConfirmation() {
			const close = deleteSessionConfirmCloser;
			if (typeof close === "function") close();
		}
		function requestDeleteSessionConfirmation(message, options = {}) {
			if (typeof document === "undefined" || typeof document.createElement !== "function" || !document.documentElement) return Promise.resolve(false);
			closeDeleteSessionConfirmation();
			return new Promise((resolve) => {
				const host = document.body || document.documentElement;
				const backdrop = document.createElement("div");
				backdrop.setAttribute(DELETE_SESSION_CONFIRM_ATTRIBUTE, "");
				backdrop.setAttribute("role", "presentation");
				const panel = document.createElement("div");
				panel.setAttribute(DELETE_SESSION_CONFIRM_PANEL_ATTRIBUTE, "");
				panel.setAttribute("role", "dialog");
				panel.setAttribute("aria-modal", "true");
				const title = document.createElement("div");
				title.setAttribute(DELETE_SESSION_CONFIRM_TITLE_ATTRIBUTE, "");
				title.textContent = options.title || t("bridge.session_delete_title");
				const body = document.createElement("div");
				body.setAttribute(DELETE_SESSION_CONFIRM_MESSAGE_ATTRIBUTE, "");
				body.textContent = message;
				const actions = document.createElement("div");
				actions.setAttribute(DELETE_SESSION_CONFIRM_ACTIONS_ATTRIBUTE, "");
				const cancel = document.createElement("button");
				cancel.setAttribute("type", "button");
				cancel.setAttribute(DELETE_SESSION_CONFIRM_CANCEL_ATTRIBUTE, "");
				cancel.textContent = options.cancel || t("bridge.session_delete_cancel");
				const submit = document.createElement("button");
				submit.setAttribute("type", "button");
				submit.setAttribute(DELETE_SESSION_CONFIRM_SUBMIT_ATTRIBUTE, "");
				if (options.danger === false) submit.setAttribute("data-dsh-batch-confirm-neutral", "");
				submit.textContent = options.action || t("bridge.session_delete_action");
				let settled = false;
				const finish = (accepted) => {
					if (settled) return;
					settled = true;
					if (typeof window !== "undefined" && typeof window.removeEventListener === "function") window.removeEventListener("keydown", onKeydown);
					if (deleteSessionConfirmCloser === close) deleteSessionConfirmCloser = null;
					if (backdrop.parentElement) backdrop.remove();
					resolve(accepted);
				};
				const close = () => finish(false);
				const onKeydown = (event) => { if (event.key === "Escape") finish(false); };
				deleteSessionConfirmCloser = close;
				cancel.addEventListener("click", () => finish(false));
				submit.addEventListener("click", () => finish(true));
				backdrop.addEventListener("click", (event) => { if (event.target === backdrop) finish(false); });
				if (typeof window !== "undefined" && typeof window.addEventListener === "function") window.addEventListener("keydown", onKeydown);
				if (options.dismissOnly !== true) actions.appendChild(cancel);
				actions.appendChild(submit);
				panel.appendChild(title); panel.appendChild(body); panel.appendChild(actions);
				backdrop.appendChild(panel); host.appendChild(backdrop);
				if (typeof submit.focus === "function") submit.focus();
			});
		}
		function reactFiberFromElement(element) {
			try {
				for (let current = element, depth = 0; current && depth < 8; current = current.parentElement, depth += 1) {
					const key = Object.getOwnPropertyNames(current).find((name) => name.startsWith("__reactFiber$") || name.startsWith("__reactInternalInstance$"));
					if (key) return current[key];
				}
			} catch (_) {
				// React internals are an optional compatibility hint; fail closed.
			}
			return undefined;
		}
		function currentWorkspaceIdForSession(uiWorkspace, sessionId) {
			try {
				const items = uiWorkspace?.workspaces?.list?.getSnapshot?.()?.items;
				if (Array.isArray(items)) {
					return items.find((item) => item?.sessionIds?.includes?.(sessionId))?.workspaceId;
				}
			} catch (_) {}
			return undefined;
		}
		async function releaseOpenSidebarSession(ctx, sessionId) {
			const uiWorkspace = typeof ctx?.get === "function" ? ctx.get("uiWorkspace") : ctx?.uiWorkspace;
			if (uiWorkspace?.mainReference?.sessionId !== sessionId) return;
			if (typeof uiWorkspace.clearMain === "function") uiWorkspace.clearMain();
			else if (typeof uiWorkspace.mainReference?.release === "function") uiWorkspace.mainReference.release();
			const sessions = typeof ctx?.get === "function" ? ctx.get("sessions") : undefined;
			if (typeof sessions?.drainScopeDrops === "function") await sessions.drainScopeDrops();
		}

		function sessionMenuLocaleKey() {
			const code = String(localeCode || "").toLowerCase();
			if (code.startsWith("zh")) return "zh";
			if (code.startsWith("de")) return "de";
			if (code.startsWith("fr")) return "fr";
			if (code.startsWith("es")) return "es";
			if (code.startsWith("ja")) return "ja";
			if (code.startsWith("ko")) return "ko";
			if (code.startsWith("pt")) return "pt";
			return "en";
		}

		function deleteSessionMenuLabel() {
			return DELETE_SESSION_MENU_LABELS[sessionMenuLocaleKey()] || DELETE_SESSION_MENU_LABELS.en;
		}

		function loadSessionMenuPrimitives() {
			try {
				return require("@deepseek-ai/dsh-client-ui-primitives");
			} catch (_) {
				return null;
			}
		}

		async function deleteSessionById(sessionId, ctx) {
			if (!sessionId || !(await requestDeleteSessionConfirmation(t("bridge.session_delete_confirm")))) return false;
			try {
				const uiWorkspace = typeof ctx?.get === "function" ? ctx.get("uiWorkspace") : ctx?.uiWorkspace;
				const isCurrent = uiWorkspace?.mainReference?.sessionId === sessionId;
				const workspaceId = isCurrent ? currentWorkspaceIdForSession(uiWorkspace, sessionId) : undefined;
				if (isCurrent) await releaseOpenSidebarSession(ctx, sessionId);
				const result = await callDesktopRPC(ctx.connection, "deleteSession", { sessionId }, undefined);
				if (!result?.ok) {
					const error = new Error(result?.error?.message || t("bridge.session_delete_failed", ""));
					error.code = result?.error?.code || "desktop-bridge/delete-failed";
					throw error;
				}
				if (isCurrent && typeof uiWorkspace?.startSession === "function") await uiWorkspace.startSession(workspaceId);
				return true;
			} catch (error) {
				const message = t("bridge.session_delete_failed", desktopErrorMessage(error));
				await requestDeleteSessionConfirmation(message, {
					title: t("bridge.session_delete_title"),
					action: t("bridge.session_delete_dismiss"),
					danger: false,
					dismissOnly: true
				});
				return false;
			}
		}

		function useDesktopBooleanFlag(globalName, eventName) {
			const [enabled, setEnabled] = react.useState(() => typeof window === "undefined" || window[globalName] !== false);
			react.useEffect(() => {
				if (typeof window === "undefined" || typeof window.addEventListener !== "function") return undefined;
				const onChange = (event) => setEnabled(event.detail !== false);
				window.addEventListener(eventName, onChange);
				return () => window.removeEventListener(eventName, onChange);
			}, [globalName, eventName]);
			return enabled;
		}

		function resolveContextMenus(scope) {
			if (!scope) return null;
			if (typeof scope.get === "function") {
				try {
					const byGet = scope.get("contextMenus");
					if (byGet && typeof byGet.register === "function") return byGet;
				} catch (_) {}
			}
			try {
				if (scope.contextMenus && typeof scope.contextMenus.register === "function") return scope.contextMenus;
			} catch (_) {}
			return null;
		}

		function createDesktopMenuObservable(eventNames = []) {
			return {
				subscribe(listener) {
					if (typeof listener !== "function") return () => {};
					const offLocale = onLocaleChange(() => listener());
					if (typeof window === "undefined" || typeof window.addEventListener !== "function") {
						return () => offLocale();
					}
					const onEvent = () => listener();
					for (const name of eventNames) window.addEventListener(name, onEvent);
					return () => {
						offLocale();
						for (const name of eventNames) window.removeEventListener(name, onEvent);
					};
				}
			};
		}

		function copiedMenuLabel() {
			return COPIED_MENU_LABELS[sessionMenuLocaleKey()] || COPIED_MENU_LABELS.en;
		}

		function buildDesktopSearchURL(rawQuery) {
			const trimmed = String(rawQuery || "").trim();
			if (!trimmed) return "";
			const clipped = Array.from(trimmed).slice(0, 512).join("");
			return "https://www.google.com/search?q=" + encodeURIComponent(clipped);
		}

		function DesktopMenuTrashIcon() {
			const primitives = loadSessionMenuPrimitives();
			if (typeof primitives?.IconTrashOutlineRegular === "function") {
				return jsx(primitives.IconTrashOutlineRegular, {});
			}
			return jsx("svg", {
				width: 16,
				height: 16,
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: jsx("path", {
					d: "M6 2.5h4M2.75 4h10.5M4.25 4l.5 8.5a1.25 1.25 0 0 0 1.25 1.18h4a1.25 1.25 0 0 0 1.25-1.18L11.75 4M6.75 6.75v4.25M9.25 6.75v4.25",
					stroke: "currentColor",
					strokeWidth: "1.3",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				})
			});
		}

		function DesktopMenuCopyIcon() {
			const primitives = loadSessionMenuPrimitives();
			if (typeof primitives?.IconCopyOutlineRegular === "function") {
				return jsx(primitives.IconCopyOutlineRegular, {});
			}
			return jsx("svg", {
				width: 16,
				height: 16,
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: jsx("path", {
					d: "M5.5 5.5h6.25a1.25 1.25 0 0 1 1.25 1.25v6.25a1.25 1.25 0 0 1-1.25 1.25H5.5a1.25 1.25 0 0 1-1.25-1.25V6.75A1.25 1.25 0 0 1 5.5 5.5Zm-2.5 5V3.25A1.25 1.25 0 0 1 4.25 2h7.25",
					stroke: "currentColor",
					strokeWidth: "1.3",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				})
			});
		}

		function DesktopMenuSearchIcon() {
			const primitives = loadSessionMenuPrimitives();
			if (typeof primitives?.IconSearchOutlineRegular === "function") {
				return jsx(primitives.IconSearchOutlineRegular, {});
			}
			return jsxs("svg", {
				width: 16,
				height: 16,
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: [
					jsx("circle", { cx: "7.25", cy: "7.25", r: "4.5", stroke: "currentColor", strokeWidth: "1.3" }),
					jsx("path", { d: "M10.6 10.6 13.5 13.5", stroke: "currentColor", strokeWidth: "1.3", strokeLinecap: "round" })
				]
			});
		}

		function installSessionMenuSlots(ctx) {
			const cleanups = [];
			const primitives = loadSessionMenuPrimitives();
			const MenuItemButton = primitives?.MenuItemButton;
			const IconTrashOutlineRegular = primitives?.IconTrashOutlineRegular;

			function DeleteSessionMenuItem({ sessionId, useMenuOpenState }) {
				const enabled = useDesktopBooleanFlag(DELETE_SESSION_ACTIONS_GLOBAL, DELETE_SESSION_ACTIONS_EVENT);
				const label = deleteSessionMenuLabel();
				const [, setMenuOpen] = typeof useMenuOpenState === "function" ? useMenuOpenState() : [false, () => {}];
				if (!enabled || !sessionId) return null;
				const onSelect = () => {
					if (typeof setMenuOpen === "function") setMenuOpen(false);
					void deleteSessionById(sessionId, ctx);
				};
				const icon = IconTrashOutlineRegular ? jsx(IconTrashOutlineRegular, {}) : null;
				if (typeof MenuItemButton === "function") {
					return jsx(MenuItemButton, {
						icon,
						separatorBefore: true,
						danger: true,
						onSelect,
						children: label
					});
				}
				return jsxs("button", {
					type: "button",
					role: "menuitem",
					"data-dsh-delete-session": "",
					"data-dsh-delete-session-value": sessionId,
					"aria-label": label,
					onClick: (event) => { event.preventDefault(); event.stopPropagation(); onSelect(); },
					children: [
						icon ? jsx("span", { "aria-hidden": true, children: icon }) : null,
						jsx("span", { "data-dsh-delete-session-label": "", children: label })
					]
				});
			}

			if (typeof ctx?.slots?.inject === "function" && typeof ctx?.slots?.register === "function") {
				try {
					const disposeIcons = ctx.slots.inject("contextMenu.icon", function* () {
						yield ctx.slots.register({ name: "contextMenu.icon", key: "deepseek-harness-desktop.delete" }, DesktopMenuTrashIcon);
						yield ctx.slots.register({ name: "contextMenu.icon", key: "deepseek-harness-desktop.copy" }, DesktopMenuCopyIcon);
						yield ctx.slots.register({ name: "contextMenu.icon", key: "deepseek-harness-desktop.search" }, DesktopMenuSearchIcon);
					});
					if (typeof disposeIcons === "function") cleanups.push(disposeIcons);
				} catch (_) {}
			}

			const deleteSessionObservable = createDesktopMenuObservable([DELETE_SESSION_ACTIONS_EVENT]);
			let registeredNativeSessionMenu = false;
			const bindSessionContextMenu = (menus) => {
				if (!menus || registeredNativeSessionMenu) return;
				registeredNativeSessionMenu = true;
				try {
					const disposeMenu = menus.register({
						id: "deepseek-harness-desktop.delete-session",
						target: "session",
						order: DELETE_SESSION_MENU_ORDER,
						observe: () => [
							deleteSessionObservable,
							...(ctx?.locale && typeof ctx.locale.subscribe === "function" ? [ctx.locale] : [])
						],
						resolve: ({ sessionId }) => {
							const enabled = typeof window === "undefined" || window[DELETE_SESSION_ACTIONS_GLOBAL] !== false;
							if (!enabled || !sessionId) return [];
							return [{
								id: "delete",
								label: deleteSessionMenuLabel(),
								icon: { key: "deepseek-harness-desktop.delete" },
								danger: true,
								afterContent: true,
								run: () => {
									void deleteSessionById(sessionId, ctx);
								}
							}];
						}
					});
					if (typeof disposeMenu === "function") cleanups.push(disposeMenu);
				} catch (error) {
					registeredNativeSessionMenu = false;
					console.warn("[desktop-bridge] session contextMenu registration failed", error);
				}
			};

			bindSessionContextMenu(resolveContextMenus(ctx));
			if (!registeredNativeSessionMenu && typeof ctx?.inject === "function") {
				try {
					const stopInject = ctx.inject(["contextMenus"], (scope) => {
						bindSessionContextMenu(resolveContextMenus(scope) || resolveContextMenus(ctx));
					});
					if (typeof stopInject === "function") cleanups.push(stopInject);
				} catch (_) {}
			}

			if (!registeredNativeSessionMenu && typeof ctx?.slots?.inject === "function" && typeof ctx?.slots?.register === "function") {
				try {
					const disposeSlot = ctx.slots.inject(SESSION_MENU_ITEM_SLOT, function* () {
						yield ctx.slots.register({
							name: SESSION_MENU_ITEM_SLOT,
							id: "deepseek-harness-desktop.delete-session",
							order: DELETE_SESSION_MENU_ORDER
						}, DeleteSessionMenuItem);
					});
					if (typeof disposeSlot === "function") cleanups.push(disposeSlot);
				} catch (error) {
					console.warn("[desktop-bridge] session menu slot registration failed", error);
				}
			}

			return () => {
				for (const fn of cleanups.splice(0, cleanups.length)) {
					try { if (typeof fn === "function") fn(); } catch (_) {}
				}
				closeDeleteSessionConfirmation();
			};
		}

		function isEditableMenuTarget(element) {
			if (!element) return false;
			if (element.isContentEditable) return true;
			return Boolean(element.closest?.("input, textarea, select, [contenteditable='true'], [contenteditable='']"));
		}

		function resolveExternalMenuHref(rawHref) {
			if (!rawHref || rawHref.charAt(0) === "#" || rawHref.indexOf("javascript:") === 0) return "";
			try {
				const URLCtor = (typeof URL === "function" && URL) || (typeof window !== "undefined" && typeof window.URL === "function" && window.URL);
				if (!URLCtor) {
					return /^https?:\/\/(?!127\.0\.0\.1(?:[:/]|$)|localhost(?:[:/]|$))/i.test(rawHref) ? rawHref : "";
				}
				const base = typeof location !== "undefined" && location?.href ? location.href : "http://127.0.0.1/";
				const parsed = new URLCtor(rawHref, base);
				if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
				if (typeof location !== "undefined" && parsed.protocol === "http:" && parsed.hostname === "127.0.0.1" && parsed.port === location.port) {
					return "";
				}
				return parsed.href;
			} catch (_) {
				return "";
			}
		}

		const DESKTOP_SELECTION_HIGHLIGHT = "dsh-desktop-selection";
		const DESKTOP_SELECTION_STYLE_ID = "dsh-desktop-selection-highlight-style";

		function ensureSelectionHighlightStyle() {
			if (typeof document === "undefined" || typeof document.createElement !== "function") return;
			if (typeof document.getElementById === "function" && document.getElementById(DESKTOP_SELECTION_STYLE_ID)) return;
			const host = document.head || document.documentElement;
			if (!host || typeof host.appendChild !== "function") return;
			const style = document.createElement("style");
			style.id = DESKTOP_SELECTION_STYLE_ID;
			style.textContent = "::highlight(" + DESKTOP_SELECTION_HIGHLIGHT + "){background-color:rgba(54,106,206,0.45);background-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#366ace) 45%,transparent);color:inherit;}" +
				"[data-text-interaction-source] :not(pre)>code{display:inline!important;-webkit-box-decoration-break:clone;box-decoration-break:clone;padding:1px 5px;}" +
				'[role="menu"] [role="menuitem"][data-dsh-automatic-focus]:focus-visible:not(:hover),' +
				'[role="menu"]:has([role="menuitem"]:hover) [role="menuitem"]:focus-visible:not(:hover){background:transparent!important;}' +
				'[data-context-menu]{anchor-name:none!important;background:var(--dsw-specific-menu,var(--dsw-menu-surface-fill))!important;-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter)!important;backdrop-filter:var(--dsw-menu-backdrop-filter)!important;visibility:visible!important;overflow-x:hidden!important;overflow-y:auto!important;}' +
				'[data-context-menu]>[aria-hidden="true"],[data-menu-backing]{display:none!important;}' +
				'[data-context-menu]>*{animation:none!important;opacity:1!important;visibility:visible!important;}' +
				'[data-context-menu]>[role="presentation"]{position:relative!important;z-index:1!important;overflow:visible!important;}' +
				'[data-context-menu][data-menu-phase="dismiss"],[data-context-menu][data-menu-phase="replace"]{opacity:0!important;}';
			host.appendChild(style);
		}

		function isPointInsideRange(range, event) {
			if (!range) return false;
			const keyboard = (Number(event?.clientX) || 0) === 0 && (Number(event?.clientY) || 0) === 0;
			if (keyboard) return true;
			try {
				const x = Number(event?.clientX) || 0;
				const y = Number(event?.clientY) || 0;
				const pad = 6;
				const rects = typeof range.getClientRects === "function" ? [...range.getClientRects()] : [];
				if (rects.length === 0) return true;
				if (rects.some((r) => x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad)) {
					return true;
				}
				if (typeof range.getBoundingClientRect === "function" && typeof range.intersectsNode === "function" && event?.target) {
					const box = range.getBoundingClientRect();
					if (x >= box.left - pad && x <= box.right + pad && y >= box.top - pad && y <= box.bottom + pad && range.intersectsNode(event.target)) {
						return true;
					}
				}
				return false;
			} catch (_) {
				return true;
			}
		}

		function readContextMenuSelection(event, fallbackRange = null) {
			if (typeof window !== "undefined" && typeof window.getSelection === "function") {
				const selection = window.getSelection();
				const text = String(selection?.toString?.() || "").trim();
				if (text) {
					const hasRange = typeof selection.rangeCount === "number" && selection.rangeCount >= 1 && typeof selection.getRangeAt === "function";
					if (!hasRange) {
						return { text: text.slice(0, 2048), range: null };
					}
					try {
						const range = selection.getRangeAt(0);
						if (isPointInsideRange(range, event)) {
							return {
								text: text.slice(0, 2048),
								range: typeof range?.cloneRange === "function" ? range.cloneRange() : range
							};
						}
					} catch (_) {
						return { text: text.slice(0, 2048), range: null };
					}
				}
			}
			if (fallbackRange) {
				const fallbackText = String(fallbackRange.toString?.() || "").trim();
				if (fallbackText && isPointInsideRange(fallbackRange, event)) {
					return {
						text: fallbackText.slice(0, 2048),
						range: typeof fallbackRange.cloneRange === "function" ? fallbackRange.cloneRange() : fallbackRange
					};
				}
			}
			return null;
		}

		function activeMenuSessionId(ctx) {
			try {
				const uiWorkspace = typeof ctx?.get === "function" ? ctx.get("uiWorkspace") : ctx?.uiWorkspace;
				const mainId = uiWorkspace?.mainReference?.sessionId || uiWorkspace?.selection?.getSnapshot?.()?.sessionId;
				if (typeof mainId === "string" && mainId) return mainId;
				const current = ctx?.sessions?.list?.getSnapshot?.()?.current;
				if (typeof current === "string" && current) return current;
			} catch (_) {}
			return "";
		}

		function installDesktopContextMenus(ctx) {
			const cleanups = [];
			const selectionObservable = createDesktopMenuObservable();
			let boundMenus = null;
			let rightDownSelectionRange = null;
			let rightDownFocusElement = null;
			let retainedSelectionCleanup = null;

			ensureSelectionHighlightStyle();

			const buildHighlightRanges = (range) => {
				const cloned = typeof range.cloneRange === "function" ? range.cloneRange() : range;
				const ranges = [cloned];
				try {
					const root = cloned.commonAncestorContainer;
					if (!root || root.nodeType === 3 || typeof document === "undefined" || typeof document.createTreeWalker !== "function" || typeof document.createRange !== "function") {
						return ranges;
					}
					const walker = document.createTreeWalker(root, 4);
					let node = walker.nextNode();
					while (node) {
						if (node.nodeValue && node.nodeValue.length > 0) {
							let intersects = false;
							try {
								intersects = typeof cloned.intersectsNode === "function" ? cloned.intersectsNode(node) : true;
							} catch (_) {
								intersects = false;
							}
							if (intersects) {
								const start = node === cloned.startContainer ? cloned.startOffset : 0;
								const end = node === cloned.endContainer ? cloned.endOffset : node.nodeValue.length;
								if (end > start) {
									const sub = document.createRange();
									sub.setStart(node, start);
									sub.setEnd(node, end);
									ranges.push(sub);
								}
							}
						}
						node = walker.nextNode();
					}
				} catch (_) {}
				return ranges;
			};

			const setCustomSelectionHighlight = (range) => {
				try {
					const highlights = (typeof CSS !== "undefined" && CSS?.highlights) || (typeof window !== "undefined" && window.CSS?.highlights);
					const HighlightCtor = (typeof Highlight === "function" && Highlight) || (typeof window !== "undefined" && typeof window.Highlight === "function" && window.Highlight);
					if (!highlights) return;
					if (!range || !HighlightCtor) {
						highlights.delete?.(DESKTOP_SELECTION_HIGHLIGHT);
						return;
					}
					const ranges = buildHighlightRanges(range);
					highlights.set?.(DESKTOP_SELECTION_HIGHLIGHT, new HighlightCtor(...ranges));
				} catch (_) {}
			};

			const restoreNativeDomSelection = (range, focusElement) => {
				if (!range || typeof window === "undefined" || typeof window.getSelection !== "function") return;
				try {
					if (focusElement && typeof focusElement.focus === "function" && (typeof document === "undefined" || !document.contains || document.contains(focusElement))) {
						focusElement.focus({ preventScroll: true });
					}
				} catch (_) {}
				try {
					const sel = window.getSelection();
					if (!sel || typeof sel.removeAllRanges !== "function" || typeof sel.addRange !== "function") return;
					sel.removeAllRanges();
					sel.addRange(typeof range.cloneRange === "function" ? range.cloneRange() : range);
				} catch (_) {}
			};

			const retainSelectionForMenu = (range, focusElement, menus) => {
				if (typeof retainedSelectionCleanup === "function") {
					retainedSelectionCleanup({ restoreNative: false });
				}
				if (!range) return;
				const savedRange = typeof range.cloneRange === "function" ? range.cloneRange() : range;
				const savedFocus = focusElement || (typeof document !== "undefined" ? document.activeElement : null);
				let dismissedByOutsidePointer = false;
				let cleaned = false;
				let unsubscribeActive = null;
				let restoreTimer = null;

				// 1. 立即通过 W3C CSS Custom Highlight API（含逐文本节点子 Range）与原生 Selection 双重锁定高亮渲染
				setCustomSelectionHighlight(savedRange);
				restoreNativeDomSelection(savedRange, null);

				const onFocusIn = (event) => {
					if (cleaned || dismissedByOutsidePointer) return;
					const target = event?.target;
					if (target?.closest?.('[role="menu"]')) {
						setCustomSelectionHighlight(savedRange);
						restoreNativeDomSelection(savedRange, null);
					}
				};

				const onPointerDownCapture = (event) => {
					if (cleaned) return;
					const target = event?.target?.nodeType === 3 ? event.target.parentElement : event?.target;
					if (target?.closest?.('[role="menu"]')) return;
					if (Number(event?.button) === 2 && isPointInsideRange(savedRange, event)) return;
					// 用户左键点击菜单外区域：顺应用户意图取消选中并移除高亮
					dismissedByOutsidePointer = true;
					cleanup({ restoreNative: false });
				};

				const cleanup = ({ restoreNative = true } = {}) => {
					if (cleaned) return;
					cleaned = true;
					if (retainedSelectionCleanup === cleanup) retainedSelectionCleanup = null;
					if (typeof unsubscribeActive === "function") {
						try { unsubscribeActive(); } catch (_) {}
						unsubscribeActive = null;
					}
					if (restoreTimer !== null && typeof clearTimeout === "function") {
						clearTimeout(restoreTimer);
						restoreTimer = null;
					}
					if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
						document.removeEventListener("focusin", onFocusIn, true);
						document.removeEventListener("pointerdown", onPointerDownCapture, true);
					}
					if (restoreNative && !dismissedByOutsidePointer) {
						restoreNativeDomSelection(savedRange, savedFocus);
						if (typeof setTimeout === "function") {
							setTimeout(() => {
								restoreNativeDomSelection(savedRange, savedFocus);
								setCustomSelectionHighlight(null);
							}, 140);
						} else {
							setCustomSelectionHighlight(null);
						}
					} else {
						setCustomSelectionHighlight(null);
					}
				};

				if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
					document.addEventListener("focusin", onFocusIn, true);
					document.addEventListener("pointerdown", onPointerDownCapture, true);
				}
				if (menus?.active && typeof menus.active.subscribe === "function") {
					unsubscribeActive = menus.active.subscribe(() => {
						const current = menus.active.getSnapshot?.();
						if (!current || current.kind !== "selection") {
							cleanup({ restoreNative: !current });
						}
					});
				}
				retainedSelectionCleanup = cleanup;
			};

			const bindMenus = (menus) => {
				if (!menus || boundMenus === menus) return;
				boundMenus = menus;
				try {
					const disposeSelection = menus.register({
						id: "deepseek-harness-desktop.selection",
						target: "selection",
						order: 100,
						observe: () => [
							selectionObservable,
							...(ctx?.locale && typeof ctx.locale.subscribe === "function" ? [ctx.locale] : [])
						],
						resolve: ({ text }) => {
							const query = String(text || "").trim();
							if (!query) return [];
							const copyLabel = t("chrome.copy") || "Copy";
							const browserName = t("chrome.default_browser") || "Default Browser";
							const searchLabel = t("chrome.search_in_browser", browserName);
							return [
								{
									id: "copy",
									label: copyLabel,
									icon: { key: "deepseek-harness-desktop.copy" },
									run: async () => {
										if (typeof navigator !== "undefined" && typeof navigator.clipboard?.writeText === "function") {
											await navigator.clipboard.writeText(query);
										} else if (typeof window !== "undefined" && typeof window.__DSH_DESKTOP_COPY_TEXT__ === "function") {
											await window.__DSH_DESKTOP_COPY_TEXT__(query);
										}
										if (typeof menus.notify === "function") {
											menus.notify(copiedMenuLabel(), true);
										}
									}
								},
								{
									id: "search",
									label: searchLabel,
									icon: { key: "deepseek-harness-desktop.search" },
									run: async () => {
										const url = buildDesktopSearchURL(query);
										if (!url) return;
										if (typeof window !== "undefined" && typeof window.__DSH_DESKTOP_OPEN_EXTERNAL_URL__ === "function") {
											await window.__DSH_DESKTOP_OPEN_EXTERNAL_URL__(url);
										} else {
											await callDesktopRPC(ctx?.connection, "openExternalURL", { url });
										}
									}
								}
							];
						}
					});
					if (typeof disposeSelection === "function") cleanups.push(disposeSelection);
				} catch (error) {
					console.warn("[desktop-bridge] selection contextMenu registration failed", error);
				}
			};

			bindMenus(resolveContextMenus(ctx));
			if (!boundMenus && typeof ctx?.inject === "function") {
				try {
					const stopInject = ctx.inject(["contextMenus"], (scope) => {
						bindMenus(resolveContextMenus(scope) || resolveContextMenus(ctx));
					});
					if (typeof stopInject === "function") cleanups.push(stopInject);
				} catch (_) {}
			}

			if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
				// 在 window 捕获阶段（早于 dsh-client-ui-sidebar-right 在 document 捕获阶段注册的 observeSidebarFocus pointerdown -> pane.focus()）
				// 提前保存右键按下时的选区 Range 并锁定 CSS Highlight，避免侧边栏 pane.focus() 切换焦点时丢失选区
				const pointerCaptureTarget = (typeof window !== "undefined" && typeof window.addEventListener === "function") ? window : document;
				const onRightPointerDownCapture = (event) => {
					if (!event || Number(event.button) !== 2) return;
					rightDownSelectionRange = null;
					rightDownFocusElement = typeof document !== "undefined" ? document.activeElement : null;
					if (typeof window === "undefined" || typeof window.getSelection !== "function") return;
					try {
						const sel = window.getSelection();
						const text = String(sel?.toString?.() || "").trim();
						if (!text || typeof sel.rangeCount !== "number" || sel.rangeCount < 1 || typeof sel.getRangeAt !== "function") return;
						const range = sel.getRangeAt(0);
						if (isPointInsideRange(range, event)) {
							rightDownSelectionRange = typeof range.cloneRange === "function" ? range.cloneRange() : range;
							setCustomSelectionHighlight(rightDownSelectionRange);
						}
					} catch (_) {}
				};
				pointerCaptureTarget.addEventListener("pointerdown", onRightPointerDownCapture, true);
				cleanups.push(() => pointerCaptureTarget.removeEventListener("pointerdown", onRightPointerDownCapture, true));

				// 当用户已拖选文本并在选区内右键时（含侧边栏顶部路径栏 PathLabel 等带 getTriggerProps 的元素），
				// 在捕获阶段优先打开 selection 菜单并保留选区高亮，避免被元素的 file trigger 拦截并清空选区
				const onContextMenuCapture = (event) => {
					if (!event || event.defaultPrevented) return;
					const rawTarget = event.target;
					const element = rawTarget?.nodeType === 3 ? rawTarget.parentElement : rawTarget;
					if (!element || isEditableMenuTarget(element) || element.closest?.('[role="menu"]')) return;
					const menus = boundMenus || resolveContextMenus(ctx);
					if (!menus || typeof menus.open !== "function") return;
					const selectionHit = readContextMenuSelection(event, rightDownSelectionRange);
					if (!selectionHit?.text) return;
					const fallbackFocus = element.closest?.("[data-dockkit-pane], [data-dockkit-float]") || rightDownFocusElement;
					rightDownSelectionRange = null;
					rightDownFocusElement = null;
					const point = {
						x: Math.max(0, Math.round(Number(event.clientX) || 0)),
						y: Math.max(0, Math.round(Number(event.clientY) || 0))
					};
					const sessionId = activeMenuSessionId(ctx);
					event.preventDefault?.();
					event.stopPropagation?.();
					menus.open({ kind: "selection", value: { text: selectionHit.text, sessionId } }, point);
					retainSelectionForMenu(selectionHit.range, fallbackFocus, menus);
				};
				document.addEventListener("contextmenu", onContextMenuCapture, true);
				cleanups.push(() => document.removeEventListener("contextmenu", onContextMenuCapture, true));

				const onContextMenu = (event) => {
					if (!event || event.defaultPrevented) return;
					const rawTarget = event.target;
					const element = rawTarget?.nodeType === 3 ? rawTarget.parentElement : rawTarget;
					if (!element || isEditableMenuTarget(element)) return;
					if (element.closest?.('[role="menu"]')) {
						event.preventDefault?.();
						return;
					}
					const menus = boundMenus || resolveContextMenus(ctx);
					if (menus && typeof menus.open === "function") {
						const point = {
							x: Math.max(0, Math.round(Number(event.clientX) || 0)),
							y: Math.max(0, Math.round(Number(event.clientY) || 0))
						};
						const sessionId = activeMenuSessionId(ctx);
						const fileChip = element.closest?.("[data-dsh-desktop-file-path]");
						if (fileChip) {
							const filePath = fileChip.getAttribute?.("data-dsh-desktop-file-path") || "";
							if (filePath && sessionId) {
								event.preventDefault?.();
								event.stopPropagation?.();
								menus.open({ kind: "file", value: { sessionId, path: filePath } }, point);
								return;
							}
						}
						const fallbackRange = rightDownSelectionRange;
						const fallbackFocus = rightDownFocusElement;
						rightDownSelectionRange = null;
						rightDownFocusElement = null;
						const selectionHit = readContextMenuSelection(event, fallbackRange);
						if (selectionHit?.text) {
							event.preventDefault?.();
							event.stopPropagation?.();
							menus.open({ kind: "selection", value: { text: selectionHit.text, sessionId } }, point);
							retainSelectionForMenu(selectionHit.range, fallbackFocus, menus);
							return;
						}
						const anchor = element.closest?.("a[href]");
						if (anchor) {
							const externalUrl = resolveExternalMenuHref(anchor.getAttribute?.("href") || "");
							if (externalUrl) {
								event.preventDefault?.();
								event.stopPropagation?.();
								menus.open({ kind: "url", value: { sessionId, url: externalUrl } }, point);
								return;
							}
						}
					}
					// 空白区域（顶栏、会话标题栏、设置侧边栏等非输入控件）阻止 WebView 默认的 Reload 原生菜单
					event.preventDefault?.();
				};
				document.addEventListener("contextmenu", onContextMenu);
				cleanups.push(() => document.removeEventListener("contextmenu", onContextMenu));
			}

			return () => {
				if (typeof retainedSelectionCleanup === "function") {
					try { retainedSelectionCleanup({ restoreNative: false }); } catch (_) {}
				}
				for (const fn of cleanups.splice(0, cleanups.length)) {
					try { if (typeof fn === "function") fn(); } catch (_) {}
				}
			};
		}

		const ARCHIVED_SESSIONS_NS = "settings.archivedSessions";
		const ARCHIVED_SESSIONS_SECTION_ID = "archived-sessions";
		const ARCHIVED_SESSIONS_PAGE_ATTRIBUTE = "data-dsh-archived-sessions-page";
		const ARCHIVED_SESSIONS_ROW_ATTRIBUTE = "data-dsh-archived-session-row";
		const ARCHIVED_SESSIONS_ZH = Object.freeze({
			nav: "已归档会话",
			search: "搜索已归档会话",
			loading: "正在读取会话…",
			empty: "暂无已归档会话。",
			unavailable: "这里没有可恢复的已归档会话。",
			emptySearch: "没有匹配的会话。",
			unarchive: "取消归档",
			unarchiveNamed: "取消归档 {title}",
			ungrouped: "未分组",
			"time.now": "刚刚",
			"time.minutes": "{n}分钟",
			"time.hours": "{n}小时",
			"time.days": "{n}天",
			"time.months": "{n}个月",
			"time.years": "{n}年"
		});
		const ARCHIVED_SESSIONS_EN = Object.freeze({
			nav: "Archived sessions",
			search: "Search archived sessions",
			loading: "Reading sessions…",
			empty: "No archived sessions.",
			unavailable: "No archived session here can be restored.",
			emptySearch: "No matching sessions.",
			unarchive: "Unarchive",
			unarchiveNamed: "Unarchive {title}",
			ungrouped: "Ungrouped",
			"time.now": "now",
			"time.minutes": "{n}min",
			"time.hours": "{n}h",
			"time.days": "{n}d",
			"time.months": "{n}mo",
			"time.years": "{n}y"
		});

		const ARCHIVED_DELETE_SESSION_ATTRIBUTE = "data-dsh-delete-archived-session";
		function likelySessionId(value) { return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{7,127}$/.test(value) && !/^(row|item|archived|session|undefined|null)$/i.test(value); }
		function archivedSessionIdFromElement(element) {
			const candidates = []; for (const name of ["data-session-id", "data-id"]) { const value = element?.getAttribute?.(name); if (value) candidates.push(value); }
			try { for (let current = reactFiberFromElement(element), depth = 0; current && depth < 80; current = current.return, depth += 1) { const props = current.memoizedProps || current.pendingProps; for (const value of [props?.id, props?.sessionId, props?.session?.id, props?.item?.id, props?.row?.id, props?.entity?.id, current.key]) if (value != null) candidates.push(String(value)); } } catch (_) { /* fail closed below */ }
			return candidates.find(likelySessionId) || "";
		}
		function archivedUnarchiveButton(row) { const labels = ["unarchive", "取消归档", "désarchiv", "desarchiv", "archivierung rückgängig", "アーカイブ解除", "보관 취소", "desarquiv"]; return [...row.querySelectorAll("button")].find((button) => { const text = ((button.getAttribute("aria-label") || "") + " " + (button.textContent || "")).toLowerCase(); return labels.some((label) => text.includes(label.toLowerCase())); }); }
		async function deleteArchivedSession(button, row, ctx) {
			const sessionId = button.getAttribute("data-dsh-delete-archived-id") || "";
			if (!sessionId || !(await requestDeleteSessionConfirmation(t("bridge.session_delete_confirm")))) return;
			button.setAttribute("aria-disabled", "true");
			try {
				const uiWorkspace = typeof ctx?.get === "function" ? ctx.get("uiWorkspace") : ctx?.uiWorkspace;
				const isCurrent = uiWorkspace?.mainReference?.sessionId === sessionId;
				const workspaceId = isCurrent ? currentWorkspaceIdForSession(uiWorkspace, sessionId) : undefined;
				if (isCurrent) await releaseOpenSidebarSession(ctx, sessionId);
				const result = await callDesktopRPC(ctx.connection, "deleteSession", { sessionId }, undefined);
				if (!result?.ok) { const error = new Error(result?.error?.message || t("bridge.session_delete_failed", "")); error.code = result?.error?.code || "desktop-bridge/delete-failed"; throw error; }
				if (isCurrent && typeof uiWorkspace?.startSession === "function") await uiWorkspace.startSession(workspaceId);
				row.remove();
			} catch (error) {
				const message = t("bridge.session_delete_failed", desktopErrorMessage(error));
				await requestDeleteSessionConfirmation(message, { title: t("bridge.session_delete_title"), action: t("bridge.session_delete_dismiss"), danger: false, dismissOnly: true });
				button.removeAttribute("aria-disabled");
			}
		}
		function makeArchivedDeleteButton(template, sessionId, row, ctx) { const button = template.cloneNode(true); button.removeAttribute("disabled"); button.setAttribute(ARCHIVED_DELETE_SESSION_ATTRIBUTE, ""); button.setAttribute("data-dsh-delete-archived-id", sessionId); const deleteLocale = localeCode === "zh-CN" ? "zh" : (DELETE_SESSION_MENU_LABELS[localeCode] ? localeCode : "en"); const deleteLabel = DELETE_SESSION_MENU_LABELS[deleteLocale] || DELETE_SESSION_MENU_LABELS.en; button.setAttribute("aria-label", deleteLabel); button.textContent = deleteLabel; button.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); void deleteArchivedSession(button, row, ctx); }); return button; }
		function legacyArchivedSettingsScope() {
			const hasAppRoot = typeof document.getElementById === "function" && Boolean(document.getElementById("root"));
			const modal = typeof document.querySelector === "function"
				? document.querySelector("[data-shortcut-modal='settings'], [role='dialog']")
				: null;
			if (hasAppRoot && !modal) return null;
			return modal || document;
		}
		function hasRelevantArchivedMutation(records) {
			if (!Array.isArray(records) || records.length === 0) return true;
			for (const record of records) {
				const target = record?.target;
				if (target && typeof target.closest === "function" && target.closest("[data-dsh-desktop-prompt-overlay], [data-slot='sidebar'], [data-chat-flow-kind], [data-chat-turn]")) {
					continue;
				}
				const added = record?.addedNodes;
				if (added && added.length) {
					for (const node of added) {
						if (node && node.nodeType === 1) return true;
					}
				}
				const removed = record?.removedNodes;
				if (removed && removed.length) {
					for (const node of removed) {
						if (node && node.nodeType === 1) return true;
					}
				}
			}
			return false;
		}
		function installArchivedSessionDelete(ctx) {
			if (typeof document === "undefined" || typeof document.addEventListener !== "function" || typeof window === "undefined" || typeof window.addEventListener !== "function" || !document.documentElement || typeof MutationObserver !== "function") return () => {};
			let enabled = window[DELETE_SESSION_ACTIONS_GLOBAL] !== false; let scheduled = false;
			const isFirstClassArchivedPage = (el) => !!el?.closest?.("[" + ARCHIVED_SESSIONS_PAGE_ATTRIBUTE + "]");
			const decorate = () => {
				const scope = legacyArchivedSettingsScope();
				if (!scope) return;
				const injected = scope.querySelectorAll("[" + ARCHIVED_DELETE_SESSION_ATTRIBUTE + "]");
				if (!enabled) {
					for (const button of injected) {
						if (isFirstClassArchivedPage(button)) continue;
						button.remove();
					}
					return;
				}
				for (const row of scope.querySelectorAll("li")) {
					if (isFirstClassArchivedPage(row)) continue;
					if (row.querySelector("[" + ARCHIVED_DELETE_SESSION_ATTRIBUTE + "]")) continue;
					const unarchive = archivedUnarchiveButton(row);
					if (!unarchive) continue;
					const sessionId = archivedSessionIdFromElement(row);
					if (!sessionId) continue;
					const button = makeArchivedDeleteButton(unarchive, sessionId, row, ctx);
					(unarchive.parentElement || row).appendChild(button);
				}
			};
			const schedule = () => { if (scheduled) return; scheduled = true; const run = () => { scheduled = false; decorate(); }; if (typeof queueMicrotask === "function") queueMicrotask(run); else if (typeof window.setTimeout === "function") window.setTimeout(run, 0); else setTimeout(run, 0); };
			const onSettingChange = (event) => { enabled = event.detail !== false; schedule(); }; window.addEventListener(DELETE_SESSION_ACTIONS_EVENT, onSettingChange); const observer = new MutationObserver((records) => { if (!legacyArchivedSettingsScope()) return; if (!hasRelevantArchivedMutation(records)) return; schedule(); }); observer.observe(document.documentElement, { childList: true, subtree: true }); schedule();
			return () => {
				window.removeEventListener(DELETE_SESSION_ACTIONS_EVENT, onSettingChange);
				observer.disconnect();
				closeDeleteSessionConfirmation();
				for (const button of document.querySelectorAll("[" + ARCHIVED_DELETE_SESSION_ATTRIBUTE + "]")) {
					if (isFirstClassArchivedPage(button)) continue;
					button.remove();
				}
			};
		}

		const ARCHIVED_BATCH_ATTRIBUTE = "data-dsh-archived-batch";
		const ARCHIVED_BATCH_SELECT_ALL_ATTRIBUTE = "data-dsh-archived-batch-select-all";
		const ARCHIVED_BATCH_COUNT_ATTRIBUTE = "data-dsh-archived-batch-count";
		const ARCHIVED_BATCH_UNARCHIVE_ATTRIBUTE = "data-dsh-archived-batch-unarchive";
		const ARCHIVED_BATCH_DELETE_ATTRIBUTE = "data-dsh-archived-batch-delete";
		const ARCHIVED_BATCH_ROW_SELECT_ATTRIBUTE = "data-dsh-archived-session-select";
		const ARCHIVED_BATCH_ROW_SELECT_ID_ATTRIBUTE = "data-dsh-archived-session-select-id";
		const ARCHIVED_BATCH_PROGRESS_ATTRIBUTE = "data-dsh-archived-batch-progress";
		const ARCHIVED_BATCH_PROGRESS_PANEL_ATTRIBUTE = "data-dsh-archived-batch-progress-panel";
		const ARCHIVED_BATCH_PROGRESS_TITLE_ATTRIBUTE = "data-dsh-archived-batch-progress-title";
		const ARCHIVED_BATCH_PROGRESS_DETAIL_ATTRIBUTE = "data-dsh-archived-batch-progress-detail";
		const ARCHIVED_BATCH_PROGRESS_TRACK_ATTRIBUTE = "data-dsh-archived-batch-progress-track";
		const ARCHIVED_BATCH_PROGRESS_BAR_ATTRIBUTE = "data-dsh-archived-batch-progress-bar";
		const ARCHIVED_BATCH_PROGRESS_RESULT_ATTRIBUTE = "data-dsh-archived-batch-progress-result";
		const ARCHIVED_BATCH_PROGRESS_CLOSE_ATTRIBUTE = "data-dsh-archived-batch-progress-close";
		const ARCHIVED_BATCH_PROGRESS_DONE_ATTRIBUTE = "data-dsh-archived-batch-progress-done";

		function archivedBatchRows(scope = legacyArchivedSettingsScope()) {
			if (!scope) return [];
			const rows = [];
			for (const row of scope.querySelectorAll("li")) {
				// First-class Archived Sessions page owns its own batch/select/delete UI.
				if (row.closest?.("[" + ARCHIVED_SESSIONS_PAGE_ATTRIBUTE + "]")) continue;
				if (!archivedUnarchiveButton(row)) continue;
				const id = archivedSessionIdFromElement(row);
				if (!id) continue;
				rows.push({ row, id });
			}
			return rows;
		}
		function archivedBatchList(precomputedRows, scope = legacyArchivedSettingsScope()) {
			const rows = Array.isArray(precomputedRows) ? precomputedRows : archivedBatchRows(scope);
			if (!rows.length || !scope) return null;
			for (const list of scope.querySelectorAll("ul")) {
				if (rows.some((entry) => entry.row.parentElement === list)) return list;
			}
			return null;
		}
		function archivedBatchTitle(row, id) {
			const spans = row?.querySelectorAll?.("span") || [];
			const text = spans[0]?.textContent || row?.textContent || id;
			return String(text || id).replace(/\s+/g, " ").trim().slice(0, 120) || id;
		}
		function archivedBatchProgress(kind, total) {
			const host = document.body || document.documentElement;
			const backdrop = document.createElement("div");
			backdrop.setAttribute(ARCHIVED_BATCH_PROGRESS_ATTRIBUTE, "");
			backdrop.setAttribute("role", "presentation");
			const panel = document.createElement("div");
			panel.setAttribute(ARCHIVED_BATCH_PROGRESS_PANEL_ATTRIBUTE, "");
			panel.setAttribute("role", "status");
			panel.setAttribute("aria-live", "polite");
			const title = document.createElement("div");
			title.setAttribute(ARCHIVED_BATCH_PROGRESS_TITLE_ATTRIBUTE, "");
			title.textContent = t("bridge.archived_batch_progress_title");
			const detail = document.createElement("div");
			detail.setAttribute(ARCHIVED_BATCH_PROGRESS_DETAIL_ATTRIBUTE, "");
			const track = document.createElement("div");
			track.setAttribute(ARCHIVED_BATCH_PROGRESS_TRACK_ATTRIBUTE, "");
			const bar = document.createElement("div");
			bar.setAttribute(ARCHIVED_BATCH_PROGRESS_BAR_ATTRIBUTE, "");
			track.appendChild(bar);
			const result = document.createElement("div");
			result.setAttribute(ARCHIVED_BATCH_PROGRESS_RESULT_ATTRIBUTE, "");
			const close = document.createElement("button");
			close.setAttribute("type", "button");
			close.setAttribute(ARCHIVED_BATCH_PROGRESS_CLOSE_ATTRIBUTE, "");
			close.textContent = t("bridge.archived_batch_close");
			let closed = false;
			const closePanel = () => {
				if (closed) return;
				closed = true;
				if (backdrop.parentElement) backdrop.remove();
			};
			close.addEventListener("click", closePanel);
			panel.appendChild(title);
			panel.appendChild(detail);
			panel.appendChild(track);
			panel.appendChild(result);
			panel.appendChild(close);
			backdrop.appendChild(panel);
			host.appendChild(backdrop);
			const update = (index, sessionTitle) => {
				const safeIndex = Math.max(0, Math.min(total, index));
				const percent = total > 0 ? Math.round((safeIndex / total) * 100) : 0;
				detail.textContent = safeIndex > 0
					? t("bridge.archived_batch_progress", safeIndex, total, sessionTitle || "")
					: t("bridge.archived_batch_progress", 0, total, "");
				bar.style.width = percent + "%";
				backdrop.setAttribute("aria-valuenow", String(percent));
			};
			const finish = (completed, failed) => {
				backdrop.setAttribute(ARCHIVED_BATCH_PROGRESS_DONE_ATTRIBUTE, "");
				bar.style.width = "100%";
				result.textContent = failed.length === 0
					? t("bridge.archived_batch_done", completed, total)
					: t("bridge.archived_batch_partial", completed, total, failed.length) + "\n" + failed.map((item) => item.title + ": " + desktopErrorMessage(item.error)).join("\n");
				close.focus?.();
			};
			update(0, "");
			return { update, finish, close: closePanel };
		}
		function installArchivedSessionBatch(ctx) {
			if (typeof document === "undefined" || typeof document.addEventListener !== "function" || typeof window === "undefined" || typeof window.addEventListener !== "function" || !document.documentElement || typeof MutationObserver !== "function") return () => {};
			const isFirstClassArchivedPage = (el) => !!el?.closest?.("[" + ARCHIVED_SESSIONS_PAGE_ATTRIBUTE + "]");
			const selected = new Set();
			let knownOrder = [];
			let scheduled = false;
			let busy = false;
			let deleteEnabled = window[DELETE_SESSION_ACTIONS_GLOBAL] !== false;
			let activeProgress = null;
			const selectedInListOrder = () => {
				const rank = new Map(knownOrder.map((id, index) => [id, index]));
				return [...selected].sort((a, b) => (rank.get(a) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b) ?? Number.MAX_SAFE_INTEGER));
			};
			const updateToolbar = (toolbar, rows) => {
				if (!toolbar) return;
				const visibleIds = rows.map((entry) => entry.id);
				const selectedCount = selected.size;
				const selectAll = toolbar.querySelector("[" + ARCHIVED_BATCH_SELECT_ALL_ATTRIBUTE + "]");
				const count = toolbar.querySelector("[" + ARCHIVED_BATCH_COUNT_ATTRIBUTE + "]");
				const unarchive = toolbar.querySelector("[" + ARCHIVED_BATCH_UNARCHIVE_ATTRIBUTE + "]");
				const deleteButton = toolbar.querySelector("[" + ARCHIVED_BATCH_DELETE_ATTRIBUTE + "]");
				const selectedVisible = visibleIds.filter((id) => selected.has(id)).length;
				if (selectAll) {
					selectAll.checked = visibleIds.length > 0 && selectedVisible === visibleIds.length;
					selectAll.indeterminate = selectedVisible > 0 && selectedVisible < visibleIds.length;
					selectAll.disabled = busy || visibleIds.length === 0;
				}
				if (count) {
					const selectedLabel = t("bridge.archived_batch_selected", selectedCount);
					if (count.textContent !== selectedLabel) count.textContent = selectedLabel;
				}
				if (unarchive) unarchive.disabled = busy || selectedCount === 0;
				if (deleteButton) {
					deleteButton.disabled = busy || selectedCount === 0;
					deleteButton.style.display = deleteEnabled ? "" : "none";
				}
				for (const entry of rows) {
					const checkbox = entry.row.querySelector("[" + ARCHIVED_BATCH_ROW_SELECT_ATTRIBUTE + "]");
					if (checkbox) {
						checkbox.checked = selected.has(entry.id);
						checkbox.disabled = busy;
					}
				}
			};
			const createToolbar = () => {
				const toolbar = document.createElement("div");
				toolbar.setAttribute(ARCHIVED_BATCH_ATTRIBUTE, "");
				const label = document.createElement("label");
				const selectAll = document.createElement("input");
				selectAll.type = "checkbox";
				selectAll.setAttribute(ARCHIVED_BATCH_SELECT_ALL_ATTRIBUTE, "");
				selectAll.setAttribute("aria-label", t("bridge.archived_batch_select_all"));
				const labelText = document.createElement("span");
				labelText.textContent = t("bridge.archived_batch_select_all");
				label.appendChild(selectAll);
				label.appendChild(labelText);
				const count = document.createElement("span");
				count.setAttribute(ARCHIVED_BATCH_COUNT_ATTRIBUTE, "");
				const actions = document.createElement("div");
				actions.setAttribute("data-dsh-archived-batch-actions", "");
				const unarchive = document.createElement("button");
				unarchive.type = "button";
				unarchive.setAttribute(ARCHIVED_BATCH_UNARCHIVE_ATTRIBUTE, "");
				unarchive.textContent = t("bridge.archived_batch_unarchive");
				const deleteButton = document.createElement("button");
				deleteButton.type = "button";
				deleteButton.setAttribute(ARCHIVED_BATCH_DELETE_ATTRIBUTE, "");
				deleteButton.textContent = t("bridge.archived_batch_delete");
				actions.appendChild(unarchive);
				actions.appendChild(deleteButton);
				toolbar.appendChild(label);
				toolbar.appendChild(count);
				toolbar.appendChild(actions);
				selectAll.addEventListener("change", () => {
					if (busy) return;
					for (const entry of archivedBatchRows()) {
						if (selectAll.checked) selected.add(entry.id);
						else selected.delete(entry.id);
					}
					decorate();
				});
				unarchive.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); void confirmAndRun("unarchive"); });
				deleteButton.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); void confirmAndRun("delete"); });
				return toolbar;
			};
			const rowCheckbox = (entry) => {
				const checkbox = document.createElement("input");
				checkbox.type = "checkbox";
				checkbox.setAttribute(ARCHIVED_BATCH_ROW_SELECT_ATTRIBUTE, "");
				checkbox.setAttribute(ARCHIVED_BATCH_ROW_SELECT_ID_ATTRIBUTE, entry.id);
				checkbox.setAttribute("aria-label", entry.id);
				checkbox.checked = selected.has(entry.id);
				checkbox.addEventListener("click", (event) => { event.stopPropagation(); });
				checkbox.addEventListener("change", (event) => {
					if (busy) return;
					if (event.target.checked) selected.add(entry.id);
					else selected.delete(entry.id);
					decorate();
				});
				return checkbox;
			};
			const decorate = () => {
				const scope = legacyArchivedSettingsScope();
				if (!scope) return;
				const allRows = archivedBatchRows(scope);
				const list = archivedBatchList(allRows, scope);
				if (!list) {
					// First-class Archived Sessions page owns its own React batch UI; never strip it.
					for (const toolbar of scope.querySelectorAll("[" + ARCHIVED_BATCH_ATTRIBUTE + "]")) {
						if (isFirstClassArchivedPage(toolbar)) continue;
						toolbar.remove();
					}
					for (const checkbox of scope.querySelectorAll("[" + ARCHIVED_BATCH_ROW_SELECT_ATTRIBUTE + "]")) {
						if (isFirstClassArchivedPage(checkbox)) continue;
						checkbox.remove();
					}
					return;
				}
				const rows = allRows.filter((entry) => entry.row.parentElement === list);
				knownOrder = rows.map((entry) => entry.id);
				let toolbar = [...scope.querySelectorAll("[" + ARCHIVED_BATCH_ATTRIBUTE + "]")].find((el) => !isFirstClassArchivedPage(el));
				if (!toolbar) toolbar = createToolbar();
				if (toolbar.parentElement !== list.parentElement) list.before(toolbar);
				for (const entry of rows) {
					if (entry.row.querySelector("[" + ARCHIVED_BATCH_ROW_SELECT_ATTRIBUTE + "]")) continue;
					const first = entry.row.childNodes[0];
					const checkbox = rowCheckbox(entry);
					if (first) first.before(checkbox);
					else entry.row.appendChild(checkbox);
				}
				updateToolbar(toolbar, rows);
			};
			const schedule = () => {
				if (scheduled) return;
				scheduled = true;
				const run = () => { decorate(); scheduled = false; };
				if (typeof queueMicrotask === "function") queueMicrotask(run);
				else if (typeof window.setTimeout === "function") window.setTimeout(run, 0);
				else setTimeout(run, 0);
			};
			const rowById = (id) => archivedBatchRows().find((entry) => entry.id === id)?.row;
			const confirmAndRun = async (kind) => {
				if (busy) return;
				const ids = selectedInListOrder();
				if (ids.length === 0) return;
				const deleting = kind === "delete";
				const confirmed = await requestDeleteSessionConfirmation(
					deleting ? t("bridge.archived_batch_delete_confirm", ids.length) : t("bridge.archived_batch_unarchive_confirm", ids.length),
					{
						title: deleting ? t("bridge.archived_batch_delete_title") : t("bridge.archived_batch_unarchive_title"),
						action: deleting ? t("bridge.archived_batch_delete") : t("bridge.archived_batch_unarchive"),
						danger: deleting
					}
				);
				if (!confirmed) return;
				busy = true;
				const progress = archivedBatchProgress(kind, ids.length);
				activeProgress = progress;
				const failed = [];
				let completed = 0;
				for (const [index, id] of ids.entries()) {
					const row = rowById(id);
					const title = archivedBatchTitle(row, id);
					progress.update(index, title);
					try {
						if (deleting) {
							const uiWorkspace = typeof ctx?.get === "function" ? ctx.get("uiWorkspace") : ctx?.uiWorkspace;
							const isCurrent = uiWorkspace?.mainReference?.sessionId === id;
							const workspaceId = isCurrent ? currentWorkspaceIdForSession(uiWorkspace, id) : undefined;
							if (isCurrent) await releaseOpenSidebarSession(ctx, id);
							const result = await callDesktopRPC(ctx.connection, "deleteSession", { sessionId: id }, undefined);
							if (!result?.ok) {
								const error = new Error(result?.error?.message || t("bridge.session_delete_failed", ""));
								error.code = result?.error?.code || "desktop-bridge/delete-failed";
								throw error;
							}
							if (isCurrent && typeof uiWorkspace?.startSession === "function") await uiWorkspace.startSession(workspaceId);
						} else {
							const uiWorkspace = typeof ctx?.get === "function" ? ctx.get("uiWorkspace") : ctx?.uiWorkspace;
							if (typeof uiWorkspace?.unarchiveSession !== "function") throw new Error("unarchive unavailable");
							await uiWorkspace.unarchiveSession(id);
						}
						completed += 1;
						selected.delete(id);
						if (row?.parentElement) row.remove();
					} catch (error) {
						failed.push({ id, title, error });
						// A missing id cannot succeed on retry and otherwise stays checked,
						// so every later batch reports the same ghost failure.
						if (deleting && error?.code === "desktop-bridge/delete-not-found") selected.delete(id);
					}
					progress.update(index + 1, title);
					decorate();
				}
				busy = false;
				activeProgress = null;
				progress.finish(completed, failed);
				schedule();
			};
			const onSettingChange = (event) => { deleteEnabled = event.detail !== false; schedule(); };
			window.addEventListener(DELETE_SESSION_ACTIONS_EVENT, onSettingChange);
			const observer = new MutationObserver((records) => {
				if (!legacyArchivedSettingsScope()) return;
				if (!hasRelevantArchivedMutation(records)) return;
				schedule();
			});
			observer.observe(document.documentElement, { childList: true, subtree: true });
			schedule();
			return () => {
				window.removeEventListener(DELETE_SESSION_ACTIONS_EVENT, onSettingChange);
				observer.disconnect();
				activeProgress?.close();
				for (const toolbar of document.querySelectorAll("[" + ARCHIVED_BATCH_ATTRIBUTE + "]")) {
					if (isFirstClassArchivedPage(toolbar)) continue;
					toolbar.remove();
				}
				for (const checkbox of document.querySelectorAll("[" + ARCHIVED_BATCH_ROW_SELECT_ATTRIBUTE + "]")) {
					if (isFirstClassArchivedPage(checkbox)) continue;
					checkbox.remove();
				}
				selected.clear();
			};
		}

		function archivedRelativeTime(updatedAt, now) {
			const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
			const diff = Math.max(0, now - updatedAt);
			if (diff < MIN) return { unit: "now", n: 0 };
			if (diff < HOUR) return { unit: "minutes", n: Math.floor(diff / MIN) };
			if (diff < DAY) return { unit: "hours", n: Math.floor(diff / HOUR) };
			if (diff < 30 * DAY) return { unit: "days", n: Math.floor(diff / DAY) };
			if (diff < 365 * DAY) return { unit: "months", n: Math.floor(diff / (30 * DAY)) };
			return { unit: "years", n: Math.floor(diff / (365 * DAY)) };
		}
		function archivedTimeLabel(updatedAt, now, sectionT) {
			const { unit, n } = archivedRelativeTime(updatedAt, now);
			return unit === "now" ? sectionT("time.now") : sectionT("time." + unit, { n });
		}
		function archivedMatches(row, normalizedQuery) {
			return normalizedQuery.length === 0
				|| row.title.toLowerCase().includes(normalizedQuery)
				|| row.workspace.toLowerCase().includes(normalizedQuery);
		}
		function archivedSearchIcon() {
			return jsx("svg", {
				width: "16",
				height: "16",
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": "true",
				children: jsx("path", {
					d: "M11.5 11.5L14.5 14.5M7 12A5 5 0 1 1 7 2a5 5 0 0 1 0 10Z",
					stroke: "currentColor",
					strokeWidth: "1.5",
					strokeLinecap: "round"
				})
			});
		}

		/**
		 * First-class Archived Sessions settings page (replaces the dropped
		 * @deepseek-ai/dsh-client-ui-settings-unarchive-sessions on 0.1.7).
		 * Official list/search/unarchive UX plus desktop-bridge batch select /
		 * unarchive / delete — one coherent page, same data-* hooks tests rely on.
		 */
		function ArchivedSessionsSection(props) {
			const sectionT = typeof props.t === "function" ? props.t : ((key, vars) => {
				let text = ARCHIVED_SESSIONS_EN[key] || key;
				if (vars && typeof vars === "object") {
					for (const [name, value] of Object.entries(vars)) {
						text = String(text).split("{" + name + "}").join(value == null ? "" : String(value));
					}
				}
				return text;
			});
			const useSessions = typeof props.useSessions === "function" ? props.useSessions : null;
			const useWorkspaces = typeof props.useWorkspaces === "function" ? props.useWorkspaces : null;
			const unarchive = typeof props.unarchive === "function" ? props.unarchive : async () => {};
			const deleteOne = typeof props.deleteSession === "function" ? props.deleteSession : null;
			const sessions = useSessions ? useSessions((state) => state) : { phase: "ready", byId: {} };
			const workspaces = useWorkspaces ? useWorkspaces((state) => state.items) : [];
			const archivedSessionIds = useWorkspaces ? useWorkspaces((state) => state.archivedSessionIds) : [];
			const [query, setQuery] = react.useState("");
			const [selected, setSelected] = react.useState(() => new Set());
			const [busy, setBusy] = react.useState(false);
			const [deleteEnabled, setDeleteEnabled] = react.useState(
				typeof window === "undefined" ? true : window[DELETE_SESSION_ACTIONS_GLOBAL] !== false
			);
			react.useEffect(() => {
				if (typeof window === "undefined" || typeof window.addEventListener !== "function") return undefined;
				const onChange = (event) => setDeleteEnabled(event.detail !== false);
				window.addEventListener(DELETE_SESSION_ACTIONS_EVENT, onChange);
				return () => window.removeEventListener(DELETE_SESSION_ACTIONS_EVENT, onChange);
			}, []);
			const ungrouped = sectionT("ungrouped");
			const summaries = sessions?.byId || {};
			const rows = react.useMemo(() => {
				const owners = new Map();
				for (const workspace of workspaces || []) {
					for (const id of workspace.sessionIds || []) owners.set(id, workspace.title || workspace.name || workspace.path || "");
				}
				const ids = Array.isArray(archivedSessionIds) ? archivedSessionIds : [...(archivedSessionIds || [])];
				return [...ids].reverse().flatMap((id) => {
					const summary = summaries[id];
					if (summary === void 0) return [];
					return [{
						id,
						title: summary.displayTitle || summary.title || id,
						workspace: owners.get(id) || ungrouped,
						updatedAt: summary.updatedAt || 0
					}];
				});
			}, [archivedSessionIds, workspaces, summaries, ungrouped]);
			const visible = react.useMemo(
				() => rows.filter((row) => archivedMatches(row, query.trim().toLowerCase())),
				[rows, query]
			);
			react.useEffect(() => {
				const visibleIds = new Set(visible.map((row) => row.id));
				setSelected((prev) => {
					let changed = false;
					const next = new Set();
					for (const id of prev) {
						if (visibleIds.has(id) || rows.some((row) => row.id === id)) next.add(id);
						else changed = true;
					}
					return changed ? next : prev;
				});
			}, [visible, rows]);

			const toggleOne = (id, checked) => {
				setSelected((prev) => {
					const next = new Set(prev);
					if (checked) next.add(id);
					else next.delete(id);
					return next;
				});
			};
			const toggleAllVisible = (checked) => {
				setSelected((prev) => {
					const next = new Set(prev);
					for (const row of visible) {
						if (checked) next.add(row.id);
						else next.delete(row.id);
					}
					return next;
				});
			};
			const selectedInListOrder = () => {
				const rank = new Map(visible.map((row, index) => [row.id, index]));
				return [...selected].filter((id) => rank.has(id)).sort((a, b) => rank.get(a) - rank.get(b));
			};

			const runBatch = async (kind) => {
				if (busy) return;
				const ids = selectedInListOrder();
				if (ids.length === 0) return;
				const deleting = kind === "delete";
				if (deleting && !deleteOne) return;
				const confirmed = await requestDeleteSessionConfirmation(
					deleting ? t("bridge.archived_batch_delete_confirm", ids.length) : t("bridge.archived_batch_unarchive_confirm", ids.length),
					{
						title: deleting ? t("bridge.archived_batch_delete_title") : t("bridge.archived_batch_unarchive_title"),
						action: deleting ? t("bridge.archived_batch_delete") : t("bridge.archived_batch_unarchive"),
						danger: deleting
					}
				);
				if (!confirmed) return;
				setBusy(true);
				const progress = archivedBatchProgress(kind, ids.length);
				const failed = [];
				let completed = 0;
				const titleOf = (id) => rows.find((row) => row.id === id)?.title || id;
				for (const [index, id] of ids.entries()) {
					const title = titleOf(id);
					progress.update(index, title);
					try {
						if (deleting) await deleteOne(id);
						else await unarchive(id);
						completed += 1;
						setSelected((prev) => {
							const next = new Set(prev);
							next.delete(id);
							return next;
						});
					} catch (error) {
						failed.push({ id, title, error });
						if (deleting && error?.code === "desktop-bridge/delete-not-found") {
							setSelected((prev) => {
								const next = new Set(prev);
								next.delete(id);
								return next;
							});
						}
					}
					progress.update(index + 1, title);
				}
				setBusy(false);
				progress.finish(completed, failed);
			};

			const onUnarchiveOne = (row) => {
				unarchive(row.id).catch((reason) => {
					console.warn("session unarchive rejected:", reason);
				});
			};
			const onDeleteOne = async (row) => {
				if (!deleteOne || busy) return;
				if (!(await requestDeleteSessionConfirmation(t("bridge.session_delete_confirm")))) return;
				setBusy(true);
				try {
					await deleteOne(row.id);
					setSelected((prev) => {
						const next = new Set(prev);
						next.delete(row.id);
						return next;
					});
				} catch (error) {
					const message = t("bridge.session_delete_failed", desktopErrorMessage(error));
					await requestDeleteSessionConfirmation(message, {
						title: t("bridge.session_delete_title"),
						action: t("bridge.session_delete_dismiss"),
						danger: false,
						dismissOnly: true
					});
				} finally {
					setBusy(false);
				}
			};

			if (!useSessions || sessions.phase !== "ready") {
				return jsx("p", { className: "dshDesktopArchivedStatus", children: sectionT("loading") });
			}
			const now = Date.now();
			const archived = (Array.isArray(archivedSessionIds) ? archivedSessionIds.length : (archivedSessionIds?.length || 0)) > 0;
			const selectedCount = selected.size;
			const selectedVisible = visible.filter((row) => selected.has(row.id)).length;
			const allVisibleSelected = visible.length > 0 && selectedVisible === visible.length;
			const someVisibleSelected = selectedVisible > 0 && selectedVisible < visible.length;
			const deleteLabel = (() => {
				const deleteLocale = localeCode === "zh-CN" ? "zh" : (DELETE_SESSION_MENU_LABELS[localeCode] ? localeCode : "en");
				return DELETE_SESSION_MENU_LABELS[deleteLocale] || DELETE_SESSION_MENU_LABELS.en;
			})();

			return jsxs("div", {
				className: "dshDesktopArchivedSection",
				[ARCHIVED_SESSIONS_PAGE_ATTRIBUTE]: "",
				children: [
					jsxs("div", {
						className: "dshDesktopArchivedSearch",
						children: [
							archivedSearchIcon(),
							jsx("input", {
								type: "search",
								value: query,
								placeholder: sectionT("search"),
								"aria-label": sectionT("search"),
								onChange: (event) => setQuery(event.currentTarget.value)
							})
						]
					}),
					visible.length > 0 ? jsxs("div", {
						className: "dshDesktopArchivedBatch",
						[ARCHIVED_BATCH_ATTRIBUTE]: "",
						children: [
							jsxs("label", {
								children: [
									jsx("input", {
										type: "checkbox",
										[ARCHIVED_BATCH_SELECT_ALL_ATTRIBUTE]: "",
										"aria-label": t("bridge.archived_batch_select_all"),
										checked: allVisibleSelected,
										ref: (node) => { if (node) node.indeterminate = someVisibleSelected; },
										disabled: busy || visible.length === 0,
										onChange: (event) => toggleAllVisible(event.target.checked)
									}),
									jsx("span", { children: t("bridge.archived_batch_select_all") })
								]
							}),
							jsx("span", {
								[ARCHIVED_BATCH_COUNT_ATTRIBUTE]: "",
								children: t("bridge.archived_batch_selected", selectedCount)
							}),
							jsxs("div", {
								"data-dsh-archived-batch-actions": "",
								children: [
									jsx("button", {
										type: "button",
										[ARCHIVED_BATCH_UNARCHIVE_ATTRIBUTE]: "",
										disabled: busy || selectedCount === 0,
										onClick: () => { void runBatch("unarchive"); },
										children: t("bridge.archived_batch_unarchive")
									}),
									deleteEnabled ? jsx("button", {
										type: "button",
										[ARCHIVED_BATCH_DELETE_ATTRIBUTE]: "",
										disabled: busy || selectedCount === 0,
										onClick: () => { void runBatch("delete"); },
										children: t("bridge.archived_batch_delete")
									}) : null
								]
							})
						]
					}) : null,
					!archived ? jsx("p", { className: "dshDesktopArchivedStatus", children: sectionT("empty") }) : null,
					archived && rows.length === 0 ? jsx("p", { className: "dshDesktopArchivedStatus", children: sectionT("unavailable") }) : null,
					rows.length > 0 && visible.length === 0 ? jsx("p", { className: "dshDesktopArchivedStatus", children: sectionT("emptySearch") }) : null,
					visible.length > 0 ? jsx("ul", {
						className: "dshDesktopArchivedList",
						children: visible.map((row) => jsxs("li", {
							className: "dshDesktopArchivedRow",
							[ARCHIVED_SESSIONS_ROW_ATTRIBUTE]: "",
							"data-session-id": row.id,
							children: [
								jsx("input", {
									type: "checkbox",
									[ARCHIVED_BATCH_ROW_SELECT_ATTRIBUTE]: "",
									[ARCHIVED_BATCH_ROW_SELECT_ID_ATTRIBUTE]: row.id,
									"aria-label": row.id,
									checked: selected.has(row.id),
									disabled: busy,
									onClick: (event) => event.stopPropagation(),
									onChange: (event) => toggleOne(row.id, event.target.checked)
								}),
								jsxs("span", {
									className: "dshDesktopArchivedIdentity",
									children: [
										jsx("span", { className: "dshDesktopArchivedTitle", children: row.title }),
										jsx("span", {
											className: "dshDesktopArchivedMeta",
											children: [row.workspace, archivedTimeLabel(row.updatedAt, now, sectionT)].join(" · ")
										})
									]
								}),
								jsx("button", {
									type: "button",
									className: "dshDesktopArchivedAction",
									"aria-label": sectionT("unarchiveNamed", { title: row.title }),
									disabled: busy,
									onClick: () => onUnarchiveOne(row),
									children: sectionT("unarchive")
								}),
								deleteEnabled && deleteOne ? jsx("button", {
									type: "button",
									className: "dshDesktopArchivedAction dshDesktopArchivedActionDanger",
									[ARCHIVED_DELETE_SESSION_ATTRIBUTE]: "",
									"data-dsh-delete-archived-id": row.id,
									"aria-label": deleteLabel,
									disabled: busy,
									onClick: () => { void onDeleteOne(row); },
									children: deleteLabel
								}) : null
							]
						}, row.id))
					}) : null
				]
			});
		}

		const desktopSettingsCacheByConnection = typeof WeakMap === "function" ? new WeakMap() : null;
		const fallbackDesktopSettingsCache = {
			status: null,
			prefs: null,
			update: null,
			appVersion: "",
			link: "reconnecting",
			draft: null,
			draftSeeded: false
		};
		function getDesktopSettingsCache(connection) {
			if (!desktopSettingsCacheByConnection || !connection || (typeof connection !== "object" && typeof connection !== "function")) {
				return fallbackDesktopSettingsCache;
			}
			let entry = desktopSettingsCacheByConnection.get(connection);
			if (!entry) {
				entry = {
					status: null,
					prefs: null,
					update: null,
					appVersion: "",
					link: "reconnecting",
					draft: null,
					draftSeeded: false
				};
				desktopSettingsCacheByConnection.set(connection, entry);
			}
			return entry;
		}

		const CLI_RELEASE_NPM = "https://www.npmjs.com/package/@deepseek-ai/dsh";
		const CLI_RELEASE_GITHUB = "https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v";
		const CLI_RELEASE_TAGS = ["latest", "next", "alpha"];
		const CLI_ICON_PATHS = {
			up: "M8 13V3m-4 4 4-4 4 4", chevron: "m4 6 4 4 4-4", check: "m3 8 3 3 7-7",
			refresh: "M13 2v5H8m4.5-.5a5 5 0 1 0 .1 4", history: "M2 8a6 6 0 1 1 1.7 4.2M2 4v4h4m2-3v3l2.5 1.5",
			external: "M9 2h5v5m0-5L7 9m6 0v5H2V3h5", right: "m6 4 4 4-4 4",
			info: "M8 7.5v3.5m0-6v.1M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2Z"
		};
		function cliIcon(name) {
			return jsx("svg", { "aria-hidden": true, viewBox: "0 0 16 16", fill: "none", children: jsx("path", { d: CLI_ICON_PATHS[name], stroke: "currentColor", strokeWidth: 1.35, strokeLinecap: "round", strokeLinejoin: "round" }) });
		}

		function useCLIVersionCheck(call, connected, local) {
			const [check, setCheck] = react.useState({});
			const controllerRef = react.useRef(null);
			const run = react.useCallback((force = false) => {
				if (!connected) return;
				controllerRef.current?.abort();
				const controller = new AbortController();
				controllerRef.current = controller;
				setCheck((prev) => ({ local, loading: true, result: prev.local === local ? prev.result : undefined }));
				void call("cliVersions", { refresh: force }, controller.signal).then((result) => {
					if (!controller.signal.aborted) setCheck({ local, result, checked: force });
				}, (error) => {
					if (!controller.signal.aborted) setCheck({ local, error: error?.status === 404 ? "unsupported" : "failed" });
				});
			}, [call, connected, local]);
			react.useEffect(() => {
				if (local) run();
				return () => controllerRef.current?.abort();
			}, [run, local]);
			return { ...(check.local === local ? check : {}), refresh: run };
		}

		function cliVersionLabel(check, channel, tag, connected) {
			if (!connected) return t("bridge.cli_history");
			if (check.loading) return t("bridge.cli_checking");
			if (check.error) return t(check.error === "unsupported" ? "bridge.cli_history" : "bridge.cli_check_failed");
			switch (channel?.state) {
				case "available": return t("bridge.cli_available", channel.target);
				case "current": return t("bridge.cli_current", tag);
				case "ahead": return t("bridge.cli_ahead");
				default: return t("bridge.cli_history");
			}
		}

		function cliReleaseBlocks(body, locale) {
			// 上游目前用带 cn/en 锚点的 HTML 标题区分语言；只提取文字，不解析或注入 HTML。
			const lines = body.split(/\r?\n/);
			const languageHeading = /^<h[1-6]\s+id="(cn|en)-[^"<>]+">([^<>]+)<\/h[1-6]>$/i;
			const cn = lines.findIndex((line) => languageHeading.exec(line.trim())?.[1] === "cn");
			const en = lines.findIndex((line) => languageHeading.exec(line.trim())?.[1] === "en");
			const bilingual = cn >= 0 && en > cn;
			const source = bilingual ? (locale.startsWith("zh") ? lines.slice(0, en) : lines.slice(en)) : lines;
			const blocks = [];
			for (const raw of source) {
				const line = raw.trim();
				if (!line || /^\[中文\]\(#.+\).*\[English\]\(#.+\)$/.test(line) || /^Full Changelog:/i.test(line)) continue;
				const heading = languageHeading.exec(line)?.[2] || /^#{1,6}\s+(.+)$/.exec(line)?.[1];
				const bullet = /^(?:[-*+]\s+|\d+\.\s+)(.+)$/.exec(line)?.[1];
				const text = (heading || bullet || line).replace(/\[([^\[\]\n]+)\]\([^\s)]+\)/g, "$1").replace(/`([^`]+)`|\*\*([^*]+)\*\*/g, "$1$2");
				if (bullet) {
					const prev = blocks[blocks.length - 1];
					if (prev?.kind === "ul") prev.items.push(text);
					else blocks.push({ kind: "ul", items: [text] });
				} else blocks.push({ kind: heading ? "h4" : "p", text });
			}
			return blocks;
		}

		function cliExternalLink(href, label) {
			return jsxs("a", { className: "dshCLIExternal", href, target: "_blank", rel: "noopener noreferrer", children: [label, cliIcon("external")] });
		}

		function useCLIReleaseTag(call, connected, cache) {
			const [tag, setTag] = react.useState(CLI_RELEASE_TAGS[0]);
			const [ready, setReady] = react.useState(false);
			const [saving, setSaving] = react.useState(false);
			const [saveFailed, setSaveFailed] = react.useState(false);
			react.useEffect(() => {
				if (!connected) return;
				const controller = new AbortController();
				void (async () => {
					try {
						// 设置页关闭后仍让已有写入完成，重新打开时先等它落盘。
						await cache.cliTagSave?.catch(() => {});
						if (controller.signal.aborted) return;
						const value = await call("cliReleaseTag", {}, controller.signal);
						if (!controller.signal.aborted && !cache.cliTagSave && CLI_RELEASE_TAGS.includes(value?.tag)) setTag(value.tag);
					} catch (_) { /* 旧桥联没有此端点，保留当前选择。 */ }
					finally { if (!controller.signal.aborted) setReady(true); }
				})();
				return () => controller.abort();
			}, [call, connected, cache]);

			const canSelect = connected && ready && !saving;
			const select = async (item) => {
				if (!canSelect || cache.cliTagSave || item === tag || !CLI_RELEASE_TAGS.includes(item)) return false;
				setSaving(true);
				setSaveFailed(false);
				const pending = call("setCLIReleaseTag", { tag: item });
				cache.cliTagSave = pending;
				try {
					const value = await pending;
					if (value?.tag !== item) throw new Error("Invalid CLI tag acknowledgement");
					setTag(item);
					return true;
				} catch (_) {
					setSaveFailed(true);
					return false;
				} finally {
					delete cache.cliTagSave;
					setSaving(false);
				}
			};
			return { tag, ready, canSelect, select, saveFailed };
		}

		function CLIVersionReader({ call, connected, check, channel, tag, setTag, canSelectTag, tagSaveFailed, panelId, active }) {
			const notesCache = react.useRef(new Map()).current;
			const [chosen, setChosen] = react.useState("");
			const [note, setNote] = react.useState({});
			const [retry, setRetry] = react.useState(0);
			const [guide, setGuide] = react.useState(false);
			const [copy, setCopy] = react.useState("");
			const versions = channel?.versions || [];
			const selected = versions.find((row) => row.version === chosen) || versions[0];
			const version = selected?.version;
			const published = selected?.published;
			react.useEffect(() => {
				if (!active || !connected || !version || !published) return;
				if (notesCache.has(version)) {
					setNote({ version, body: notesCache.get(version) });
					return;
				}
				const controller = new AbortController();
				setNote({ version });
				void call("cliReleaseNotes", { version }, controller.signal).then((payload) => {
					if (controller.signal.aborted) return;
					const body = typeof payload?.body === "string" ? payload.body : "";
					if (body) {
						if (notesCache.size >= 32) notesCache.delete(notesCache.keys().next().value);
						notesCache.set(version, body);
					}
					setNote({ version, body });
				}, () => {
					if (!controller.signal.aborted) setNote({ version, error: true });
				});
				return () => controller.abort();
			}, [call, active, connected, version, published, retry, notesCache]);

			const statusKey = !connected ? "bridge.cli_disconnected"
				: check.loading ? "bridge.cli_checking"
				: check.error ? (check.error === "unsupported" ? "bridge.cli_unsupported" : "bridge.cli_check_failed")
				: channel?.state === "missing" ? "bridge.cli_missing"
				: channel?.state === "ahead" ? "bridge.cli_no_downgrade"
				: channel?.state === "unknown" ? "bridge.cli_unknown"
				: check.checked && channel?.state === "available" ? "bridge.cli_available"
				: !channel ? "bridge.cli_checking" : "";
			const canGuide = connected && channel?.state === "available";
			const command = canGuide ? `npm install -g @deepseek-ai/dsh@${channel.target}` : "";
			const formattedDate = selected?.publishedAt ? new Intl.DateTimeFormat(currentLocale() || "en", { dateStyle: "long" }).format(new Date(selected.publishedAt)) : "";
			const noteBody = note.version === version ? note.body : undefined;
			const noteError = note.version === version && note.error;
			const blocks = noteBody ? cliReleaseBlocks(noteBody, currentLocale()) : [];
			const noteStatus = !published ? "bridge.cli_notes_local" : noteError ? "bridge.cli_notes_failed"
				: noteBody === undefined ? "bridge.cli_notes_loading" : blocks.length === 0 ? "bridge.cli_notes_missing" : "";
			const rowLabel = (row) => row.current ? t("bridge.cli_installed") : row.version === channel.target ? t("bridge.cli_tag_target") : "";
			const checkLabel = t("btn.check_update");
			return jsxs("section", { className: "dshCLIReader", id: panelId, hidden: !active, "aria-labelledby": `${panelId}-title`, children: [
				jsxs("div", { className: "dshCLIReaderHead", children: [
					jsxs("h3", { id: `${panelId}-title`, children: [cliIcon("history"), t("bridge.cli_history")] }),
					jsxs("div", { className: "dshCLIControls", children: [
						jsx("span", { "aria-hidden": true, children: t("bridge.cli_tags") }),
						jsx("div", { className: "dshCLITags", role: "group", "aria-label": t("bridge.cli_tags"), children: CLI_RELEASE_TAGS.map((item) => jsxs("button", {
							type: "button", "aria-pressed": item === tag, "aria-disabled": !canSelectTag,
							onClick: async () => { if (await setTag(item)) { setChosen(""); setGuide(false); setCopy(""); } }, children: [cliIcon("check"), item]
						}, item)) }),
						jsx("button", { type: "button", className: "dshCLIRefresh", title: checkLabel, "aria-label": checkLabel, "aria-disabled": !connected || Boolean(check.loading),
							"data-loading": check.loading || undefined, onClick: () => { if (connected && !check.loading) check.refresh(true); }, children: cliIcon("refresh") })
					] })
				] }),
				tagSaveFailed ? jsx("div", { className: "dshCLIFeedback", role: "status", children: t("bridge.cli_tag_save_failed") }) : null,
				statusKey || check.error ? jsxs("div", { className: "dshCLIFeedback", role: "status", children: [
					t(statusKey, statusKey === "bridge.cli_available" ? channel.target : tag),
					check.error ? cliExternalLink(CLI_RELEASE_NPM, t("bridge.cli_open_npm")) : null
				] }) : null,
				connected && selected ? jsxs("div", { className: "dshCLIGrid", children: [
					jsxs("nav", { className: "dshCLIRail", "aria-label": t("bridge.cli_history"), children: [
						jsx("div", { className: "dshCLIRailCaption", children: t("bridge.cli_count", versions.length) }),
						jsx("ol", { children: versions.map((row) => jsx("li", { children: jsxs("button", { type: "button", "aria-current": row.version === version ? "true" : undefined,
							"data-installed": row.current || undefined, onClick: () => setChosen(row.version), children: [
								jsx("i", { "aria-hidden": true }), jsx("span", { children: row.version }), rowLabel(row) ? jsx("small", { children: rowLabel(row) }) : null
							] }) }, row.version)) }),
						jsxs("label", { className: "dshCLICompactPicker", children: [t("bridge.cli_pick"), jsx("select", { value: version, onChange: (event) => setChosen(event.target.value), children: versions.map((row) => jsx("option", {
							value: row.version, children: rowLabel(row) ? `${row.version} · ${rowLabel(row)}` : row.version
						}, row.version)) })] })
					] }),
					jsxs("article", { className: "dshCLINotes", "aria-labelledby": `${panelId}-version`, children: [
						jsxs("header", { children: [
							jsxs("div", { children: [jsx("h4", { id: `${panelId}-version`, children: version }), formattedDate ? jsx("time", { dateTime: selected.publishedAt, children: t("bridge.cli_published", formattedDate) }) : null] }),
							published && (blocks.length || noteError) ? cliExternalLink(CLI_RELEASE_GITHUB + encodeURIComponent(version), t("bridge.cli_open_notes")) : null
						] }),
						jsx("div", { className: "dshCLINoteBody", "aria-live": "polite", children: noteStatus ? jsxs("div", { className: "dshCLIFeedback", children: [
							t(noteStatus), noteError ? jsx("button", { type: "button", className: "dshCLILinkButton", onClick: () => { setNote({ version }); setRetry((value) => value + 1); }, children: checkLabel }) : null,
							published && !noteError && noteBody !== undefined ? cliExternalLink(`${CLI_RELEASE_NPM}/v/${encodeURIComponent(version)}`, t("bridge.cli_open_npm")) : null
						] }) : blocks.map((block, index) => block.kind === "ul"
							? jsx("ul", { children: block.items.map((item, i) => jsx("li", { children: item }, i)) }, index)
							: jsx(block.kind === "h4" ? "h5" : "p", { children: block.text }, index)) })
					] })
				] }) : null,
				jsxs("footer", { className: "dshCLIReaderFoot", children: [
					jsxs("span", { children: [cliIcon("info"), t("bridge.cli_read_only")] }),
					canGuide ? jsxs("button", { type: "button", className: "dshCLILinkButton", "aria-expanded": guide, "aria-controls": `${panelId}-guide`, onClick: () => { setGuide(!guide); setCopy(""); }, children: [t("bridge.cli_guide"), cliIcon("right")] }) : null
				] }),
				canGuide ? jsxs("div", { className: "dshCLIGuide", id: `${panelId}-guide`, hidden: !guide, children: [
					jsx("strong", { children: t("bridge.cli_guide_title") }),
					jsx("p", { children: t("bridge.cli_guide_npm") }),
					jsxs("div", { children: [jsx("code", { children: command }), jsx("button", { type: "button", className: "dshDesktopBridgeSelector", onClick: async () => {
						try { await navigator.clipboard.writeText(command); setCopy("bridge.cli_copied"); }
						catch (_) { setCopy("bridge.cli_copy_failed"); }
					}, children: t("bridge.cli_copy") })] }),
					jsx("p", { children: t("bridge.cli_guide_other") }),
					jsx("span", { role: "status", children: copy ? t(copy) : "" })
				] }) : null
			] });
		}

		function DesktopSettingsTab({ connection }) {
			installStyle();
			const cache = getDesktopSettingsCache(connection);
			const [status, setStatus] = react.useState(() => cache.status);
			const [prefs, setPrefs] = react.useState(() => cache.prefs);
			const [update, setUpdate] = react.useState(() => cache.update);
			const [appVersion, setAppVersion] = react.useState(() => cache.appVersion || "");
			const [link, setLink] = react.useState(() => cache.link || "reconnecting");
			const [message, setMessage] = react.useState("");
			const [messageKind, setMessageKind] = react.useState("error");
			const [pending, setPending] = react.useState(false);
			const [installingUpdate, setInstallingUpdate] = react.useState(false);
			const [draft, setDraft] = react.useState(() => cache.draft || { executable: "", home: "", workspace: "" });
			const [pathsOpen, setPathsOpen] = react.useState(false);
			const [statusOpen, setStatusOpen] = react.useState(false);
			const [cliOpen, setCLIOpen] = react.useState(false);
			const cliPanelId = react.useId();
			const cliButton = react.useRef(null);
			const focusCLI = react.useRef(false);
			const [, setCatalogTick] = react.useState(0);
			const catalogShortcuts = desktopShortcutsController.getCatalogSnapshot();
			const [transport, setTransport] = react.useState(typeof window !== "undefined" ? window[TRANSPORT_STATE_GLOBAL] : undefined);
			react.useEffect(() => desktopShortcutsController.subscribeCatalog(() => {
				setCatalogTick((tick) => tick + 1);
			}), []);
			const backoffRef = react.useRef(1000);
			const timerRef = react.useRef(null);
			const linkRef = react.useRef(link);
			const installingUpdateRef = react.useRef(false);
			const draftSeededRef = react.useRef(Boolean(cache.draftSeeded));
			const draftDirtyRef = react.useRef(false);
			linkRef.current = link;

			const call = react.useCallback(async (endpoint, payload, signal) => {
				const result = await callDesktopRPC(connection, endpoint, payload, signal);
				if (!result.ok) {
					const err = new Error(desktopErrorMessage(result.error));
					err.code = result.error?.code;
					err.status = result.error?.details?.status;
					throw err;
				}
				return result.value;
			}, [connection]);

			const refresh = react.useCallback(async (signal, opts = {}) => {
				if (installingUpdateRef.current) return;
				const syncDraft = opts.syncDraft === true || (!draftSeededRef.current && !draftDirtyRef.current);
				const clearMessage = opts.clearMessage === true;
				try {
					await ensureDesktopHandshake(connection);
					if (installingUpdateRef.current) return;
					setTransport(typeof window !== "undefined" ? window[TRANSPORT_STATE_GLOBAL] : undefined);
					const [nextStatus, nextPrefs, nextUpdate, versionPayload] = await Promise.all([
						call("status", {}, signal),
						call("prefs", {}, signal),
						call("updateStatus", {}, signal),
						call("appVersion", {}, signal)
					]);
					if (installingUpdateRef.current) return;
					cache.status = nextStatus;
					cache.prefs = nextPrefs;
					cache.update = nextUpdate;
					cache.appVersion = versionPayload?.version || "";
					cache.link = "connected";
					setStatus(nextStatus);
					setPrefs(nextPrefs);
					publishDeleteSessionActions(nextPrefs);
					publishHoverMessageActions(nextPrefs);
					publishPromptOverlayLanguage(nextPrefs);
					publishPromptOverlayMaxLines(nextPrefs);
					publishChatContentVisibility(nextPrefs);
					publishEyeCareTheme(nextPrefs);
					publishFullAgentPresets(nextPrefs);
					publishThemePreference(nextPrefs);
					desktopShortcutsController.publishHostPrefs(nextPrefs);
					setUpdate(nextUpdate);
					setAppVersion(versionPayload?.version || "");
					if (syncDraft) {
						const options = nextStatus?.options || {};
						const nextDraft = {
							executable: options.executable || "",
							home: options.home || "",
							workspace: options.workspace || ""
						};
						cache.draft = nextDraft;
						cache.draftSeeded = true;
						setDraft(nextDraft);
						draftSeededRef.current = true;
						draftDirtyRef.current = false;
					}
					setLink("connected");
					backoffRef.current = 1000;
					if (clearMessage) setMessage("");
				} catch (error) {
					if (error?.name === "AbortError" || installingUpdateRef.current) return;
					const nextLink = classifyLinkError(error);
					cache.link = nextLink;
					setLink(nextLink);
					setMessage(error?.message || t("bridge.err_read_status"));
					setMessageKind("error");
				}
			}, [call]);

			// Stable poller: do not restart when link flips (that caused settings flash).
			react.useEffect(() => {
				const controller = new AbortController();
				const tick = () => {
					if (controller.signal.aborted || installingUpdateRef.current) return;
					void refresh(controller.signal, { clearMessage: false }).finally(() => {
						if (controller.signal.aborted || installingUpdateRef.current) return;
						const connectedNow = linkRef.current === "connected";
						const delay = connectedNow ? 2500 : Math.min(backoffRef.current, 15000);
						if (!connectedNow) backoffRef.current = Math.min(backoffRef.current * 1.7, 15000);
						timerRef.current = setTimeout(tick, delay);
					});
				};
				tick();
				return () => {
					controller.abort();
					if (timerRef.current) clearTimeout(timerRef.current);
				};
			}, [refresh]);

			const processStates = new Set(["stopped", "starting", "running", "stopping", "failed"]);
			const applyInvokeValue = (endpoint, value) => {
				if (!value || typeof value !== "object") return;
				// Update payloads also have `state`; never treat them as DSH process status.
				// installUpdate returns { ok: true } rather than an update snapshot, so do not overwrite cache.update.
				const looksLikeUpdate = value.autoCheck !== undefined || value.currentVersion !== undefined || value.latestVersion !== undefined || endpoint === "setAutoCheckUpdate" || endpoint === "checkUpdate" || endpoint === "updateStatus";
				const looksLikePrefs = value.language !== undefined || value.confirmQuitWhenBusy !== undefined || value.trayEnabled !== undefined || value.closeToTray !== undefined || value.traySessionLimit !== undefined || value.deleteSessionActions !== undefined || value.hoverMessageActions !== undefined || value.chatContentVisibility !== undefined || value.eyeCareTheme !== undefined || value.fullAgentPresets !== undefined || value.themePreference !== undefined || value.promptOverlayMaxLines !== undefined || value.restoreLastSession !== undefined || value.rememberWindowSize !== undefined || value.supported !== undefined || endpoint === "setLanguage" || endpoint === "setConfirmQuitWhenBusy" || endpoint === "setTrayEnabled" || endpoint === "setCloseToTray" || endpoint === "setTraySessionLimit" || endpoint === "setDeleteSessionActions" || endpoint === "setHoverMessageActions" || endpoint === "setChatContentVisibility" || endpoint === "setEyeCareTheme" || endpoint === "setFullAgentPresets" || endpoint === "setThemePreference" || endpoint === "setPromptOverlayMaxLines" || endpoint === "setRestoreLastSession" || endpoint === "setRememberWindowSize" || endpoint === "setShortcuts" || endpoint === "prefs" || value.shortcuts !== undefined;
				const looksLikeStatus = !looksLikeUpdate && !looksLikePrefs && (value.options !== undefined || processStates.has(value.state) || endpoint === "status" || endpoint === "start" || endpoint === "restart" || endpoint === "stop" || endpoint === "reloadChat");
				if (looksLikeStatus) {
					cache.status = value;
					setStatus(value);
				}
				if (looksLikePrefs) {
					cache.prefs = value;
					setPrefs(value);
				}
				if (looksLikeUpdate) {
					cache.update = value;
					setUpdate(value);
				}
				if (value.version && endpoint === "appVersion") {
					cache.appVersion = value.version;
					setAppVersion(value.version);
				}
				publishDeleteSessionActions(value);
				publishHoverMessageActions(value);
				publishPromptOverlayLanguage(value);
				publishPromptOverlayMaxLines(value);
				publishChatContentVisibility(value);
				publishEyeCareTheme(value);
				publishFullAgentPresets(value);
				publishThemePreference(value);
				desktopShortcutsController.publishHostPrefs(value);
				if (value.path) {
					const key = endpoint === "chooseExecutable" ? "executable" : endpoint === "chooseHome" ? "home" : endpoint === "chooseWorkspace" ? "workspace" : "";
					if (key) {
						setDraft((prev) => ({ ...prev, [key]: value.path }));
						draftDirtyRef.current = false;
					}
				}
			};

			// light actions must not flip the whole page into "busy/reconnecting".
			const invoke = async (endpoint, payload, okText, opts = {}) => {
				const heavy = opts.heavy === true;
				const quiet = opts.quiet === true || endpoint === "reportCurrentSession" || endpoint === "clearLastSession" || endpoint === "setLanguage" || endpoint === "setConfirmQuitWhenBusy" || endpoint === "setTrayEnabled" || endpoint === "setCloseToTray" || endpoint === "setTraySessionLimit" || endpoint === "setDeleteSessionActions" || endpoint === "setHoverMessageActions" || endpoint === "setChatContentVisibility" || endpoint === "setEyeCareTheme" || endpoint === "setFullAgentPresets" || endpoint === "setThemePreference" || endpoint === "setPromptOverlayMaxLines" || endpoint === "setRestoreLastSession" || endpoint === "setRememberWindowSize" || endpoint === "setShortcuts" || endpoint === "setAutoCheckUpdate";
				if (!quiet) setPending(true);
				if (opts.pendingMessage) {
					setMessage(opts.pendingMessage);
					setMessageKind("ok");
				} else if (!okText && !quiet) {
					setMessage("");
				}
				try {
					const value = await call(endpoint, payload);
					applyInvokeValue(endpoint, value);
					if (endpoint === "installUpdate") {
						installingUpdateRef.current = true;
						setInstallingUpdate(true);
						if (timerRef.current) {
							clearTimeout(timerRef.current);
							timerRef.current = null;
						}
					}
					if (okText) {
						setMessage(okText);
						setMessageKind("ok");
					}
					setLink((prev) => (prev === "connected" ? prev : "connected"));
					if (heavy || opts.refresh === true) {
						await refresh(undefined, { clearMessage: false, syncDraft: heavy === true });
					}
				} catch (error) {
					setLink(classifyLinkError(error));
					setMessage(error?.message || t("bridge.err_manage"));
					setMessageKind("error");
				} finally {
					if (!quiet && !installingUpdateRef.current) setPending(false);
				}
			};

			const state = status?.state || "stopped";
			const options = status?.options || {};
			// pending alone must not paint the page as process-busy (that was the flash).
			const busy = state === "starting" || state === "stopping" || link === "reconnecting";
			const connected = link === "connected";
			const cliCheck = useCLIVersionCheck(call, connected, status?.cliVersion);
			const cliTagPref = useCLIReleaseTag(call, connected, cache);
			const cliTag = cliTagPref.tag;
			const cliChannel = cliTagPref.ready ? cliCheck.result?.channels?.[cliTag] : undefined;
			const cliVersion = status?.cliVersion && status.cliVersion !== "unknown" ? status.cliVersion : "—";
			react.useEffect(() => {
				if (!statusOpen || !focusCLI.current) return;
				focusCLI.current = false;
				cliButton.current?.focus();
			}, [statusOpen]);
			const renderCLILine = (compact) => {
				const label = cliVersionLabel(cliCheck, cliChannel, cliTag, connected);
				return jsxs("div", { className: "dshCLIInline", children: [
					jsxs("span", { className: "dshCLILocal", children: [t("bridge.cli_label"), jsx("strong", { children: cliVersion })] }),
					jsxs("button", { type: "button", className: "dshCLIEntry", ref: compact ? undefined : cliButton,
						"data-available": connected && !cliCheck.loading && cliChannel?.state === "available" || undefined,
						"aria-expanded": !compact && cliOpen, "aria-controls": compact ? `${cliPanelId}-status` : cliPanelId,
						"aria-label": label === t("bridge.cli_history") ? label : `${label} — ${t("bridge.cli_history")}`,
						onClick: () => {
							if (compact) { focusCLI.current = true; setStatusOpen(true); setCLIOpen(true); }
							else setCLIOpen((open) => !open);
						}, children: [connected && !cliCheck.loading && cliChannel?.state === "available" ? cliIcon("up") : null, label, cliIcon("chevron")] })
				] });
			};
			const enhancementDisabled = Boolean(transport && transport.compatible === false && transport.capabilities);
			const transportLabel = !transport
				? t("bridge.handshake_negotiating")
				: enhancementDisabled
					? t("bridge.handshake_incompatible")
					: (transport.mode === "http-fallback" ? t("bridge.transport_fallback") : t("bridge.transport_loopback"));
			const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || "") || /Mac OS X/.test(navigator.userAgent || "");
			const DEFAULT_SHORTCUTS = {
				openSettings: "CmdOrCtrl+,",
				closeChat: "CmdOrCtrl+w",
				quit: "CmdOrCtrl+q",
				hide: "CmdOrCtrl+h",
				hideOthers: "CmdOrCtrl+OptionOrAlt+h"
			};
			const formatAccel = (accel) => {
				if (accel == null || accel === "") return "";
				let s = String(accel);
				s = s.replace(/CmdOrCtrl\+/gi, isMac ? "⌘" : "Ctrl+");
				s = s.replace(/\bControl\+/gi, isMac ? "⌃" : "Ctrl+");
				s = s.replace(/OptionOrAlt\+/gi, isMac ? "⌥" : "Alt+");
				s = s.replace(/Alt\+/gi, isMac ? "⌥" : "Alt+");
				s = s.replace(/Shift\+/gi, isMac ? "⇧" : "Shift+");
				if (isMac) {
					s = s.replace(/\+/g, "");
					s = s.replace(/([a-z])$/i, (m) => m.toUpperCase());
				}
				return s;
			};
			const shortcutMap = Object.assign({}, DEFAULT_SHORTCUTS, prefs?.shortcuts || {});
			// 优先从 DSH 原生 ctx.shortcuts.catalog 实时读取当前生效快捷键，未挂载时回退 prefs.shortcuts。
			const boundShortcutLabel = (id) => {
				const spec = DESKTOP_HOST_SHORTCUT_SPECS.find((item) => item.prefKey === id);
				if (spec && Array.isArray(catalogShortcuts)) {
					const row = catalogShortcuts.find((entry) => entry && entry.id === spec.commandId);
					if (row && Array.isArray(row.keys)) {
						return row.keys.length > 0 ? row.keys.join("") : "";
					}
				}
				const accel = Object.prototype.hasOwnProperty.call(shortcutMap, id) ? shortcutMap[id] : (DEFAULT_SHORTCUTS[id] || "");
				if (!accel) return "";
				return formatAccel(accel) || accel;
			};
			const quitShortcutLabel = boundShortcutLabel("quit");
			const closeChatShortcutLabel = boundShortcutLabel("closeChat");
			const inlineShortcut = (id, label) => jsx("kbd", { className: "dshDesktopBridgeInlineKbd", children: label }, id);
			// The catalog hint carries {0} where the inline shortcut chip goes. Split on that
			// token so the chip keeps its kbd styling and the wording still comes from the catalog.
			const hintWithShortcut = (key, id, label) => {
				const template = t(key);
				const at = template.indexOf("{0}");
				if (at < 0) return template;
				return [template.slice(0, at), inlineShortcut(id, label), template.slice(at + 3)];
			};

			return jsxs("div", {
				className: "dshDesktopBridge",
				children: [
					jsxs("div", {
						className: "dshDesktopBridgeCard",
						children: [
						jsxs("button", {
							type: "button",
							className: "dshDesktopBridgeCardTitleButton dshDesktopBridgeStatusHeader",
							"aria-expanded": statusOpen,
							"aria-controls": `${cliPanelId}-status`,
							onClick: () => setStatusOpen((prev) => !prev),
							children: [
								jsxs("span", {
									className: "dshDesktopBridgeStatusHeaderLeft",
									children: [
										jsx("span", { children: t("bridge.card_status") }),
										jsxs("span", {
											className: "dshDesktopBridgePill",
											children: [
												jsx("span", { className: "dshDesktopBridgeDot", "data-link": link }),
												jsx("span", { children: linkLabel(link) })
											]
										}),
										jsxs("span", {
											className: "dshDesktopBridgePill",
											children: [
												jsx("span", { className: "dshDesktopBridgeDot", "data-state": state }),
												jsx("span", { children: "DSH " + stateLabel(state) })
											]
										})
									]
								}),
								jsx("span", { className: "dshDesktopBridgeCardChevron", "data-open": statusOpen ? "true" : "false", children: cliIcon("chevron") })
							]
						}),
						!statusOpen ? jsxs("div", { className: "dshCLICollapsed", children: [
							renderCLILine(true),
							jsx("button", { className: "dshDesktopBridgeSelector dshDesktopBridgeHeaderAction", type: "button", disabled: !connected || busy,
								onClick: () => void invoke("reloadChat", { executable: draft.executable, home: draft.home, workspace: draft.workspace },
									state === "running" ? t("bridge.msg_requested_restart") : t("btn.start_open_chat"), { heavy: true }),
								children: state === "running" ? t("bridge.restart_open_chat") : t("btn.start_open_chat") }),
						] }) : null,
						jsxs("div", {
							className: "dshDesktopBridgeCardBody",
							id: `${cliPanelId}-status`,
							hidden: !statusOpen,
							children: [
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("bridge.capability_title") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: transportLabel })
									]
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("bridge.connection_title") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: t("bridge.connection_desc") })
									]
								}),
								jsxs("div", {
									className: "dshDesktopBridgeControl",
									children: [
										jsxs("span", {
											className: "dshDesktopBridgeStatus",
											children: [
												jsx("span", { className: "dshDesktopBridgeDot", "data-link": link }),
												jsx("span", { children: linkLabel(link) })
											]
										}),
										jsx("button", {
											className: "dshDesktopBridgeSelector",
											type: "button",
											disabled: pending,
											onClick: () => {
												backoffRef.current = 1000;
												setLink("reconnecting");
												void refresh();
											},
											children: t("bridge.reconnect")
										})
									]
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeStack",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeStackMain",
									children: [
										jsxs("div", {
											className: "dshDesktopBridgeRowText",
											children: [
												jsx("div", { className: "dshDesktopBridgeTitle", children: t("bridge.process_title") }),
												jsx("div", { className: "dshDesktopBridgeDesc", children: options.executable ? t("bridge.cli_configured", options.executable) : t("bridge.cli_unset") }),
												renderCLILine(false),
												jsx("div", { className: "dshDesktopBridgeDesc", children: appVersion ? t("bridge.desktop_version", appVersion) : t("bridge.desktop_version", "—") })
											]
										}),
										jsxs("div", {
											className: "dshDesktopBridgeControl",
											children: [
												jsxs("span", {
													className: "dshDesktopBridgeStatus",
													children: [
														jsx("span", { className: "dshDesktopBridgeDot", "data-state": state }),
														jsx("span", { children: stateLabel(state) })
													]
												})
											]
										})
									]
								}),
								jsx(CLIVersionReader, { call, connected, check: cliCheck, channel: cliChannel, tag: cliTag,
									setTag: cliTagPref.select, canSelectTag: cliTagPref.canSelect, tagSaveFailed: cliTagPref.saveFailed,
									panelId: cliPanelId, active: statusOpen && cliOpen }),
								jsxs("div", {
									className: "dshDesktopBridgeActions",
									children: [
										jsx("button", {
											className: "dshDesktopBridgeSelector dshDesktopBridgePrimary",
											type: "button",
											disabled: !connected || busy,
											onClick: () => void invoke("reloadChat", {
												executable: draft.executable,
												home: draft.home,
												workspace: draft.workspace
											}, state === "running" ? t("bridge.msg_requested_restart") : t("bridge.msg_requested_start"), { heavy: true }),
											children: state === "running" ? t("bridge.restart_open_chat") : t("btn.start_open_chat")
										}),
										jsx("button", {
											className: "dshDesktopBridgeSelector",
											type: "button",
											disabled: !connected || pending,
											onClick: () => void invoke("openManagement", {}),
											children: t("bridge.open_cold_start")
										})
									]
								})
							]
						}),
						]
						})
						]
					}),
					jsxs("div", {
						className: "dshDesktopBridgeCard",
						children: [
						jsxs("button", {
							type: "button",
							className: "dshDesktopBridgeCardTitleButton",
							"aria-expanded": pathsOpen,
							onClick: () => setPathsOpen((prev) => !prev),
							children: [
								jsx("span", { children: t("bridge.path_label") }),
								jsx("svg", {
									className: "dshDesktopBridgeCardChevron",
									"data-open": pathsOpen ? "true" : "false",
									viewBox: "0 0 16 16",
									fill: "none",
									"aria-hidden": true,
									children: jsx("path", {
										d: "M4 6.5L8 10.5L12 6.5",
										stroke: "currentColor",
										strokeWidth: "1.5",
										strokeLinecap: "round",
										strokeLinejoin: "round"
									})
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeCardBody",
							hidden: !pathsOpen,
							children: [
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsx("div", {
									className: "dshDesktopBridgeRowText",
									children: jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.executable") })
								}),
								jsxs("div", {
									className: "dshDesktopBridgePathRow",
									children: [
										jsx("input", {
											className: "dshDesktopBridgeInput",
											value: draft.executable,
											onChange: (event) => { draftDirtyRef.current = true; setDraft((prev) => ({ ...prev, executable: event.target.value })); },
											spellCheck: false,
											autoComplete: "off"
										}),
										jsx("button", {
											className: "dshDesktopBridgeSelector",
											type: "button",
											disabled: !connected || pending,
											onClick: () => void invoke("chooseExecutable", {}, t("bridge.msg_chose_executable")),
											children: t("bridge.choose")
										})
									]
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsx("div", {
									className: "dshDesktopBridgeRowText",
									children: jsx("div", { className: "dshDesktopBridgeTitle", children: "DSH Home" })
								}),
								jsxs("div", {
									className: "dshDesktopBridgePathRow",
									children: [
										jsx("input", {
											className: "dshDesktopBridgeInput",
											value: draft.home,
											onChange: (event) => { draftDirtyRef.current = true; setDraft((prev) => ({ ...prev, home: event.target.value })); },
											spellCheck: false,
											autoComplete: "off"
										}),
										jsx("button", {
											className: "dshDesktopBridgeSelector",
											type: "button",
											disabled: !connected || pending,
											onClick: () => void invoke("chooseHome", {}, t("bridge.msg_chose_home")),
											children: t("bridge.choose")
										}),
										jsx("button", {
											className: "dshDesktopBridgeSelector",
											type: "button",
											disabled: !connected || pending,
											onClick: () => void invoke("openHome", { home: draft.home, workspace: draft.workspace }),
											children: t("bridge.open")
										})
									]
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsx("div", {
									className: "dshDesktopBridgeRowText",
									children: jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.workspace") })
								}),
								jsxs("div", {
									className: "dshDesktopBridgePathRow",
									children: [
										jsx("input", {
											className: "dshDesktopBridgeInput",
											value: draft.workspace,
											onChange: (event) => { draftDirtyRef.current = true; setDraft((prev) => ({ ...prev, workspace: event.target.value })); },
											spellCheck: false,
											autoComplete: "off"
										}),
										jsx("button", {
											className: "dshDesktopBridgeSelector",
											type: "button",
											disabled: !connected || pending,
											onClick: () => void invoke("chooseWorkspace", {}, t("bridge.msg_chose_workspace")),
											children: t("bridge.choose")
										}),
										jsx("button", {
											className: "dshDesktopBridgeSelector",
											type: "button",
											disabled: !connected || pending,
											onClick: () => void invoke("openWorkspace", { home: draft.home, workspace: draft.workspace }),
											children: t("bridge.open")
										})
									]
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("bridge.apply_paths") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: t("bridge.apply_paths_hint") })
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("button", {
										className: "dshDesktopBridgeSelector dshDesktopBridgePrimary",
										type: "button",
										disabled: !connected || busy,
										onClick: () => void invoke("reloadChat", {
											executable: draft.executable,
											home: draft.home,
											workspace: draft.workspace
										}, t("bridge.msg_applied_paths")),
										children: t("bridge.apply_paths")
									})
								})
							]
						}),
							]
						}),
						]
					}),

					jsxs("div", {
						className: "dshDesktopBridgeCard",
						children: [
						jsx("div", { className: "dshDesktopBridgeCardTitle", children: t("bridge.card_prefs") }),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsx("div", {
									className: "dshDesktopBridgeRowText",
									children: jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.language") })
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx(PillSelect, {
										value: prefs?.language || "",
										disabled: !connected || pending || !prefs,
										onChange: (language) => void invoke("setLanguage", { language }),
										options: [
											{ value: "", label: t("lang.system") },
											...(prefs?.supported || [
												{ code: "zh-CN", nativeName: "简体中文" },
												{ code: "en", nativeName: "English" }
											]).map((item) => ({ value: item.code, label: item.nativeName }))
										]
									})
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.restore_last_session") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: t("field.restore_last_session_hint") })
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": prefs?.restoreLastSession !== false,
										checked: prefs?.restoreLastSession !== false,
										disabled: !connected || pending || !prefs,
										onChange: (event) => void invoke("setRestoreLastSession", { enabled: event.target.checked })
									})
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.remember_window_size") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: t("field.remember_window_size_hint") })
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": prefs?.rememberWindowSize !== false,
										checked: prefs?.rememberWindowSize !== false,
										disabled: !connected || pending || !prefs,
										onChange: (event) => void invoke("setRememberWindowSize", { enabled: event.target.checked })
									})
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.confirm_quit") }),
										jsxs("div", { className: "dshDesktopBridgeDesc", children: quitShortcutLabel
											? hintWithShortcut("field.confirm_quit_hint_dashboard", "quit", quitShortcutLabel)
											: t("field.confirm_quit_hint_dashboard_none")
										})
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": prefs?.confirmQuitWhenBusy !== false,
										checked: prefs?.confirmQuitWhenBusy !== false,
										disabled: !connected || pending || !prefs,
										onChange: (event) => void invoke("setConfirmQuitWhenBusy", { enabled: event.target.checked })
									})
								})
							]
						}),
						// One grouped block: the master toggle decides whether the other two mean anything
						// at all, so the three tray settings read as one thing instead of three unrelated
						// rows. Only the outer row keeps a divider (below the whole group).
						jsxs("div", {
							className: "dshDesktopBridgeRow dshDesktopBridgeRowStacked",
							children: [
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.tray_enabled") }),
										jsxs("div", { className: "dshDesktopBridgeDesc", children: closeChatShortcutLabel
											? hintWithShortcut("field.tray_enabled_hint_dashboard", "closeChat", closeChatShortcutLabel)
											: t("field.tray_enabled_hint_dashboard_none")
										})
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": prefs?.trayEnabled === true,
										checked: prefs?.trayEnabled === true,
										disabled: !connected || pending || !prefs,
										onChange: (event) => void invoke("setTrayEnabled", { enabled: event.target.checked })
									})
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.tray_session_limit") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: t("field.tray_session_limit_hint_dashboard") })
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeInput",
										type: "number",
										min: 0,
										max: 20,
										value: prefs?.traySessionLimit ?? 5,
										disabled: !connected || pending || !prefs || prefs?.trayEnabled !== true,
										onChange: (event) => void invoke("setTraySessionLimit", { limit: Number(event.target.value) })
									})
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.close_to_tray") }),
										jsxs("div", { className: "dshDesktopBridgeDesc", children: quitShortcutLabel
											? hintWithShortcut("field.close_to_tray_hint_dashboard", "quit-tray", quitShortcutLabel)
											: t("field.close_to_tray_hint_dashboard_none")
										})
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": prefs?.trayEnabled === true && prefs?.closeToTray === true,
										checked: prefs?.trayEnabled === true && prefs?.closeToTray === true,
										disabled: !connected || pending || !prefs || prefs?.trayEnabled !== true,
										onChange: (event) => void invoke("setCloseToTray", { enabled: event.target.checked })
									})
								})
							]
						}),
						]
						}),
						]
					}),
					jsxs("div", {
						className: "dshDesktopBridgeCard",
						children: [
						jsx("div", { className: "dshDesktopBridgeCardTitle", children: t("bridge.card_enhancements") }),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.delete_session_actions") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: t("field.delete_session_actions_hint") })
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": prefs?.deleteSessionActions !== false,
										checked: prefs?.deleteSessionActions !== false,
										disabled: !connected || pending || !prefs || enhancementDisabled,
										onChange: (event) => void invoke("setDeleteSessionActions", { enabled: event.target.checked })
									})
								})
							]
						}),
						// One grouped block: the toggle decides whether the card exists, and the line
						// budget only means something once it does, so they belong together rather than
						// as two unrelated rows.
						// One grouped setting on two lines. Both lines are ordinary rows, so they inherit the
						// panel typography; only the outer row keeps a divider (below the whole setting).
						jsxs("div", {
							className: "dshDesktopBridgeRow dshDesktopBridgeRowStacked",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRow",
									children: [
											jsxs("div", {
												className: "dshDesktopBridgeRowText",
												children: [
													jsx("div", { className: "dshDesktopBridgeTitle", children: t("bridge.enhanced_hover_title") }),
													jsx("div", { className: "dshDesktopBridgeDesc", children: t("bridge.enhanced_hover_hint") })
												]
											}),
										jsx("div", {
											className: "dshDesktopBridgeControl",
											children: jsx("input", {
												className: "dshDesktopBridgeToggle",
												type: "checkbox",
												role: "switch",
												"aria-checked": prefs?.hoverMessageActions !== false,
												checked: prefs?.hoverMessageActions !== false,
												disabled: !connected || pending || !prefs || enhancementDisabled,
												onChange: (event) => void invoke("setHoverMessageActions", { enabled: event.target.checked })
											})
										})
									]
								}),
								// The line budget only means something while the card exists.
								prefs?.hoverMessageActions !== false
									? jsxs("div", {
										className: "dshDesktopBridgeRow",
										children: [
											jsxs("div", {
												className: "dshDesktopBridgeRowText",
												children: [
													jsx("div", { className: "dshDesktopBridgeTitle", children: t("bridge.overlay_max_lines") }),
													jsx("div", { className: "dshDesktopBridgeDesc", children: t("bridge.overlay_max_lines_hint") })
												]
											}),
											jsx("div", {
												className: "dshDesktopBridgeControl",
												// The input alone is the readout: its value is derived from the clamped pref,
												// so it already re-renders with whatever the host accepted. A separate
												// "5 行" label next to it only printed the same number twice.
												children: jsx("input", {
													className: "dshDesktopBridgeNumber",
													type: "number",
													min: String(PROMPT_OVERLAY_MIN_LINES),
													max: String(PROMPT_OVERLAY_MAX_LINES),
													step: "1",
													value: String(promptOverlayMaxLinesFromPrefs(prefs)),
													"aria-label": t("bridge.overlay_max_lines"),
													// The range the host will clamp to, so the limit is discoverable.
													title: PROMPT_OVERLAY_MIN_LINES + "–" + PROMPT_OVERLAY_MAX_LINES,
													disabled: !connected || pending || !prefs || enhancementDisabled,
													onChange: (event) => void invoke("setPromptOverlayMaxLines", { lines: Number(event.target.value) })
												})
											})
										]
									})
									: null
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.chat_content_visibility") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: t("field.chat_content_visibility_hint") })
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": prefs?.chatContentVisibility !== false,
										checked: prefs?.chatContentVisibility !== false,
										disabled: !connected || pending || !prefs || enhancementDisabled,
										onChange: (event) => void invoke("setChatContentVisibility", { enabled: event.target.checked })
									})
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.eye_care_theme") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: t("field.eye_care_theme_hint") })
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": prefs?.eyeCareTheme !== false,
										checked: prefs?.eyeCareTheme !== false,
										disabled: !connected || pending || !prefs || enhancementDisabled,
										onChange: (event) => void invoke("setEyeCareTheme", { enabled: event.target.checked })
									})
								})
							]
						}),
						jsxs("div", {
							className: "dshDesktopBridgeRow",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeRowText",
									children: [
										jsx("div", { className: "dshDesktopBridgeTitle", children: t("field.full_agent_presets") }),
										jsx("div", { className: "dshDesktopBridgeDesc", children: t("field.full_agent_presets_hint") })
									]
								}),
								jsx("div", {
									className: "dshDesktopBridgeControl",
									children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": prefs?.fullAgentPresets !== false,
										checked: prefs?.fullAgentPresets !== false,
										disabled: !connected || pending || !prefs || enhancementDisabled,
										onChange: (event) => void invoke("setFullAgentPresets", { enabled: event.target.checked })
									})
								})
							]
						})
						]
					}),
					jsxs("div", {
						className: "dshDesktopBridgeCard",
						children: [
						jsx("div", { className: "dshDesktopBridgeCardTitle", children: t("dashboard.update_title") }),
						jsxs("div", {
							className: "dshDesktopBridgeStack",
							children: [
								jsxs("div", {
									className: "dshDesktopBridgeStackMain",
									children: [
										jsxs("div", {
											className: "dshDesktopBridgeRowText",
											children: [
												jsx("div", { className: "dshDesktopBridgeTitle", children: t("dashboard.update_title") }),
												jsx("div", {
													className: "dshDesktopBridgeDesc",
													children: update?.state === "downloading"
														? t("update.downloading", update.latestVersion || "", String(Math.max(0, Math.min(100, Math.round((update.progress || 0) * 100)))))
														: update?.state === "applying" || installingUpdate
															? t("update.applying")
															: update?.latestVersion
																? t("bridge.version_latest", update.latestVersion, update.currentVersion || appVersion || "—")
																: t("bridge.version_current", update?.currentVersion || appVersion || "—")
												})
											]
										})
									]
								}),
								jsxs("div", {
									className: "dshDesktopBridgeStackMain",
									children: [
										jsxs("div", {
											className: "dshDesktopBridgeRowText",
											children: [
												jsx("div", { className: "dshDesktopBridgeTitle", children: t("dashboard.auto_check") }),
												jsx("div", { className: "dshDesktopBridgeDesc", children: t("dashboard.update_hint") })
											]
										}),
										jsx("div", {
											className: "dshDesktopBridgeControl",
											children: jsx("input", {
										className: "dshDesktopBridgeToggle",
										type: "checkbox",
										role: "switch",
										"aria-checked": update?.autoCheck !== false,
										checked: update?.autoCheck !== false,
										disabled: !connected || pending || !update,
										onChange: (event) => void invoke("setAutoCheckUpdate", { enabled: event.target.checked })
									})
										})
									]
								}),
								jsxs("div", {
									className: "dshDesktopBridgeActions",
									children: [
										jsx("button", {
											className: "dshDesktopBridgeSelector",
											type: "button",
											disabled: !connected || pending || installingUpdate,
											onClick: () => void invoke("checkUpdate", {}, t("bridge.msg_check_update")),
											children: t("btn.check_update")
										}),
										jsx("button", {
											className: "dshDesktopBridgeSelector dshDesktopBridgePrimary",
											type: "button",
											disabled: !connected || pending || installingUpdate || (update?.state !== "available" && update?.state !== "ready"),
											onClick: () => void invoke("installUpdate", {}, t("update.installing"), { pendingMessage: t("bridge.msg_install_update") }),
											children: t("btn.install_update")
										}),
										jsx("button", {
											className: "dshDesktopBridgeSelector",
											type: "button",
											disabled: !connected || pending || installingUpdate,
											onClick: () => void invoke("openReleasePage", {}),
											children: t("btn.open_release")
										})
									]
								})
							]
						}),
						]
					}),
					message ? jsx("p", { className: `dshDesktopBridgeMsg ${messageKind === "ok" ? "dshDesktopBridgeOk" : "dshDesktopBridgeError"}`, role: "status", children: message }) : null
				]
			});
		}

		/** Sticky tray error ids until running again or the session becomes current. */
		const stickySessionErrors = /* @__PURE__ */ new Set();

		function markStickySessionError(sessionId) {
			const id = String(sessionId || "").trim();
			if (!id) return false;
			if (stickySessionErrors.has(id)) return false;
			stickySessionErrors.add(id);
			return true;
		}

		const REPORT_SESSIONS_SOFT_LIMIT = 48;
		const REPORT_SESSIONS_VISIBLE_CAP = 32;

		function sessionsFromSnapshot(listState, archivedSessionIds = []) {
			const byId = listState && listState.byId;
			if (!byId) return { sessions: [], clearErrors: [] };
			const archived = new Set(Array.isArray(archivedSessionIds) ? archivedSessionIds.map(String) : []);
			const clearErrors = [];
			const current = listState.current;
			if (current && stickySessionErrors.has(current)) {
				stickySessionErrors.delete(current);
				clearErrors.push(current);
			}
			const out = [];
			const seen = new Set();
			for (const id of Object.keys(byId)) {
				const s = byId[id];
				if (!s) continue;
				const sid = String(s.sessionId || s.id || id).trim();
				if (!sid || seen.has(sid)) continue;
				seen.add(sid);
				const running = Boolean(s.running);
				if (running) stickySessionErrors.delete(sid);
				const title = typeof s.title === "string" && s.title.trim()
					? s.title
					: (typeof s.displayTitle === "string" ? s.displayTitle : "");
				out.push({
					id: sid,
					title,
					...(typeof s.title === "string" && s.title.trim() ? { explicitTitle: true } : {}),
					updatedAt: typeof s.updatedAt === "number" ? s.updatedAt : 0,
					running,
					error: !running && stickySessionErrors.has(sid),
					// Chat empty-log bit. Tray drops these; displayTitle is the cwd basename.
					blank: Boolean(s.blank),
					// Workspace controller archive state is global to all workspaces.
					archived: archived.has(sid) || Boolean(s.archived) || Boolean(s.isArchived),
					// Subagent children are rendered below their parent, not as top-level rows.
					origin: typeof s.origin === "string" ? s.origin : ""
				});
			}
			if (out.length <= REPORT_SESSIONS_SOFT_LIMIT) {
				return { sessions: out, clearErrors };
			}
			// 会话总数较大（如 200+）时裁剪上报负载：保留全部运行中、出错及当前会话，
			// 其余可见空闲会话按 updatedAt 取 Top N（高于托盘最大 20 条上限），避免每次全量序列化与传输。
			const priority = [];
			const idleVisible = [];
			for (const row of out) {
				if (row.running || row.error || (current && row.id === current)) {
					priority.push(row);
				} else if (!row.blank && !row.archived && row.origin !== "subagent") {
					idleVisible.push(row);
				}
			}
			idleVisible.sort((a, b) => (b.updatedAt - a.updatedAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
			return {
				sessions: priority.concat(idleVisible.slice(0, REPORT_SESSIONS_VISIBLE_CAP)),
				clearErrors,
			};
		}

		function anySessionRunning(listState) {
			const byId = listState && listState.byId;
			if (!byId) return false;
			for (const id of Object.keys(byId)) {
				if (byId[id] && byId[id].running) return true;
			}
			return false;
		}

		const IDEA_DARK_THEME_ID = "idea-dark";
		const DESKTOP_THEME_STORAGE_KEY = "dsh.desktop.theme.preference";
		const DESKTOP_THEME_ATTRIBUTE = "data-dsh-desktop-theme";
		// 纯正中性浅黑色（Darcula / Neutral Soft Charcoal，R=G=B 不偏蓝），兼顾柔和背景与清晰不费力的文字层级
		const IDEA_DARK_THEME_TOKENS = Object.freeze({
			"--dsw-static-neutral-700": "#404040",
			"--dsw-static-neutral-800": "#343434",
			"--dsw-static-neutral-850": "#2b2b2b",
			"--dsw-static-neutral-900": "#1e1e1e",
			"--dsw-static-neutral-bluish-50": "#e3e3e3",
			"--dsw-static-neutral-bluish-60": "#e3e3e3",
			"--dsw-static-neutral-bluish-75": "#dedede",
			"--dsw-static-neutral-bluish-100": "#d8d8d8",
			"--dsw-static-neutral-bluish-150": "#d1d1d1",
			"--dsw-static-neutral-bluish-200": "#c7c7c7",
			"--dsw-static-neutral-bluish-300": "#b8b8b8",
			"--dsw-static-neutral-bluish-400": "#949494",
			"--dsw-static-neutral-bluish-500": "#8a8a8a",
			"--dsw-static-neutral-bluish-600": "#7a7a7a",
			"--dsw-static-neutral-bluish-700": "#525252",
			"--dsw-static-neutral-bluish-750": "#424242",
			"--dsw-static-neutral-bluish-800": "#363636",
			"--dsw-static-neutral-bluish-850": "#2f2f2f",
			"--dsw-static-neutral-bluish-875": "#2a2a2a",
			"--dsw-static-neutral-bluish-900": "#2b2b2b",
			"--dsw-static-neutral-bluish-950": "#242424",
			"--dsw-static-neutral-bluish-1000": "#141414",
			"--dsw-alias-bg-base": "#242424",
			"--dsw-alias-bg-document-preview": "#202020",
			"--dsw-alias-bg-document-selection": "color-mix(in srgb, #366ace 40%, transparent)",
			"--dsw-alias-label-document-preview": "#b8b8b8",
			"--dsw-alias-bg-l1": "#2a2a2a",
			"--dsw-alias-bg-l2": "#2f2f2f",
			"--dsw-alias-bg-layer-1": "#2a2a2a",
			"--dsw-alias-bg-layer-2": "#2f2f2f",
			"--dsw-alias-bg-layer-3": "#363636",
			"--dsw-alias-bg-layer-4": "#3d3d3d",
			"--dsw-alias-bg-mask-1": "#00000066",
			"--dsw-alias-bg-mask-2": "#00000033",
			"--dsw-alias-bg-mask-3": "#00000080",
			"--dsw-alias-bg-mask-drop": "#242424b3",
			"--dsw-alias-bg-module-platform": "#ffffff12",
			"--dsw-alias-bg-multi-select": "#ffffff12",
			"--dsw-alias-bg-overlay": "#383838",
			"--dsw-alias-bg-skeleton": "#ffffff0d",
			"--dsw-alias-border-inverted": "#ffffff14",
			"--dsw-alias-border-inverted2": "#ffffff1a",
			"--dsw-alias-border-l1": "#ffffff0d",
			"--dsw-alias-border-l2": "#ffffff17",
			"--dsw-alias-border-l2-darkmode-thin": "#ffffff14",
			"--dsw-alias-border-l3": "#ffffff21",
			"--dsw-alias-border-l4": "#ffffff2b",
			"--dsw-alias-settings-card-fill": "#2f2f2f",
			"--dsw-alias-settings-card-stroke": "#ffffff1a",
			"--dsw-alias-brand-primary": "#366ace",
			"--dsw-alias-brand-primary-invert": "#e3e3e3",
			"--dsw-alias-brand-primary-new-colorprimary-new-color": "#528bff",
			"--dsw-alias-brand-business-primary": "#568af2",
			"--dsw-alias-brand-business-secondary": "#467cda24",
			"--dsw-alias-brand-deepseek": "#568af2",
			"--dsw-alias-button-contrast-fill": "#e3e3e3",
			"--dsw-alias-button-elevated-fill": "#383838",
			"--dsw-alias-button-floating-fill": "#2f2f2f",
			"--dsw-alias-button-floating-hover": "#383838",
			"--dsw-alias-button-ghost-hover": "#ffffff12",
			"--dsw-alias-button-primary-fill": "#366ace",
			"--dsw-alias-button-primary-hover": "#4277db",
			"--dsw-alias-button-secondary-fill": "#363636",
			"--dsw-alias-button-secondary-hover": "#404040",
			"--dsw-alias-button-tertiary-hover": "#404040",
			"--dsw-alias-input-bg-hover": "#ffffff0d",
			"--dsw-alias-interactive-bg-hover": "#ffffff12",
			"--dsw-alias-interactive-bg-active": "#ffffff1f",
			"--dsw-alias-interactive-bg-hover-solid": "#363636",
			"--dsw-alias-label-caption": "#7a7a7a",
			"--dsw-alias-label-dimmed": "#525252",
			"--dsw-alias-label-link": "#58a6ff",
			"--dsw-alias-label-primary": "#e3e3e3",
			"--dsw-alias-label-primary-bluish": "#e3e3e3",
			"--dsw-alias-label-primary-dimmed": "#cfcfcf",
			"--dsw-alias-label-primary-disable": "#6e6e6e",
			"--dsw-alias-label-primary-foreground": "#f0f0f0",
			"--dsw-alias-label-primary-inverted": "#242424",
			"--dsw-alias-label-secondary": "#b8b8b8",
			"--dsw-alias-label-tertiary": "#949494",
			"--dsw-alias-label-white": "#f0f0f0",
			"--dsw-alias-menu-icon": "#cfcfcf",
			"--dsw-alias-markdown-citation": "#363636",
			"--dsw-alias-markdown-citation-hover": "#366ace",
			"--dsw-alias-markdown-code-block": "#1e1e1e",
			"--dsw-alias-markdown-code-block-banner": "#2a2a2a",
			"--dsw-alias-markdown-code-segment-selected": "#363636",
			"--dsw-alias-markdown-code-segment-unselected": "#242424",
			"--dsw-alias-markdown-inline-code": "#343434",
			"--dsw-alias-markdown-placeholder": "#2f2f2f",
			"--dsw-alias-markdown-tag": "#343434",
			"--dsw-alias-markdown-table": "#2a2a2a",
			"--dsw-alias-progress-bg": "#ffffff17",
			"--dsw-alias-scrollbar": "#ffffff24",
			"--dsw-alias-scrollbar-hover": "#ffffff38",
			"--dsw-alias-scrollbar-bg-l1": "#484848",
			"--dsw-alias-scrollbar-bg-l2": "#525252",
			"--dsw-alias-scrollbar-hover-l1": "#5c5c5c",
			"--dsw-alias-scrollbar-hover-l2": "#666666",
			"--dsw-alias-state-error-primary": "#e06c6c",
			"--dsw-alias-state-error-secondary": "#3b2323",
			"--dsw-alias-state-error-tertiary": "#e06c6c1a",
			"--dsw-alias-state-success-primary": "#57ab5a",
			"--dsw-alias-state-success-secondary": "#253627",
			"--dsw-alias-state-warn-primary": "#daaa3f",
			"--dsw-alias-state-warning-primary": "#daaa3f",
			"--dsw-alias-state-warning-secondary": "#332b20",
			"--dsw-alias-switch-thumb": "#9e9e9e",
			"--dsw-alias-toast-bg": "#383838",
			"--dsw-alias-toast-fill": "#383838",
			"--dsw-alias-tooltip-bg": "#383838",
			"--dsw-specific-bubble": "#333333",
			"--dsw-specific-bubble-highlight": "#3d3d3d",
			"--dsw-specific-input-major": "#2e2e2e",
			"--dsw-specific-input-minor": "#292929",
			"--dsw-specific-login-input": "#2b2b2b",
			"--dsw-specific-menu": "#303030f2",
			"--dsw-specific-selector": "#363636",
			"--dsw-specific-sidebar-fill": "#2b2b2b",
			"--dsw-specific-sidebar-nav-item-active": "#3a3a3a",
			"--dsw-specific-sidebar-nav-item-active-accent": "#3a3a3a",
			"--dsw-specific-sidebar-nav-item-hover": "#333333",
			"--dsw-specific-tip": "#303030",
			"--dsw-menu-surface-fill": "#303030eb",
			"--dsw-alias-menu-group-header-fill": "#2c2c2cf2",
			"--dsw-linear-gradient-think": "linear-gradient(180deg, #242424 20.19%, #24242400 100%)",
			"--dsw-linear-think-select": "linear-gradient(180deg, #2e2e2e 20.19%, #2e2e2e00 100%)",
			"--shiki-token-constant": "#4ec9b0",
			"--shiki-token-string": "#7ec687",
			"--shiki-token-comment": "#8a8a8a",
			"--shiki-token-keyword": "#df9572",
			"--shiki-token-parameter": "#ddb67d",
			"--shiki-token-function": "#6cb6ff",
			"--shiki-token-string-expression": "#7ec687",
			"--shiki-token-punctuation": "#d4d4d4",
			"--shiki-token-link": "#6cb6ff"
		});
		const IDEA_DARK_THEME_DEFINITION = Object.freeze({
			id: IDEA_DARK_THEME_ID,
			colorScheme: "dark",
			tokens: IDEA_DARK_THEME_TOKENS
		});
		const EYE_CARE_THEME_GLOBAL = "__DSH_DESKTOP_EYE_CARE_THEME__";
		const EYE_CARE_THEME_EVENT = "dsh-desktop-eye-care-theme";
		const FULL_AGENT_PRESETS_GLOBAL = "__DSH_DESKTOP_FULL_AGENT_PRESETS__";
		const FULL_AGENT_PRESETS_EVENT = "dsh-desktop-full-agent-presets";
		const THEME_PREFERENCE_GLOBAL = "__DSH_DESKTOP_THEME_PREFERENCE__";
		const THEME_PREFERENCE_EVENT = "dsh-desktop-theme-preference";
		if (typeof window !== "undefined" && typeof window[EYE_CARE_THEME_GLOBAL] !== "boolean") {
			window[EYE_CARE_THEME_GLOBAL] = true;
		}
		if (typeof window !== "undefined" && typeof window[FULL_AGENT_PRESETS_GLOBAL] !== "boolean") {
			window[FULL_AGENT_PRESETS_GLOBAL] = true;
		}
		let durableDesktopThemePreference = "";

		function isFullAgentPresetsEnabled() {
			if (typeof window !== "undefined" && typeof window[FULL_AGENT_PRESETS_GLOBAL] === "boolean") {
				return window[FULL_AGENT_PRESETS_GLOBAL];
			}
			return true;
		}

		function publishFullAgentPresets(value) {
			if (typeof value?.fullAgentPresets !== "boolean" || typeof window === "undefined") return;
			const enabled = value.fullAgentPresets;
			if (window[FULL_AGENT_PRESETS_GLOBAL] === enabled) return;
			window[FULL_AGENT_PRESETS_GLOBAL] = enabled;
			if (typeof window.dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
			window.dispatchEvent(new CustomEvent(FULL_AGENT_PRESETS_EVENT, { detail: enabled }));
		}

		function normalizeDesktopThemePreference(raw) {
			const trimmed = typeof raw === "string" ? raw.trim() : "";
			if (trimmed === "light" || trimmed === "dark" || trimmed === IDEA_DARK_THEME_ID || trimmed === "system") {
				return trimmed;
			}
			return "";
		}

		function isEyeCareThemeEnabled() {
			if (typeof window !== "undefined" && typeof window[EYE_CARE_THEME_GLOBAL] === "boolean") {
				return window[EYE_CARE_THEME_GLOBAL];
			}
			return true;
		}

		function publishEyeCareTheme(value) {
			if (typeof value?.eyeCareTheme !== "boolean" || typeof window === "undefined") return;
			const enabled = value.eyeCareTheme;
			if (window[EYE_CARE_THEME_GLOBAL] === enabled) return;
			window[EYE_CARE_THEME_GLOBAL] = enabled;
			if (typeof window.dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
			window.dispatchEvent(new CustomEvent(EYE_CARE_THEME_EVENT, { detail: enabled }));
		}

		function publishThemePreference(value) {
			let pref = normalizeDesktopThemePreference(value?.themePreference);
			let persistDefault = false;
			if (!pref && value?.eyeCareTheme === true && !readSavedDesktopThemePreference()) {
				pref = IDEA_DARK_THEME_ID;
				persistDefault = true;
			}
			if (!pref) return;
			const current = readSavedDesktopThemePreference();
			writeSavedDesktopThemePreference(pref, { persistRemote: persistDefault });
			if (current === pref) return;
			if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
				window.dispatchEvent(new CustomEvent(THEME_PREFERENCE_EVENT, { detail: pref }));
			}
		}

		function readSavedDesktopThemePreference() {
			if (typeof window !== "undefined") {
				if (typeof window[THEME_PREFERENCE_GLOBAL] === "string") {
					const fromWindow = normalizeDesktopThemePreference(window[THEME_PREFERENCE_GLOBAL]);
					if (fromWindow) return fromWindow;
				}
				try {
					if (window.localStorage) {
						const raw = window.localStorage.getItem(DESKTOP_THEME_STORAGE_KEY);
						const fromStorage = normalizeDesktopThemePreference(raw);
						if (fromStorage) return fromStorage;
					}
				} catch (_) { /* storage unavailable */ }
				return "";
			}
			return normalizeDesktopThemePreference(durableDesktopThemePreference);
		}

		function writeSavedDesktopThemePreference(preference, opts = {}) {
			const normalized = normalizeDesktopThemePreference(preference);
			durableDesktopThemePreference = normalized;
			if (typeof window !== "undefined") {
				if (normalized) {
					window[THEME_PREFERENCE_GLOBAL] = normalized;
				} else {
					delete window[THEME_PREFERENCE_GLOBAL];
				}
			}
			try {
				if (typeof window !== "undefined" && window.localStorage) {
					if (normalized) {
						window.localStorage.setItem(DESKTOP_THEME_STORAGE_KEY, normalized);
					} else {
						window.localStorage.removeItem(DESKTOP_THEME_STORAGE_KEY);
					}
				}
			} catch (_) { /* storage unavailable */ }
			if (opts.persistRemote !== false && localeConnection) {
				void callDesktopRPC(localeConnection, "setThemePreference", { preference: normalized || String(preference || "") }).catch(() => {});
			}
		}

		function parseCssColorToRgb(raw) {
			if (typeof raw !== "string") return null;
			const trimmed = raw.trim();
			const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
			if (hexMatch) {
				const hex = hexMatch[1];
				if (hex.length === 3) {
					return {
						r: parseInt(hex[0] + hex[0], 16),
						g: parseInt(hex[1] + hex[1], 16),
						b: parseInt(hex[2] + hex[2], 16)
					};
				}
				return {
					r: parseInt(hex.slice(0, 2), 16),
					g: parseInt(hex.slice(2, 4), 16),
					b: parseInt(hex.slice(4, 6), 16)
				};
			}
			const rgbMatch = trimmed.match(/^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})/i);
			if (rgbMatch) {
				return {
					r: Math.min(255, Math.max(0, Number(rgbMatch[1]))),
					g: Math.min(255, Math.max(0, Number(rgbMatch[2]))),
					b: Math.min(255, Math.max(0, Number(rgbMatch[3])))
				};
			}
			return null;
		}

		function syncNativeWindowBackground(themeHint) {
			if (typeof window === "undefined") return;
			const handler = window.webkit?.messageHandlers?.dshWindowBackground;
			if (typeof handler?.postMessage !== "function") return;
			let rgb = null;
			if (themeHint === IDEA_DARK_THEME_ID) {
				rgb = { r: 36, g: 36, b: 36 };
			} else if (typeof getComputedStyle === "function" && typeof document !== "undefined" && document.documentElement) {
				try {
					const tokenVal = getComputedStyle(document.documentElement).getPropertyValue("--dsw-alias-bg-base");
					rgb = parseCssColorToRgb(tokenVal);
				} catch (_) { /* ignore */ }
			}
			if (!rgb) {
				if (themeHint === "light") {
					rgb = { r: 255, g: 255, b: 255 };
				} else if (themeHint === "dark") {
					rgb = { r: 21, g: 22, b: 26 };
				}
			}
			if (rgb) {
				try { handler.postMessage(rgb); } catch (_) { /* ignore */ }
			}
		}

		function syncBodyDesktopThemeAttribute(activeId) {
			if (typeof document !== "undefined" && document.body) {
				if (activeId === IDEA_DARK_THEME_ID) {
					if (typeof document.body.setAttribute === "function") {
						document.body.setAttribute(DESKTOP_THEME_ATTRIBUTE, IDEA_DARK_THEME_ID);
					}
					if (document.body.dataset) {
						document.body.dataset.dshDesktopTheme = IDEA_DARK_THEME_ID;
					}
				} else {
					if (typeof document.body.removeAttribute === "function") {
						document.body.removeAttribute(DESKTOP_THEME_ATTRIBUTE);
					}
					if (document.body.dataset && "dshDesktopTheme" in document.body.dataset) {
						delete document.body.dataset.dshDesktopTheme;
					}
				}
			}
			syncNativeWindowBackground(activeId);
		}

		function ThemeLightIcon16() {
			return jsxs("svg", {
				width: 16,
				height: 16,
				viewBox: "0 0 16 16",
				fill: "none",
				xmlns: "http://www.w3.org/2000/svg",
				"aria-hidden": "true",
				strokeWidth: 1.2,
				children: [
					jsx("path", { d: "M8.00007 11.8117C10.1052 11.8117 11.8117 10.1052 11.8117 8.00007C11.8117 5.89499 10.1052 4.18848 8.00007 4.18848C5.89499 4.18848 4.18848 5.89499 4.18848 8.00007C4.18848 10.1052 5.89499 11.8117 8.00007 11.8117Z", stroke: "currentColor" }),
					jsx("path", { d: "M13.3899 8H15.1499", stroke: "currentColor" }),
					jsx("path", { d: "M11.8115 11.8115L13.0556 13.0556", stroke: "currentColor" }),
					jsx("path", { d: "M8 13.3901V15.1501", stroke: "currentColor" }),
					jsx("path", { d: "M4.18868 11.8115L2.94458 13.0556", stroke: "currentColor" }),
					jsx("path", { d: "M2.6101 8H0.850098", stroke: "currentColor" }),
					jsx("path", { d: "M4.18868 4.18856L2.94458 2.94446", stroke: "currentColor" }),
					jsx("path", { d: "M8 2.6101V0.850098", stroke: "currentColor" }),
					jsx("path", { d: "M11.8115 4.18856L13.0556 2.94446", stroke: "currentColor" })
				]
			});
		}

		function ThemeDarkIcon16() {
			return jsx("svg", {
				width: 16,
				height: 16,
				viewBox: "0 0 16 16",
				fill: "none",
				xmlns: "http://www.w3.org/2000/svg",
				"aria-hidden": "true",
				strokeWidth: 1.2,
				children: jsx("path", {
					d: "M14.1127 8.70663C14.2576 8.60602 14.4627 8.71355 14.4386 8.88834C14.2901 9.96567 13.8731 10.9912 13.2229 11.8692C12.479 12.8735 11.4613 13.6421 10.2917 14.0829C9.1222 14.5236 7.85038 14.6179 6.62865 14.3543C5.40692 14.0907 4.28709 13.4805 3.40332 12.5967C2.51955 11.7129 1.90931 10.5931 1.64572 9.37135C1.38212 8.14962 1.47635 6.87779 1.91711 5.70825C2.35787 4.5387 3.12647 3.52103 4.13083 2.77714C5.00878 2.12689 6.03433 1.70994 7.11166 1.5614C7.28645 1.5373 7.39397 1.74238 7.29337 1.88734C6.68703 2.76099 6.37885 3.81241 6.42313 4.88345C6.47392 6.11194 6.98471 7.27645 7.85413 8.14587C8.72355 9.01529 9.88805 9.52608 11.1166 9.57687C12.1876 9.62114 13.239 9.31296 14.1127 8.70663Z",
					stroke: "currentColor"
				})
			});
		}

		function ThemeIdeaDarkIcon16() {
			return jsxs("svg", {
				width: 16,
				height: 16,
				viewBox: "0 0 16 16",
				fill: "none",
				xmlns: "http://www.w3.org/2000/svg",
				"aria-hidden": "true",
				strokeWidth: 1.2,
				children: [
					jsx("path", {
						d: "M12.9 9.45C11.95 9.95 10.8 10.1 9.7 9.8C7.7 9.25 6.35 7.3 6.55 5.2C6.65 4.2 7.1 3.3 7.8 2.6C5.1 2.7 2.85 4.85 2.7 7.6C2.55 10.5 4.8 13 7.7 13.15C10.15 13.3 12.3 11.7 12.9 9.45Z",
						stroke: "currentColor",
						strokeLinecap: "round",
						strokeLinejoin: "round"
					}),
					jsx("path", {
						d: "M11.75 2.5V5.0M10.5 3.75H13.0",
						stroke: "currentColor",
						strokeLinecap: "round"
					})
				]
			});
		}

		function ThemeSystemIcon16() {
			return jsxs("svg", {
				width: 16,
				height: 16,
				viewBox: "0 0 16 16",
				fill: "none",
				xmlns: "http://www.w3.org/2000/svg",
				"aria-hidden": "true",
				strokeWidth: 1.2,
				children: [
					jsx("path", { d: "M13.5 2.5H2.5C1.94772 2.5 1.5 2.94772 1.5 3.5V11.5C1.5 12.0523 1.94772 12.5 2.5 12.5H13.5C14.0523 12.5 14.5 12.0523 14.5 11.5V3.5C14.5 2.94772 14.0523 2.5 13.5 2.5Z", stroke: "currentColor" }),
					jsx("path", { d: "M5 14.5H11", stroke: "currentColor" })
				]
			});
		}

		const DESKTOP_APPEARANCE_CUBES = Object.freeze([
			{ id: "light", labelKey: "light", fallbackKey: "bridge.theme_light", Icon: ThemeLightIcon16 },
			{ id: "dark", labelKey: "dark", fallbackKey: "bridge.theme_dark", Icon: ThemeDarkIcon16 },
			{ id: IDEA_DARK_THEME_ID, labelKey: "ideaDark", fallbackKey: "bridge.theme_idea_dark", Icon: ThemeIdeaDarkIcon16 },
			{ id: "system", labelKey: "system", fallbackKey: "bridge.theme_system", Icon: ThemeSystemIcon16 },
		]);

		function readThemeSnapshot(theme) {
			if (!theme || typeof theme !== "object") return null;
			try {
				if (typeof theme.getTheme === "function") return theme.getTheme();
				if (typeof theme.getSnapshot === "function") return theme.getSnapshot();
				if (theme.snapshot && typeof theme.snapshot === "object") return theme.snapshot;
			} catch (_) { /* ignore */ }
			return null;
		}

		function hasRegisteredTheme(theme, id) {
			if (!theme || !id) return false;
			const snap = readThemeSnapshot(theme);
			if (Array.isArray(snap?.themes) && snap.themes.some((item) => item && item.id === id)) {
				return true;
			}
			if (Array.isArray(theme.themes) && theme.themes.some((item) => item && item.id === id)) {
				return true;
			}
			return false;
		}

		function readActiveDshLocale(ctx) {
			try {
				const loc = typeof ctx?.get === "function" ? (ctx.get("locale") || ctx.locale) : ctx?.locale;
				if (!loc) return "";
				const snap = typeof loc.getLocale === "function"
					? loc.getLocale()
					: typeof loc.getSnapshot === "function"
						? loc.getSnapshot()
						: loc.snapshot;
				return typeof snap?.active === "string" ? snap.active : "";
			} catch (_) {
				return "";
			}
		}

		function resolveSlotTranslation(slotT, keys) {
			if (typeof slotT !== "function") return "";
			for (const key of keys) {
				if (!key) continue;
				try {
					const val = slotT(key);
					if (typeof val === "string" && val && val !== key && !val.endsWith("." + key)) {
						return val;
					}
				} catch (_) { /* try next key */ }
			}
			return "";
		}

		function resolveAppearanceLabel(slotT, cube, activeDshLocale) {
			if (cube.id !== IDEA_DARK_THEME_ID) {
				const fromSlot = resolveSlotTranslation(slotT, ["appearance." + cube.labelKey, cube.labelKey]);
				if (fromSlot) return fromSlot;
			}
			if (cube.id === IDEA_DARK_THEME_ID) {
				const catalogVal = localeCatalog["bridge.theme_idea_dark"];
				if (typeof catalogVal === "string" && catalogVal) {
					if (typeof activeDshLocale === "string" && activeDshLocale) {
						const norm = activeDshLocale.toLowerCase();
						if (norm.startsWith("zh") && (!localeCode || localeCode.toLowerCase().startsWith("en"))) {
							return "护眼暗色";
						}
						if (norm.startsWith("en") && (!localeCode || localeCode.toLowerCase().startsWith("zh"))) {
							return "Eye-Care Dark";
						}
					}
					return catalogVal;
				}
				if (typeof activeDshLocale === "string" && activeDshLocale.toLowerCase().startsWith("zh")) {
					return "护眼暗色";
				}
				const darkSample = resolveSlotTranslation(slotT, ["appearance.dark", "dark"]);
				if (darkSample === "深色") return "护眼暗色";
			}
			return t(cube.fallbackKey);
		}

		function installDesktopThemes(ctx) {
			const listeners = new Set();
			let activeThemeService = null;
			let activeThemeHooks = null;
			let disposeAppearanceSlot = null;
			let eyeCareEnabled = isEyeCareThemeEnabled();
			let currentPreference = readSavedDesktopThemePreference() || "system";

			const getPreference = () => {
				const snapPref = readThemeSnapshot(activeThemeService)?.preference;
				if (typeof snapPref === "string" && snapPref) {
					if (snapPref === IDEA_DARK_THEME_ID && !eyeCareEnabled) return "dark";
					return snapPref;
				}
				if (currentPreference === IDEA_DARK_THEME_ID && !eyeCareEnabled) return "dark";
				return currentPreference || "system";
			};

			const notify = (nextPref) => {
				if (typeof nextPref === "string" && nextPref) {
					currentPreference = nextPref;
				}
				const effective = currentPreference === IDEA_DARK_THEME_ID && !eyeCareEnabled ? "dark" : currentPreference;
				syncNativeWindowBackground(effective);
				for (const fn of [...listeners]) {
					try { fn(effective); } catch (_) { /* listener isolation */ }
				}
			};

			const selectTheme = (id, opts = {}) => {
				if (!id || typeof id !== "string") return;
				const targetId = (id === IDEA_DARK_THEME_ID && !eyeCareEnabled) ? "dark" : id;
				if (opts.persistRemote !== false) {
					writeSavedDesktopThemePreference(targetId);
				} else {
					writeSavedDesktopThemePreference(targetId, { persistRemote: false });
				}
				if (activeThemeService && typeof activeThemeService.setTheme === "function") {
					try {
						if (activeThemeHooks) activeThemeHooks.suppressRemotePersist = opts.persistRemote === false;
						activeThemeService.setTheme(targetId);
					} catch (_) {
						syncBodyDesktopThemeAttribute(targetId === IDEA_DARK_THEME_ID ? IDEA_DARK_THEME_ID : "");
					} finally {
						if (activeThemeHooks) activeThemeHooks.suppressRemotePersist = false;
					}
				} else {
					syncBodyDesktopThemeAttribute(targetId === IDEA_DARK_THEME_ID ? IDEA_DARK_THEME_ID : "");
				}
				notify(targetId);
			};

			const attachThemeService = (theme) => {
				if (!theme || activeThemeService === theme) return () => {};
				activeThemeService = theme;
				let disposeRegisteredTheme = null;
				const ensureIdeaThemeRegistered = () => {
					if (!eyeCareEnabled) return false;
					if (hasRegisteredTheme(theme, IDEA_DARK_THEME_ID)) return true;
					if (typeof theme.register === "function") {
						try {
							disposeRegisteredTheme = theme.register(IDEA_DARK_THEME_DEFINITION);
							return true;
						} catch (_) { /* registration guarded */ }
					}
					return hasRegisteredTheme(theme, IDEA_DARK_THEME_ID);
				};
				const unregisterIdeaTheme = () => {
					if (typeof disposeRegisteredTheme === "function") {
						try { disposeRegisteredTheme(); } catch (_) { /* ignore */ }
						disposeRegisteredTheme = null;
					}
				};
				ensureIdeaThemeRegistered();

				const origSetTheme = typeof theme.setTheme === "function" ? theme.setTheme.bind(theme) : null;
				const origAdopt = typeof theme.adopt === "function" ? theme.adopt.bind(theme) : null;
				const origPublish = typeof theme.publish === "function" ? theme.publish.bind(theme) : null;
				let internalWrite = false;
				let inAdopt = false;
				const hooks = {
					suppressRemotePersist: false,
					ensureIdeaThemeRegistered,
					unregisterIdeaTheme,
					fallbackToOfficialDark: () => {
						internalWrite = true;
						try {
							if (origSetTheme) origSetTheme("dark");
						} catch (_) { /* ignore */ } finally {
							internalWrite = false;
						}
						syncBodyDesktopThemeAttribute("");
						notify("dark");
					}
				};
				activeThemeHooks = hooks;

				if (origPublish) {
					try {
						theme.publish = () => {
							if (inAdopt && eyeCareEnabled && readSavedDesktopThemePreference() === IDEA_DARK_THEME_ID && hasRegisteredTheme(theme, IDEA_DARK_THEME_ID)) {
								theme.preference = IDEA_DARK_THEME_ID;
							}
							return origPublish();
						};
					} catch (_) { /* ignore non-writable */ }
				}

				if (origSetTheme) {
					try {
						theme.setTheme = (id) => {
							const builtinTheme = id === "light" || id === "dark" || id === "system";
							const ideaAvailable = id === IDEA_DARK_THEME_ID && eyeCareEnabled && ensureIdeaThemeRegistered();
							const customAvailable = !builtinTheme && id !== IDEA_DARK_THEME_ID && hasRegisteredTheme(theme, id);
							// 若目标主题不存在或护眼暗色主题开关已关闭，自动回退到官方 dark 主题
							const resolvedId = (builtinTheme || ideaAvailable || customAvailable) ? id : "dark";
							if (!internalWrite) {
								writeSavedDesktopThemePreference(resolvedId, { persistRemote: !hooks.suppressRemotePersist });
							}
							if (resolvedId === IDEA_DARK_THEME_ID) {
								internalWrite = true;
								try {
									const durablePref = theme.host?.getSnapshot?.()?.value?.preference;
									if (durablePref !== "dark") {
										if (typeof theme.write === "function" && typeof theme.host?.set === "function") {
											try { theme.write(() => theme.host.set("preference", "dark")); } catch (_) { /* optional */ }
										} else {
											try { origSetTheme("dark"); } catch (_) { /* host write optional */ }
										}
									}
									origSetTheme(IDEA_DARK_THEME_ID);
								} finally {
									internalWrite = false;
								}
							} else {
								origSetTheme(resolvedId);
							}
							const snap = readThemeSnapshot(theme);
							const activeId = snap?.active?.id || (resolvedId === IDEA_DARK_THEME_ID ? IDEA_DARK_THEME_ID : "");
							syncBodyDesktopThemeAttribute(activeId === IDEA_DARK_THEME_ID && eyeCareEnabled ? IDEA_DARK_THEME_ID : "");
							notify(snap?.preference || resolvedId);
						};
					} catch (_) { /* ignore non-writable */ }
				}

				if (origAdopt) {
					try {
						theme.adopt = () => {
							inAdopt = true;
							try {
								origAdopt();
							} finally {
								inAdopt = false;
							}
							const saved = readSavedDesktopThemePreference();
							if (saved === IDEA_DARK_THEME_ID && eyeCareEnabled && ensureIdeaThemeRegistered() && theme.preference !== IDEA_DARK_THEME_ID) {
								theme.preference = IDEA_DARK_THEME_ID;
								if (typeof theme.publish === "function") {
									theme.publish();
								} else if (origSetTheme) {
									origSetTheme(IDEA_DARK_THEME_ID);
								}
							}
						};
					} catch (_) { /* ignore non-writable */ }
				}

				const saved = readSavedDesktopThemePreference();
				if (saved === IDEA_DARK_THEME_ID && eyeCareEnabled && ensureIdeaThemeRegistered() && typeof theme.setTheme === "function") {
					hooks.suppressRemotePersist = true;
					try {
						theme.setTheme(IDEA_DARK_THEME_ID);
					} catch (_) { /* ignore */ } finally {
						hooks.suppressRemotePersist = false;
					}
				} else if (saved === IDEA_DARK_THEME_ID && !eyeCareEnabled) {
					hooks.fallbackToOfficialDark();
				} else {
					const snap = readThemeSnapshot(theme);
					if (snap?.preference) {
						currentPreference = snap.preference;
					}
					syncBodyDesktopThemeAttribute(snap?.active?.id === IDEA_DARK_THEME_ID && eyeCareEnabled ? IDEA_DARK_THEME_ID : "");
				}

				return () => {
					try { if (origSetTheme) theme.setTheme = origSetTheme; } catch (_) {}
					try { if (origAdopt) theme.adopt = origAdopt; } catch (_) {}
					try { if (origPublish) theme.publish = origPublish; } catch (_) {}
					unregisterIdeaTheme();
					syncBodyDesktopThemeAttribute("");
					if (activeThemeService === theme) {
						activeThemeService = null;
						activeThemeHooks = null;
					}
				};
			};

			const cleanups = [];
			// Cordis Context Proxy throws "cannot get property 'theme' without inject" when
			// reading scope.theme on a fiber whose inject list does not include "theme".
			// Always prefer scope.get("theme") and guard property access with try/catch.
			const resolveThemeFrom = (scope) => {
				if (!scope) return null;
				if (typeof scope.get === "function") {
					try {
						const byGet = scope.get("theme");
						if (byGet) return byGet;
					} catch (_) { /* ignore */ }
				}
				try {
					if (scope.theme) return scope.theme;
				} catch (_) { /* Cordis proxy throws when "theme" is not in fiber inject */ }
				return null;
			};
			const directTheme = resolveThemeFrom(ctx);
			if (directTheme) {
				cleanups.push(attachThemeService(directTheme));
			} else if (typeof ctx?.inject === "function") {
				try {
					const stopInject = ctx.inject(["theme"], (scope) => {
						const injectedTheme = resolveThemeFrom(scope);
						if (!injectedTheme) return;
						const detach = attachThemeService(injectedTheme);
						if (typeof scope?.effect === "function") {
							scope.effect(() => detach, "desktop-bridge: idea-dark theme");
						} else {
							cleanups.push(detach);
						}
					});
					if (typeof stopInject === "function") cleanups.push(stopInject);
				} catch (_) { /* inject optional in minimal test harnesses */ }
			}

			if (typeof ctx?.on === "function") {
				try {
					const offThemeChange = ctx.on("theme/change", (snapshot) => {
						const saved = readSavedDesktopThemePreference();
						if (saved === IDEA_DARK_THEME_ID && eyeCareEnabled && snapshot?.preference && snapshot.preference !== IDEA_DARK_THEME_ID && activeThemeService) {
							const hasIdea = snapshot.themes?.some?.((item) => item && item.id === IDEA_DARK_THEME_ID) || hasRegisteredTheme(activeThemeService, IDEA_DARK_THEME_ID);
							if (hasIdea && typeof activeThemeService.setTheme === "function") {
								try {
									if (activeThemeHooks) activeThemeHooks.suppressRemotePersist = true;
									activeThemeService.setTheme(IDEA_DARK_THEME_ID);
									return;
								} catch (_) { /* fall through */ } finally {
									if (activeThemeHooks) activeThemeHooks.suppressRemotePersist = false;
								}
							}
						}
						syncBodyDesktopThemeAttribute((snapshot?.active?.id === IDEA_DARK_THEME_ID || snapshot?.preference === IDEA_DARK_THEME_ID) && eyeCareEnabled ? IDEA_DARK_THEME_ID : "");
						if (typeof snapshot?.preference === "string") {
							notify(snapshot.preference);
						}
					});
					if (typeof offThemeChange === "function") cleanups.push(offThemeChange);
				} catch (_) { /* ignore */ }
			}

			function DesktopAppearanceRow(slotProps) {
				const slotT = slotProps && typeof slotProps.t === "function" ? slotProps.t : null;
				const [preference, setPreference] = react.useState(() => getPreference());
				const [showEyeCare, setShowEyeCare] = react.useState(() => eyeCareEnabled);
				const [, setLocaleTick] = react.useState(0);
				if (typeof react.useEffect === "function") {
					react.useEffect(() => {
						setPreference(getPreference());
						setShowEyeCare(eyeCareEnabled);
						const onPref = (next) => {
							setPreference(next);
							setShowEyeCare(eyeCareEnabled);
						};
						listeners.add(onPref);
						const offLoc = onLocaleChange(() => setLocaleTick((n) => n + 1));
						return () => {
							listeners.delete(onPref);
							if (typeof offLoc === "function") offLoc();
						};
					}, []);
				}
				const activeDshLocale = readActiveDshLocale(ctx);
				const titleText = resolveSlotTranslation(slotT, ["appearance.title", "title"]) || t("bridge.theme_appearance_title");
				const cubes = DESKTOP_APPEARANCE_CUBES.filter((cube) => showEyeCare || cube.id !== IDEA_DARK_THEME_ID);

				return jsxs("div", {
					className: "dshDesktopBridgeAppearanceGroup",
					"data-dsh-desktop-appearance": "",
					children: [
						jsx("div", {
							className: "dshDesktopBridgeAppearanceTitle",
							children: titleText
						}),
						jsx("div", {
							className: "dshDesktopBridgeAppearanceCubeRow",
							role: "radiogroup",
							"aria-label": titleText,
							children: cubes.map((cube) => {
								const selected = preference === cube.id;
								const Icon = cube.Icon;
								const label = resolveAppearanceLabel(slotT, cube, activeDshLocale);
								return jsxs("button", {
									type: "button",
									role: "radio",
									"aria-checked": selected,
									"data-theme-id": cube.id,
									className: "dshDesktopBridgeThemeCube" + (selected ? " is-selected" : ""),
									onClick: () => selectTheme(cube.id),
									children: [
										jsx(Icon, {}),
										jsx("span", { children: label })
									]
								}, cube.id);
							})
						})
					]
				});
			}

			const syncAppearanceSlot = () => {
				if (!eyeCareEnabled) {
					if (typeof disposeAppearanceSlot === "function") {
						try { disposeAppearanceSlot(); } catch (_) { /* ignore */ }
						disposeAppearanceSlot = null;
					}
					return;
				}
				if (disposeAppearanceSlot) return;
				try {
					if (typeof ctx?.slots?.inject === "function" && typeof ctx?.slots?.register === "function") {
						disposeAppearanceSlot = ctx.slots.inject("settings.general.item", () => ctx.slots.register({
							name: "settings.general.item",
							id: "appearance",
							order: 10,
							priority: -10,
							locale: "settings.theme"
						}, DesktopAppearanceRow));
					}
				} catch (_) { /* ignore */ }
			};
			syncAppearanceSlot();
			cleanups.push(() => {
				if (typeof disposeAppearanceSlot === "function") {
					try { disposeAppearanceSlot(); } catch (_) { /* ignore */ }
					disposeAppearanceSlot = null;
				}
			});

			if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
				const onEyeCareToggle = (event) => {
					const nextEnabled = event?.detail !== false;
					if (nextEnabled === eyeCareEnabled) return;
					eyeCareEnabled = nextEnabled;
					syncAppearanceSlot();
					if (nextEnabled) {
						activeThemeHooks?.ensureIdeaThemeRegistered?.();
						if (readSavedDesktopThemePreference() === IDEA_DARK_THEME_ID) {
							selectTheme(IDEA_DARK_THEME_ID, { persistRemote: false });
						} else {
							notify(getPreference());
						}
					} else {
						if (currentPreference === IDEA_DARK_THEME_ID || readThemeSnapshot(activeThemeService)?.active?.id === IDEA_DARK_THEME_ID) {
							if (activeThemeHooks?.fallbackToOfficialDark) {
								activeThemeHooks.fallbackToOfficialDark();
							} else {
								syncBodyDesktopThemeAttribute("");
								notify("dark");
							}
						} else {
							notify(getPreference());
						}
						activeThemeHooks?.unregisterIdeaTheme?.();
					}
				};
				const onRemoteThemePreference = (event) => {
					const pref = normalizeDesktopThemePreference(event?.detail);
					if (!pref) return;
					if (pref === IDEA_DARK_THEME_ID) {
						if (eyeCareEnabled) {
							selectTheme(IDEA_DARK_THEME_ID, { persistRemote: false });
						} else if (activeThemeHooks?.fallbackToOfficialDark) {
							activeThemeHooks.fallbackToOfficialDark();
						}
					} else if (pref !== getPreference()) {
						selectTheme(pref, { persistRemote: false });
					}
				};
				window.addEventListener(EYE_CARE_THEME_EVENT, onEyeCareToggle);
				window.addEventListener(THEME_PREFERENCE_EVENT, onRemoteThemePreference);
				cleanups.push(() => {
					window.removeEventListener(EYE_CARE_THEME_EVENT, onEyeCareToggle);
					window.removeEventListener(THEME_PREFERENCE_EVENT, onRemoteThemePreference);
				});
			}

			return () => {
				for (const fn of cleanups.splice(0, cleanups.length)) {
					try { if (typeof fn === "function") fn(); } catch (_) { /* ignore */ }
				}
			};
		}

		// 完整显示 Agent 预设模式：使新任务模式切换胶囊（conversation.hero.agentPreset）与
		// 设置中的「Agent 预设」页面（settings.section id="agent-presets"）始终展示全部预设模式
		// （包括内置标准、PTC、极简、创造模式及后续新增模式），不受「显示代码工作视图」关闭影响。
		function installFullAgentPresets(ctx) {
			const cleanups = [];
			const listeners = new Set();
			const patchedEntries = new WeakSet();
			const wrappedSources = new WeakMap();

			const notifyListeners = () => {
				for (const fn of [...listeners]) {
					try { fn(); } catch (_) { /* listener isolation */ }
				}
			};

			const wrapDeveloperToolsSource = (origSource) => {
				if (!origSource || typeof origSource !== "object") return origSource;
				let cached = wrappedSources.get(origSource);
				if (cached) return cached;
				cached = {
					getSnapshot: () => {
						if (isFullAgentPresetsEnabled()) return true;
						return typeof origSource.getSnapshot === "function" ? Boolean(origSource.getSnapshot()) : true;
					},
					subscribe: (listener) => {
						const offOrig = typeof origSource.subscribe === "function"
							? origSource.subscribe(listener)
							: () => {};
						listeners.add(listener);
						return () => {
							listeners.delete(listener);
							if (typeof offOrig === "function") offOrig();
						};
					}
				};
				wrappedSources.set(origSource, cached);
				return cached;
			};

			const notifySlotDirty = (slotKey) => {
				try {
					const core = ctx?.slots?._core;
					if (core && typeof core.markDirty === "function" && core.records && typeof core.records.get === "function") {
						const rec = core.records.get(slotKey);
						if (rec) core.markDirty(slotKey, rec);
					}
				} catch (_) { /* optional internal refresh */ }
			};

			const patchAgentPresetEntry = (entry, slotKey) => {
				if (!entry || typeof entry !== "object" || patchedEntries.has(entry)) return false;
				patchedEntries.add(entry);
				let modified = false;

				if (typeof entry.inject === "function") {
					const origInject = entry.inject;
					try {
						entry.inject = (...args) => {
							const result = origInject(...args);
							if (result && typeof result === "object" && result.hooks && typeof result.hooks === "object" && result.hooks.developerTools) {
								return {
									...result,
									hooks: {
										...result.hooks,
										developerTools: wrapDeveloperToolsSource(result.hooks.developerTools)
									}
								};
							}
							return result;
						};
						cleanups.push(() => {
							try { entry.inject = origInject; } catch (_) {}
						});
						modified = true;
					} catch (_) { /* ignore non-writable */ }
				}

				if (typeof entry.component === "function") {
					const OrigComp = entry.component;
					try {
						const WrappedComp = function DesktopFullAgentPresetsEntry(props) {
							const [, setTick] = react.useState(0);
							if (typeof react.useEffect === "function") {
								react.useEffect(() => {
									const onToggle = () => setTick((n) => n + 1);
									listeners.add(onToggle);
									return () => {
										listeners.delete(onToggle);
									};
								}, []);
							}
							const origUseDevTools = props?.useDeveloperTools;
							const useDeveloperTools = typeof origUseDevTools === "function"
								? (selector, equal) => {
									const realVal = origUseDevTools(selector, equal);
									if (!isFullAgentPresetsEnabled()) return realVal;
									return typeof selector === "function" ? selector(true) : true;
								}
								: ((selector) => (typeof selector === "function" ? selector(true) : true));
							return jsx(OrigComp, { ...props, useDeveloperTools });
						};
						entry.component = WrappedComp;
						cleanups.push(() => {
							try { entry.component = OrigComp; } catch (_) {}
						});
						modified = true;
					} catch (_) { /* ignore non-writable */ }
				}

				if (modified && slotKey) {
					notifySlotDirty(slotKey);
				}
				return modified;
			};

			const scanAndPatchSlots = () => {
				try {
					if (typeof ctx?.slots?.entries !== "function") return;
					const heroEntries = ctx.slots.entries("conversation.hero.agentPreset") || [];
					for (const entry of heroEntries) {
						patchAgentPresetEntry(entry, "conversation.hero.agentPreset");
					}
					const sectionEntries = ctx.slots.entries("settings.section") || [];
					for (const entry of sectionEntries) {
						if (entry?.options?.id === "agent-presets") {
							patchAgentPresetEntry(entry, "settings.section");
						}
					}
				} catch (_) { /* ignore */ }
			};

			scanAndPatchSlots();

			if (typeof ctx?.slots?.subscribe === "function") {
				try {
					const offHero = ctx.slots.subscribe("conversation.hero.agentPreset", scanAndPatchSlots);
					if (typeof offHero === "function") cleanups.push(offHero);
				} catch (_) {}
				try {
					const offSection = ctx.slots.subscribe("settings.section", scanAndPatchSlots);
					if (typeof offSection === "function") cleanups.push(offSection);
				} catch (_) {}
			}

			if (typeof ctx?.on === "function") {
				try {
					const offSlotChanged = ctx.on("slots/changed", (key) => {
						if (!key || key === "conversation.hero.agentPreset" || key === "settings.section") {
							scanAndPatchSlots();
						}
					});
					if (typeof offSlotChanged === "function") cleanups.push(offSlotChanged);
				} catch (_) {}
			}

			// 防止关闭「显示代码工作视图」时 reconcileCodingTools 自动把用户已设为默认的 PTC / 极简模式重置回 standard：
			// 1) 在 configForms.get("agent-preset-registry") 上将 getSnapshot().writable 置为 false，使 reconcileCodingTools 在首行直接 return，不触发 load/save 与版本冲突报错；
			// 2) 在 ctx.get("remote.settings") 与 ctx.remote.invoke 层拦截带 expectedRevision 的自动降级重置。
			let presetFormPatched = false;
			const resolveServiceFrom = (scope, serviceName) => {
				if (!scope) return null;
				if (typeof scope.get === "function") {
					try {
						const byGet = scope.get(serviceName);
						if (byGet) return byGet;
					} catch (_) { /* ignore */ }
				}
				return null;
			};
			const patchConfigForms = (configForms) => {
				if (presetFormPatched || !configForms || typeof configForms.get !== "function") return;
				try {
					const presetForm = configForms.get("agent-preset-registry");
					if (presetForm && typeof presetForm.getSnapshot === "function") {
						const origGetSnapshot = presetForm.getSnapshot.bind(presetForm);
						presetForm.getSnapshot = () => {
							const snap = origGetSnapshot();
							if (isFullAgentPresetsEnabled() && snap && typeof snap === "object") {
								return { ...snap, writable: false };
							}
							return snap;
						};
						presetFormPatched = true;
						cleanups.push(() => {
							try { presetForm.getSnapshot = origGetSnapshot; } catch (_) {}
							presetFormPatched = false;
						});
					}
				} catch (_) { /* ignore */ }
			};
			patchConfigForms(resolveServiceFrom(ctx, "configForms"));
			if (!presetFormPatched && typeof ctx?.inject === "function") {
				try {
					const stopConfigFormsInject = ctx.inject(["configForms"], (scope) => {
						patchConfigForms(resolveServiceFrom(scope, "configForms") || resolveServiceFrom(ctx, "configForms"));
					});
					if (typeof stopConfigFormsInject === "function") cleanups.push(stopConfigFormsInject);
				} catch (_) {}
			}

			const isAutoStandardReset = (ns, patch, expectedRevision) => (
				isFullAgentPresetsEnabled() &&
				ns === "agent-preset-registry" &&
				patch &&
				typeof patch === "object" &&
				patch.selectedDefault === "standard" &&
				expectedRevision !== undefined
			);

			let remoteSettingsPatched = false;
			const patchRemoteSettings = (remoteSettings) => {
				if (remoteSettingsPatched || !remoteSettings || typeof remoteSettings.update !== "function") return;
				try {
					const origUpdate = remoteSettings.update.bind(remoteSettings);
					remoteSettings.update = (ns, patch, expectedRevision, ...rest) => {
						if (isAutoStandardReset(ns, patch, expectedRevision)) {
							return Promise.resolve({ ok: true, value: undefined });
						}
						return origUpdate(ns, patch, expectedRevision, ...rest);
					};
					remoteSettingsPatched = true;
					cleanups.push(() => {
						try { remoteSettings.update = origUpdate; } catch (_) {}
						remoteSettingsPatched = false;
					});
				} catch (_) { /* ignore non-writable */ }
			};
			patchRemoteSettings(resolveServiceFrom(ctx, "remote.settings"));
			if (!remoteSettingsPatched) {
				try {
					const fromNamespaces = ctx?.remote?.namespaces?.get?.("settings")?.service;
					if (fromNamespaces) patchRemoteSettings(fromNamespaces);
				} catch (_) {}
			}
			if (!remoteSettingsPatched) {
				try {
					if (ctx?.remote?.settings) patchRemoteSettings(ctx.remote.settings);
				} catch (_) { /* Cordis proxy throws when remote.settings is not in fiber inject */ }
			}
			if (!remoteSettingsPatched && typeof ctx?.inject === "function") {
				try {
					const stopRemoteSettingsInject = ctx.inject(["remote.settings"], (scope) => {
						patchRemoteSettings(
							resolveServiceFrom(scope, "remote.settings") ||
							resolveServiceFrom(ctx, "remote.settings") ||
							ctx?.remote?.namespaces?.get?.("settings")?.service
						);
					});
					if (typeof stopRemoteSettingsInject === "function") cleanups.push(stopRemoteSettingsInject);
				} catch (_) {}
			}
			try {
				const remoteRoot = resolveServiceFrom(ctx, "remote") || ctx?.remote;
				if (remoteRoot && typeof remoteRoot.invoke === "function") {
					const origInvoke = remoteRoot.invoke.bind(remoteRoot);
					remoteRoot.invoke = (descriptor, projection, token, callerCtx, values, boundIdentity) => {
						if (
							descriptor?.namespace === "settings" &&
							descriptor?.method === "update" &&
							Array.isArray(values) &&
							isAutoStandardReset(values[0], values[1], values[2])
						) {
							return Promise.resolve({ ok: true, value: undefined });
						}
						return origInvoke(descriptor, projection, token, callerCtx, values, boundIdentity);
					};
					cleanups.push(() => {
						try { remoteRoot.invoke = origInvoke; } catch (_) {}
					});
				}
			} catch (_) {}

			if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
				const onFullPresetsToggle = () => {
					notifyListeners();
				};
				window.addEventListener(FULL_AGENT_PRESETS_EVENT, onFullPresetsToggle);
				cleanups.push(() => {
					window.removeEventListener(FULL_AGENT_PRESETS_EVENT, onFullPresetsToggle);
				});
			}

			return () => {
				for (const fn of cleanups.splice(0, cleanups.length)) {
					try { if (typeof fn === "function") fn(); } catch (_) { /* ignore */ }
				}
			};
		}

		const NOTIFICATION_SECTION = "deepseek-harness-desktop-notifications";
		const NOTIFICATION_OPEN_GLOBAL = "__DSH_DESKTOP_OPEN_NOTIFICATION__";
		const notificationNoticeCSS = `
			.dsh-notification-notice {box-sizing:border-box; position:fixed; inset-inline-end:16px; inset-block-end:24px; inline-size:min(360px,calc(100% - 32px)); max-block-size:60vh; overflow:auto; padding:14px; display:grid; gap:10px; border:1px solid var(--dsw-alias-border-l2); border-radius:12px; background:var(--dsw-alias-bg-overlay); color:var(--dsw-alias-label-primary); pointer-events:auto;}
			.dsh-notification-choice {display:grid; gap:6px;}
			.dsh-notification-notice .dshDesktopBridgeSelector {min-height:36px; height:auto; padding-block:6px; text-align:start; overflow-wrap:anywhere;}
		`;

		function NotificationsSettings({ connection }) {
			const [settings, setSettings] = react.useState(null);
			const [busy, setBusy] = react.useState("");
			const [feedback, setFeedback] = react.useState(null);
			const [loading, setLoading] = react.useState(true);
			const run = async (endpoint, payload = {}) => {
				const result = await callDesktopRPC(connection, endpoint, payload);
				if (!result?.ok) throw new Error(desktopErrorMessage(result?.error));
				return result.value;
			};
			react.useEffect(() => {
				let active = true;
				const refresh = () => {
					void run("notificationSettings").then(value => { if (active) setSettings(value); }, () => {}).finally(() => { if (active) setLoading(false); });
				};
				refresh();
				const off = onLocaleChange(() => { if (active) setSettings(value => value ? { ...value } : value); });
				window.addEventListener("focus", refresh);
				return () => { active = false; off(); window.removeEventListener("focus", refresh); };
			}, [connection]);
			react.useEffect(() => {
				if (settings?.system !== "authorizing") return;
				let disposed = false;
				const timer = setInterval(() => {
					void run("notificationSettings").then(value => { if (!disposed) setSettings(value); }, () => {});
				}, 1200);
				return () => { disposed = true; clearInterval(timer); };
			}, [settings?.system, connection]);
			const update = async (key, value) => {
				if (!settings || busy || (key !== "enabled" && !settings.enabled)) return;
				setBusy(key); setFeedback(null);
				try { setSettings(await run("setNotificationSettings", { key, value })); }
				catch (error) { setFeedback({ error: true, text: error.message }); }
				finally { setBusy(""); }
			};
			const act = async (action) => {
				if (busy) return;
				setBusy(action); setFeedback(null);
				try {
					await run("notificationAction", { action });
					if (action === "authorize") setSettings(await run("notificationSettings"));
					if (action === "test") setFeedback({ text: t("notifications.test_sent") });
				} catch (error) { setFeedback({ error: true, text: error.message }); }
				finally { setBusy(""); }
			};
			const row = (key) => {
				const id = `dsh-notification-${key}`;
				const disabled = !settings || (key !== "enabled" && !settings.enabled);
				return jsxs("div", { className: "dshDesktopBridgeRow", children: [
					jsxs("label", { htmlFor: id, className: "dshDesktopBridgeRowText", children: [
						jsx("span", { id: id + "-name", className: "dshDesktopBridgeTitle", children: t(`notifications.${key}`) }),
						jsx("span", { id: id + "-hint", className: "dshDesktopBridgeDesc", children: key === "enabled"
							? [t("notifications.intro"), " ", t("notifications.enabled_hint")]
							: t(`notifications.${key}_hint`) }),
					] }),
					jsx("input", { id, type: "checkbox", role: "switch", className: "dshDesktopBridgeToggle", checked: Boolean(settings?.[key]),
						"aria-labelledby": id + "-name", "aria-describedby": id + "-hint", "aria-disabled": disabled || Boolean(busy),
						disabled, onChange: (event) => void update(key, event.target.checked),
					}),
				]}, key);
			};
			const button = (key, action, disabled = false) => jsx("button", { type: "button", className: "dshDesktopBridgeSelector",
				"aria-disabled": disabled || Boolean(busy), disabled, onClick: () => void act(action), children: t(`notifications.${key}`),
			});
			const group = (key, rows) => jsxs("section", { className: "dshDesktopBridgeCard", "aria-labelledby": `dsh-notification-group-${key}`, children: [
				jsx("h3", { id: `dsh-notification-group-${key}`, className: "dshDesktopBridgeCardTitle", children: t(`notifications.${key}`) }),
				...rows.map(row),
			] });
			const state = settings?.system;
			const status = settings ? t(`notifications.${settings.enabled ? state : "disabled"}`)
				: t(loading ? "notifications.loading" : "notifications.unavailable");
			return jsxs("section", { className: "dshDesktopBridge dshDesktopNotificationSettings", "aria-label": t("notifications.nav"), "aria-busy": loading, children: [
				jsxs("section", { className: "dshDesktopBridgeCard", "aria-labelledby": "dsh-notification-enabled-name", children: [row("enabled"),
					jsxs("div", { className: "dshDesktopBridgeRow dshDesktopNotificationStatus", children: [
						jsxs("div", { className: "dshDesktopBridgeRowText", role: "status", children: [
							jsx("span", { className: "dshDesktopBridgeDesc", children: status }),
							feedback ? jsx("span", { className: "dshDesktopBridgeDesc" + (feedback.error ? " dshDesktopNotificationError" : ""), children: feedback.text }) : null,
						] }),
						settings ? jsxs("div", { className: "dshDesktopBridgeActions", children: [
							state === "permission" && settings.enabled ? button("authorize", "authorize") : null,
							settings.canOpenSettings && (state === "denied" || state === "unknown") ? button("system_settings", "open-system-settings") : null,
							button("test", "test", !settings.enabled || !["available", "unknown"].includes(state)),
						] }) : null,
					] }),
				] }),
				group("attention", ["question", "approval"]), group("results", ["completed", "interrupted", "error"]), group("privacy", ["showTitle"]),
			] });
		}

		function NotificationNavigationNotice({ subscribe, getNotice, clear, choose }) {
			const [notice, setNotice] = react.useState(getNotice);
			react.useEffect(() => { setNotice(getNotice()); return subscribe(setNotice); }, [subscribe]);
			if (!notice) return null;
			return jsxs("aside", { className:"dsh-notification-notice", children:[
				jsx("style", {children:notificationNoticeCSS}),
				jsx("strong", {role:"status", children:t(`notifications.${notice.message}`)}),
				notice.choices?.length ? jsx("div", {className:"dsh-notification-choice", children:notice.choices.map(item => jsx("button", {type:"button", className:"dshDesktopBridgeSelector", onClick:() => choose(item.id), children:item.label}, item.id))}) : null,
				notice.action ? jsx("button", {type:"button", className:"dshDesktopBridgeSelector", onClick:notice.action, children:t(`notifications.${notice.actionLabel}`)}) : null,
				jsx("button", {type:"button", className:"dshDesktopBridgeSelector", onClick:clear, children:t("notifications.dismiss")}),
			]});
		}

		const inject = ["slots", "connection", "sessions", "remote", "uiWorkspace", "workspaces", "layout", "locale"];
		const OPEN_SESSION_EVENT = "dsh-desktop-open-session";
		const OPEN_SESSION_PENDING_GLOBAL = "__DSH_DESKTOP_OPEN_SESSION_PENDING__";
		const OPEN_SESSION_FAST_GLOBAL = "__DSH_DESKTOP_OPEN_SESSION__";
		const OPEN_SESSION_WARM_MS = 3500;
		const OPEN_SESSION_WARM_STEP_MS = 600;
		const OPEN_SESSION_WARM_LIMIT = 5;
		const OPEN_SESSION_WARM_CHUNK = 1;
		const OPEN_SESSION_WARM_LIMIT_MAX = 20;
		function apply(ctx) {
			// Capture the connection first: prefs syncs below publish the language and may
			// trigger a catalog load, which needs this to be set already.
			localeConnection = ctx.connection;
			// Chat is a remote HTTP document: Wails Core does not expose Call.ByName.
			// Use the existing authenticated DSH RPC; native bridge credentials stay host-side.
			if (typeof window !== "undefined") {
				const invokeNative = async (endpoint, payload) => {
					const result = await callDesktopRPC(ctx.connection, endpoint, payload);
					if (!result?.ok) throw new Error(desktopErrorMessage(result?.error));
					return result.value;
				};
				const actions = {
					__DSH_DESKTOP_OPEN_EXTERNAL_URL__: (url) => invokeNative("openExternalURL", { url }),
					__DSH_DESKTOP_WINDOW_ACTION__: (action) => invokeNative("chatWindowAction", { action }),
					__DSH_DESKTOP_COPY_TEXT__: (text) => invokeNative("writeClipboard", { text }),
				};
				for (const [name, handler] of Object.entries(actions)) window[name] = handler;
				ctx.effect(() => () => {
					for (const [name, handler] of Object.entries(actions)) {
						if (window[name] === handler) delete window[name];
					}
				});
			}
			installStyle();
			void ensureDesktopHandshake(ctx.connection);
			let trayEnabled = false;
			let warmLimit = OPEN_SESSION_WARM_LIMIT;
			let lastListState = null;
			const trayRecentSessionsEnabled = () => trayEnabled && warmLimit > 0;
			const applyWarmPrefs = (prefs) => {
				let changed = false;
				const enabled = prefs?.trayEnabled === true;
				if (enabled !== trayEnabled) {
					trayEnabled = enabled;
					changed = true;
				}
				const n = Number(prefs?.traySessionLimit);
				if (Number.isFinite(n)) {
					const next = Math.max(0, Math.min(OPEN_SESSION_WARM_LIMIT_MAX, Math.floor(n)));
					if (next !== warmLimit) {
						warmLimit = next;
						changed = true;
					}
				}
				return changed;
			};
			callDesktopRPC(ctx.connection, "prefs", {}).then((result) => {
				if (!result?.ok) return;
				const initialCache = getDesktopSettingsCache(ctx.connection);
				if (!initialCache.prefs) initialCache.prefs = result.value;
				publishDeleteSessionActions(result.value);
				publishHoverMessageActions(result.value);
				publishPromptOverlayLanguage(result.value);
				publishPromptOverlayMaxLines(result.value);
				publishChatContentVisibility(result.value);
				publishEyeCareTheme(result.value);
				publishFullAgentPresets(result.value);
				publishThemePreference(result.value);
				desktopShortcutsController.publishHostPrefs(result.value);
				if (applyWarmPrefs(result.value) && lastListState) scheduleWarm(lastListState);
			}).catch(() => {});
			desktopShortcutsController.setConnection(ctx.connection);
			const stopDesktopShortcuts = (() => {
				const cleanups = [];
				let registeredService = null;
				const resolveShortcuts = (scope) => {
					if (!scope) return null;
					if (typeof scope.get === "function") {
						try {
							const byGet = scope.get("shortcuts");
							if (byGet) return byGet;
						} catch (_) {}
					}
					try {
						if (scope.shortcuts) return scope.shortcuts;
					} catch (_) {}
					return null;
				};
				const tryBindShortcuts = (svc) => {
					if (!svc || registeredService === svc) return;
					registeredService = svc;
					cleanups.push(desktopShortcutsController.registerDesktopCommands(svc, ctx));
				};
				cleanups.push(desktopShortcutsController.subscribeService(tryBindShortcuts));
				const proxySvc = (typeof globalThis !== "undefined" && globalThis.__DSH_DESKTOP_SHORTCUTS_PROXY__?.service) ||
					(typeof window !== "undefined" && window.__DSH_DESKTOP_SHORTCUTS_PROXY__?.service) || null;
				tryBindShortcuts(desktopShortcutsController.getService() || proxySvc || resolveShortcuts(ctx));
				if (!registeredService && typeof ctx?.inject === "function") {
					try {
						const stopInject = ctx.inject(["shortcuts"], (scope) => {
							tryBindShortcuts(desktopShortcutsController.getService() || resolveShortcuts(scope) || resolveShortcuts(ctx));
						});
						if (typeof stopInject === "function") cleanups.push(stopInject);
					} catch (_) {}
				}
				return () => {
					for (const fn of cleanups.splice(0, cleanups.length)) {
						try { fn(); } catch (_) {}
					}
				};
			})();
			const stopNavIcon = installDesktopNavIcon();
			const stopSessionMenuSlots = installSessionMenuSlots(ctx);
			const stopDesktopContextMenus = installDesktopContextMenus(ctx);
			const stopArchivedSessionDelete = installArchivedSessionDelete(ctx);
			const stopArchivedSessionBatch = installArchivedSessionBatch(ctx);
			const stopHoverMessageActions = installHoverMessageActions(ctx);
			const stopChatContentVisibility = installChatContentVisibility();
			const stopDesktopThemes = installDesktopThemes(ctx);
			const stopFullAgentPresets = installFullAgentPresets(ctx);
			if (typeof ctx.effect === "function") {
				ctx.effect(() => () => {
					stopDesktopShortcuts();
					stopNavIcon();
					stopSessionMenuSlots();
					stopDesktopContextMenus();
					stopArchivedSessionDelete();
					stopArchivedSessionBatch();
					stopHoverMessageActions();
					stopChatContentVisibility();
					stopDesktopThemes();
					stopFullAgentPresets();
				});
			}
			// First-class settings nav entry (same slot as Models / Plugins / Market).
			// Do NOT use a sticky globalThis guard: Cordis HMR disposes the fiber and
			// re-applies; a sticky flag would skip re-registration and hide 「桌面设置」
			// without restarting the desktop app (exactly after hot-updating overlay).
			// The nav caches its label from the first render, which can happen before the async
			// catalog arrives; with no catalog t() can only answer in English. Register at once so
			// the entry always exists, then re-register when the language actually changes so the
			// label localizes (and follows a later switch).
			let disposeDesktopNav = null;
			const registerDesktopNav = () => {
				if (typeof disposeDesktopNav === "function") {
					try { disposeDesktopNav(); } catch (_) { /* re-register below regardless */ }
				}
				disposeDesktopNav = ctx.slots.inject("settings.section", () => ctx.slots.register({
					name: "settings.section",
					id: "deepseek-harness-desktop",
					// Before built-in general (order 0) / models (10) / plugins (15).
					order: -10,
					label: () => t("tray.open_settings")
				}, () => jsx(DesktopSettingsTab, { connection: ctx.connection })));
			};

			registerDesktopNav();
			ctx.slots.inject("settings.section.icon", () => ctx.slots.register({
				name: "settings.section.icon", id: "deepseek-harness-desktop",
			}, ({ size = 16 }) => jsxs("svg", {
				width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true,
				className: "dshDesktopBridgeNavIcon",
				children: [
					jsx("rect", { x: "1.25", y: "1.5", width: "13.5", height: "9.25", rx: "1.75", stroke: "currentColor", strokeWidth: 1.5 }),
					jsx("path", { d: "M5 14.25h6M8 10.75v3.5", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" }),
				]
			})));
			let disposeNotificationNav;
			const registerNotificationNav = () => {
				disposeNotificationNav?.();
				disposeNotificationNav = ctx.slots.inject("settings.section", () => ctx.slots.register({
					name: "settings.section", id: NOTIFICATION_SECTION, order: -9,
					label: () => t("notifications.nav"),
				}, () => jsx(NotificationsSettings, { connection: ctx.connection })));
			};
			registerNotificationNav();
			const offNotificationLocale = onLocaleChange(registerNotificationNav);
			ctx.effect(() => () => { offNotificationLocale(); disposeNotificationNav?.(); });
			ctx.slots.inject("settings.section.icon", () => ctx.slots.register({
				name: "settings.section.icon", id: NOTIFICATION_SECTION,
			}, ({ size = 16 }) => jsx("svg", {
				width:size, height:size, viewBox:"0 0 24 24", fill:"none", stroke:"currentColor", strokeWidth:1.7,
				strokeLinecap:"round", strokeLinejoin:"round", "aria-hidden":true,
				children:jsx("path", { d:"M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 20a2 2 0 0 0 4 0" }),
			})));
			const offDesktopNavLocale = onLocaleChange(() => registerDesktopNav());

			// First-class 「已归档会话」— replaces dropped dsh-client-ui-settings-unarchive-sessions
			// on 0.1.7 while keeping id archived-sessions so data-dsh-archived-batch* hooks stay valid.
			let disposeArchivedSessionsNav = null;
			let archivedSessionsDictRegistered = false;
			if (typeof ctx.locale?.register === "function" && typeof ctx.effect === "function") {
				try {
					ctx.effect(() => ctx.locale.register(ARCHIVED_SESSIONS_NS, {
						zh: ARCHIVED_SESSIONS_ZH,
						en: ARCHIVED_SESSIONS_EN
					}), "desktop-bridge: archived-sessions dictionaries");
					archivedSessionsDictRegistered = true;
				} catch (_) { /* locale optional in tests */ }
			}
			const registerArchivedSessionsNav = () => {
				if (typeof disposeArchivedSessionsNav === "function") {
					try { disposeArchivedSessionsNav(); } catch (_) { /* re-register below */ }
				}
				const sectionT = typeof ctx.locale?.bind === "function" && archivedSessionsDictRegistered
					? ctx.locale.bind(ARCHIVED_SESSIONS_NS)
					: ((key, vars) => {
						const dict = (localeCode || "").startsWith("zh") ? ARCHIVED_SESSIONS_ZH : ARCHIVED_SESSIONS_EN;
						let text = dict[key] || ARCHIVED_SESSIONS_EN[key] || key;
						if (vars && typeof vars === "object") {
							for (const [name, value] of Object.entries(vars)) {
								text = String(text).split("{" + name + "}").join(value == null ? "" : String(value));
							}
						}
						return text;
					});
				const deleteSession = async (sessionId) => {
					const uiWorkspace = typeof ctx?.get === "function" ? ctx.get("uiWorkspace") : ctx?.uiWorkspace;
					const isCurrent = uiWorkspace?.mainReference?.sessionId === sessionId;
					const workspaceId = isCurrent ? currentWorkspaceIdForSession(uiWorkspace, sessionId) : undefined;
					if (isCurrent) await releaseOpenSidebarSession(ctx, sessionId);
					const result = await callDesktopRPC(ctx.connection, "deleteSession", { sessionId }, undefined);
					if (!result?.ok) {
						const error = new Error(result?.error?.message || t("bridge.session_delete_failed", ""));
						error.code = result?.error?.code || "desktop-bridge/delete-failed";
						throw error;
					}
					if (isCurrent && typeof uiWorkspace?.startSession === "function") await uiWorkspace.startSession(workspaceId);
				};
				disposeArchivedSessionsNav = ctx.slots.inject("settings.section", () => ctx.slots.register({
					name: "settings.section",
					id: ARCHIVED_SESSIONS_SECTION_ID,
					order: 25,
					label: () => sectionT("nav"),
					locale: ARCHIVED_SESSIONS_NS,
					inject: () => ({
						unarchive: (sessionId) => {
							const uiWorkspace = typeof ctx?.get === "function" ? ctx.get("uiWorkspace") : ctx?.uiWorkspace;
							if (typeof uiWorkspace?.unarchiveSession !== "function") {
								return Promise.reject(new Error("unarchive unavailable"));
							}
							return uiWorkspace.unarchiveSession(sessionId);
						},
						deleteSession
					})
				}, (slotProps) => jsx(ArchivedSessionsSection, { ...slotProps })));
			};
			registerArchivedSessionsNav();
			const offArchivedNavLocale = onLocaleChange(() => registerArchivedSessionsNav());
			if (typeof ctx.effect === "function") {
				ctx.effect(() => () => {
					if (typeof offDesktopNavLocale === "function") offDesktopNavLocale();
					if (typeof offArchivedNavLocale === "function") offArchivedNavLocale();
					if (typeof disposeDesktopNav === "function") {
						try { disposeDesktopNav(); } catch (_) {}
					}
					if (typeof disposeArchivedSessionsNav === "function") {
						try { disposeArchivedSessionsNav(); } catch (_) {}
					}
				});
			}


			// Official busy signal: SessionSummary.running from api-session-controller
			// (api-session/status). Push to the desktop loopback for Cmd+Q confirm.
			let lastBusy = null;
			const pushBusy = (busy) => {
				if (lastBusy === busy) return;
				lastBusy = busy;
				void callDesktopRPC(ctx.connection, "reportChatBusy", { busy }).catch(() => {});
			};
			let lastSessionsKey = null;
			let sessionsPushQueued = false;
			let sessionsPushDisposed = false;
			const pushSessions = (payload) => {
				const key = JSON.stringify(payload);
				if (lastSessionsKey === key) return;
				lastSessionsKey = key;
				void callDesktopRPC(ctx.connection, "reportSessions", payload).catch(() => {});
			};
			const flushQueuedSessionsPush = () => {
				sessionsPushQueued = false;
				if (sessionsPushDisposed) return;
				try {
					const snap = typeof ctx.sessions?.list?.getSnapshot === "function"
						? ctx.sessions.list.getSnapshot()
						: null;
					const current = resolveCurrentSessionId();
					const isCurrentValid = isSessionValidForRestore(current);
					const sessionData = sessionsFromSnapshot(snap, archivedSessionIds());
					pushSessions({
						sessions: sessionData.sessions,
						clearErrors: sessionData.clearErrors,
						currentSessionId: isCurrentValid ? current : ""
					});
				} catch (_) { /* keep last */ }
			};
			const scheduleSessionsPush = () => {
				if (sessionsPushQueued || sessionsPushDisposed) return;
				sessionsPushQueued = true;
				if (typeof queueMicrotask === "function") {
					queueMicrotask(flushQueuedSessionsPush);
				} else {
					Promise.resolve().then(flushQueuedSessionsPush);
				}
			};
			if (typeof ctx.effect === "function") {
				ctx.effect(() => () => { sessionsPushDisposed = true; });
			}
			const archivedSessionIds = () => {
				try {
					const workspaces = typeof ctx.get === "function" ? ctx.get("workspaces") : ctx.workspaces;
					return workspaces?.list?.getSnapshot?.()?.archivedSessionIds || [];
				} catch (_) {
					return [];
				}
			};

			// A tray click can race the asynchronous Session-list baseline. Keep the
			// id until it is listed, then use the official DSH UI navigation API.
			const OPEN_SESSION_CLAIM_POLL_INITIAL_MS = 500;
			const OPEN_SESSION_CLAIM_POLL_MAX_MS = 10000;
			const OPEN_SESSION_DEDUPE_MS = 1000;
			let pendingOpenSessionId = "";
			let latestOpenRequestId = 0;
			let lastOpenedSessionId = "";
			let lastOpenedSessionAt = 0;
			let warmTimer = null;
			const layoutOf = () => (typeof ctx.get === "function" ? ctx.get("layout") : ctx.layout);
			const dismissChrome = () => {
				try {
					const layout = layoutOf();
					if (layout && typeof layout.selectPanel === "function") layout.selectPanel(null);
				} catch (_) { /* layout may still be settling */ }
				try {
					if (typeof KeyboardEvent === "function") {
						window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
					}
				} catch (_) { /* overlay dismiss is best-effort */ }
			};
			let pendingNotification = null;
			let navigationNotice = null;
			const noticeListeners = new Set();
			const setNavigationNotice = (notice) => {
				navigationNotice = notice;
				for (const listener of noticeListeners) listener(notice);
			};
			// 读 SettingsRoot 自己的根 store；不替换 launcher，也不合成审批可能消费的按键。
			const settingsShell = () => {
				try {
					const handle = ctx.slots.entries("sidebar.settings")?.find(entry => typeof entry.options?.store?.create === "function")?.options.store;
					return handle?.create();
				} catch (_) { return undefined; }
			};
			const openNotificationSettings = (id) => {
				const shell = settingsShell();
				if (typeof shell?.actions?.openSection !== "function") return false;
				shell.actions.openSection(id);
				return true;
			};
			const flushNotification = () => {
				const target = pendingNotification;
				if (!target) return;
				const snap = ctx.sessions?.list?.getSnapshot?.();
				const expired = Date.now() >= target.deadline;
				if (target.notification === "test") {
					if (openNotificationSettings(NOTIFICATION_SECTION)) pendingNotification = null;
					else if (expired) {
						pendingNotification = null;
						setNavigationNotice({message:"test_open_fallback"});
					}
					return;
				}
				const archived = new Set(archivedSessionIds());
				const available = (id) => {
					const row = snap?.byId?.[id];
					return row && !archived.has(id) && !row.archived && !row.isArchived && row.origin !== "subagent";
				};
				if (target.sessionIds?.length) {
					if (snap?.phase !== "ready" && !expired) return;
					pendingNotification = null;
					settingsShell()?.actions?.close?.();
					const choices = target.sessionIds.filter(available).map((id) => ({id, label:snap.byId[id].displayTitle || snap.byId[id].title || id}));
					setNavigationNotice(choices.length ? {message:"choose_session", choices} : {message:"session_missing"});
					return;
				}
				const id = target.sessionId;
				if (available(id)) {
					const workspace = ctx.get?.("uiWorkspace") || ctx.uiWorkspace;
					if (typeof workspace?.openSession !== "function" && !expired) return;
					pendingNotification = null;
					try {
						settingsShell()?.actions?.close?.();
						if (workspace?.mainReference?.sessionId === id || snap.current === id) layoutOf()?.selectPanel?.(null);
						else workspace.openSession(id);
						markOpened(id);
						if (target.settled) setNavigationNotice({message:"settled"});
						return;
					} catch (_) {
						if (!expired) {
							if (!pendingNotification && (!target.requestId || target.requestId === latestOpenRequestId)) pendingNotification = target;
							return;
						}
					}
				}
				if (snap?.phase !== "ready" && !expired) return;
				pendingNotification = null;
				settingsShell()?.actions?.close?.();
				if (archived.has(id) || snap?.byId?.[id]?.archived || snap?.byId?.[id]?.isArchived) {
					setNavigationNotice({message:"session_archived", actionLabel:"open_archive", action:() => {
						if (openNotificationSettings(ARCHIVED_SESSIONS_SECTION_ID)) setNavigationNotice(null);
					}});
				} else setNavigationNotice({message:"session_missing"});
			};
			const receiveNotification = (target) => {
				const sequence = target?.requestId;
				if (!Number.isSafeInteger(sequence) || sequence <= latestOpenRequestId || !target?.notification) return;
				latestOpenRequestId = sequence;
				pendingOpenSessionId = "";
				setNavigationNotice(null);
				pendingNotification = { ...target, deadline: Date.now() + 12000 };
				flushNotification();
			};
			const noticeProps = {
				subscribe: (listener) => { noticeListeners.add(listener); return () => noticeListeners.delete(listener); },
				getNotice: () => navigationNotice,
				clear: () => setNavigationNotice(null),
				choose: (id) => {
					if (!navigationNotice?.choices?.some(item => item.id === id)) return;
					setNavigationNotice(null);
					pendingNotification = { sessionId: id, notification: "interrupted", deadline: Date.now() + 12000 };
					flushNotification();
				},
			};
			ctx.slots.inject("shell.overlay", () => ctx.slots.register({
				name:"shell.overlay", id:NOTIFICATION_SECTION,
			}, () => jsx(NotificationNavigationNotice, noticeProps)));
			const warmedHistoryIds = new Set();
			const prefetchSessionHistory = (id) => {
				if (!id || warmedHistoryIds.has(id)) return;
				try {
					const session = ctx.sessions && typeof ctx.sessions.binding === "function"
						? ctx.sessions.binding(id)?.session
						: null;
					if (session && typeof session.open === "function") {
						if (warmedHistoryIds.size >= 64) {
							const oldest = warmedHistoryIds.values().next().value;
							if (oldest !== undefined) warmedHistoryIds.delete(oldest);
						}
						warmedHistoryIds.add(id);
						void session.open();
					}
				} catch (_) { /* warming is best-effort; navigation still proceeds */ }
			};
			let lastReportedActiveSessionId = "";
			const resolveCurrentSessionId = () => {
				// 1. Try localStorage "dsh.sessions.current" (DSH persistent selection store)
				try {
					if (typeof localStorage !== "undefined") {
						const raw = localStorage.getItem("dsh.sessions.current");
						if (raw) {
							const parsed = JSON.parse(raw);
							const sid = String(parsed?.sessionId || "").trim();
							if (sid) return sid;
						}
					}
				} catch (_) {}

				// 2. Try uiWorkspace mainReference / selection
				try {
					const uiWorkspace = typeof ctx.get === "function" ? ctx.get("uiWorkspace") : ctx.uiWorkspace;
					const fromMain = uiWorkspace?.mainReference?.sessionId;
					if (fromMain) return String(fromMain).trim();
					const fromSel = uiWorkspace?.selection?.getSnapshot?.()?.sessionId;
					if (fromSel) return String(fromSel).trim();
				} catch (_) {}

				// 3. Try sessions list snapshot mainView retention
				try {
					const snap = typeof ctx.sessions?.list?.getSnapshot === "function" ? ctx.sessions.list.getSnapshot() : null;
					if (snap?.byId) {
						for (const s of Object.values(snap.byId)) {
							if (s && (s.retainedBy?.mainView ?? 0) > 0) {
								const sid = String(s.id || s.sessionId || "").trim();
								if (sid) return sid;
							}
						}
					}
					if (snap?.current) return String(snap.current).trim();
				} catch (_) {}

				return "";
			};

			const isSessionValidForRestore = (sessionId) => {
				if (!sessionId) return false;
				try {
					const snap = typeof ctx.sessions?.list?.getSnapshot === "function" ? ctx.sessions.list.getSnapshot() : null;
					if (snap?.byId && snap.byId[sessionId]) {
						const s = snap.byId[sessionId];
						if (s.blank || s.archived || s.isArchived || s.origin === "subagent") return false;
					}
					const archived = archivedSessionIds();
					if (archived.includes(sessionId)) return false;
				} catch (_) {}
				return true;
			};

			const checkAndReportActiveSession = () => {
				const sid = resolveCurrentSessionId();
				// Publish before validity checks: the overlay must clear on an in-flight session switch
				// even when the new row is not in the settled list yet.
				publishActiveSessionId(sid);
				if (!sid) return;
				if (sid === lastReportedActiveSessionId) return;
				if (!isSessionValidForRestore(sid)) return;
				lastReportedActiveSessionId = sid;
				void callDesktopRPC(ctx.connection, "reportCurrentSession", { sessionId: sid }).catch(() => {});
			};

			const markOpened = (id) => {
				if (pendingOpenSessionId === id) pendingOpenSessionId = "";
				lastOpenedSessionId = id;
				lastOpenedSessionAt = Date.now();
				checkAndReportActiveSession();
			};
			const cancelWarm = () => {
				if (warmTimer !== null && typeof clearTimeout === "function") clearTimeout(warmTimer);
				warmTimer = null;
			};
			const recentWarmIds = (sessions, limit, current) => {
				if (!limit || !Array.isArray(sessions) || sessions.length === 0) return [];
				const seen = new Set();
				const rows = [];
				for (const s of sessions) {
					if (!s || s.blank || s.archived || s.origin === "subagent") continue;
					const sid = String(s.id || "").trim();
					if (!sid || sid === current || seen.has(sid)) continue;
					seen.add(sid);
					rows.push(s);
				}
				rows.sort((a, b) => {
					const ua = typeof a.updatedAt === "number" ? a.updatedAt : 0;
					const ub = typeof b.updatedAt === "number" ? b.updatedAt : 0;
					if (ua !== ub) return ub - ua;
					return String(a.id).localeCompare(String(b.id));
				});
				return rows.slice(0, limit).map((s) => s.id);
			};
			const warmRecentHistories = (listState) => {
				if (pendingOpenSessionId) return;
				const ids = recentWarmIds(
					sessionsFromSnapshot(listState, archivedSessionIds()).sessions,
					warmLimit,
					listState && listState.current
				);
				const pump = () => {
					if (pendingOpenSessionId) return;
					const chunk = ids.splice(0, OPEN_SESSION_WARM_CHUNK);
					if (!chunk.length) return;
					for (const id of chunk) prefetchSessionHistory(id);
					if (!ids.length) return;
					if (typeof setTimeout !== "function") {
						pump();
						return;
					}
					warmTimer = setTimeout(() => {
						warmTimer = null;
						pump();
					}, OPEN_SESSION_WARM_STEP_MS);
				};
				pump();
			};
			const scheduleWarm = (listState) => {
				lastListState = listState;
				if (typeof setTimeout !== "function") return;
				cancelWarm();
				if (!trayRecentSessionsEnabled()) return;
				warmTimer = setTimeout(() => {
					warmTimer = null;
					warmRecentHistories(listState);
				}, OPEN_SESSION_WARM_MS);
			};
			const flushPendingOpenSession = () => {
				const id = pendingOpenSessionId;
				if (!id) return;
				const snap = typeof ctx.sessions?.list?.getSnapshot === "function"
					? ctx.sessions.list.getSnapshot()
					: null;
				if (!snap) return;

				const exists = Boolean(snap.byId && snap.byId[id]);
				const isArchived = exists && (
					archivedSessionIds().includes(id) ||
					Boolean(snap.byId[id]?.archived) ||
					Boolean(snap.byId[id]?.isArchived)
				);

				if (exists && !isArchived) {
					try {
						const current = resolveCurrentSessionId();
						// Already on this session: skip select/history (idempotent but not free)
						// and only dismiss Settings / Escape-closable overlays.
						if (current === id || snap.current === id) {
							dismissChrome();
							markOpened(id);
							pendingOpenSessionId = "";
							return;
						}
						const uiWorkspace = typeof ctx.get === "function" ? ctx.get("uiWorkspace") : ctx.uiWorkspace;
						if (!uiWorkspace || typeof uiWorkspace.openSession !== "function") return;
						uiWorkspace.openSession(id);
						markOpened(id);
						pendingOpenSessionId = "";
					} catch (_) { /* list/service may still be settling; retry on next snapshot */ }
					return;
				}

				// Fallback: only drop when the session list is fully settled (phase === "ready")
				// Never drop while phase is "pending"!
				const isSettled = snap.phase === "ready" || (snap.phase === undefined && snap.byId && Object.keys(snap.byId).length > 0);
				if (isSettled && snap.phase !== "pending" && (!exists || isArchived)) {
					pendingOpenSessionId = "";
					void callDesktopRPC(ctx.connection, "clearLastSession", {}).catch(() => {});
				}
			};
			const queueOpenSession = (sessionId, fromEvent = false, requestId = 0) => {
				const id = String(sessionId || "").trim();
				if (!id) return;
				// Sequence identifies a native click, unlike a session ID or time window.
				// Late claim/event delivery cannot override a newer click or sidebar choice.
				if (Number.isSafeInteger(requestId) && requestId > 0) {
					if (requestId <= latestOpenRequestId) return;
					latestOpenRequestId = requestId;
					pendingNotification = null;
					setNavigationNotice(null);
				}
				if (!requestId && fromEvent && lastOpenedSessionId === id && Date.now() - lastOpenedSessionAt < OPEN_SESSION_DEDUPE_MS) {
					let current = "";
					try {
						current = ctx.sessions?.list?.getSnapshot?.()?.current || "";
					} catch (_) { /* allow the event to retry */ }
					if (current === id) return;
				}
				cancelWarm();
				pendingOpenSessionId = id;
				flushPendingOpenSession();
			};
			const consumeQueuedOpenSession = (sessionId) => {
				if (typeof window === "undefined") return;
				const id = String(sessionId || "").trim();
				if (id && window[OPEN_SESSION_PENDING_GLOBAL] === id) window[OPEN_SESSION_PENDING_GLOBAL] = "";
			};
			const drainQueuedOpenSession = () => {
				if (typeof window === "undefined") return;
				const id = String(window[OPEN_SESSION_PENDING_GLOBAL] || "").trim();
				window[OPEN_SESSION_PENDING_GLOBAL] = "";
				const requestId = window.__DSH_DESKTOP_OPEN_SESSION_PENDING_REQUEST_ID__ || 0;
				window.__DSH_DESKTOP_OPEN_SESSION_PENDING_REQUEST_ID__ = 0;
				if (id) queueOpenSession(id, false, requestId);
			};
			let lastNotificationView = null;
			let lastNotificationViewAt = 0;
			const reportNotificationView = () => {
				if (typeof document === "undefined" || typeof window === "undefined" || !window.__DSH_DESKTOP_CHAT_RUNTIME__) return;
				const panel = layoutOf()?.panelInfo?.getSnapshot?.();
				const shell = settingsShell()?.getSnapshot?.();
				const workspace = ctx.get?.("uiWorkspace") || ctx.uiWorkspace;
				const canSee = document.hidden !== true && document.hasFocus?.() === true &&
					panel?.activePanelId === null && shell?.open === false &&
					!document.querySelector?.("#root[inert], [role=dialog][aria-modal=true], #dsh-desktop-config-dim");
				const id = canSee ? workspace?.mainReference?.sessionId || "" : "";
				const now = Date.now();
				if (id === lastNotificationView && (!id || now - lastNotificationViewAt < 4000)) return;
				lastNotificationView = id;
				lastNotificationViewAt = now;
				void callDesktopRPC(ctx.connection, "reportNotificationView", { sessionId:id }).catch(() => {});
			};
			const syncBusy = () => {
				try {
					const snap = typeof ctx.sessions?.list?.getSnapshot === "function"
						? ctx.sessions.list.getSnapshot()
						: null;

					pushBusy(anySessionRunning(snap));
					scheduleSessionsPush();
					checkAndReportActiveSession();
					flushPendingOpenSession();
					flushNotification();
					reportNotificationView();
					scheduleWarm(snap);
				} catch (_) { /* keep last */ }
			};
			if (ctx.remote && typeof ctx.remote.$on === "function") {
				ctx.effect(() => ctx.remote.$on("api-session/error", (sessionId) => {
					if (markStickySessionError(sessionId)) syncBusy();
				}));
			}
			if (ctx.sessions && ctx.sessions.list && typeof ctx.sessions.list.subscribe === "function") {
				ctx.effect(() => {
					syncBusy();
					return ctx.sessions.list.subscribe(syncBusy);
				});
			}
			const workspaces = typeof ctx.get === "function" ? ctx.get("workspaces") : ctx.workspaces;
			if (workspaces?.list && typeof workspaces.list.subscribe === "function") {
				ctx.effect(() => workspaces.list.subscribe(syncBusy));
			}
			const uiWorkspace = typeof ctx.get === "function" ? ctx.get("uiWorkspace") : ctx.uiWorkspace;
			if (uiWorkspace?.selection && typeof uiWorkspace.selection.subscribe === "function") {
				ctx.effect(() => uiWorkspace.selection.subscribe(() => {
					syncBusy();
					checkAndReportActiveSession();
				}));
			}

			const handleClaimedOpenSession = (result) => {
				if (result?.ok && result.value?.notification) {
					receiveNotification(result.value);
					return true;
				}
				const id = result && result.ok && result.value ? result.value.sessionId : "";
				if (!id) return false;
				const requestId = result.value.requestId;
				if (Number.isSafeInteger(requestId) && requestId > 0) {
					queueOpenSession(id, false, requestId);
					return true;
				}
				// The native click dispatches a WebView event and leaves the same id
				// claimable for missed-event recovery. If the event path already opened
				// it, consume the claim without starting a second history/layout update.
				if (lastOpenedSessionId === id && Date.now() - lastOpenedSessionAt < OPEN_SESSION_DEDUPE_MS) {
					return true;
				}
				let current = "";
				try {
					current = ctx.sessions?.list?.getSnapshot?.()?.current || "";
				} catch (_) { /* keep the claim */ }
				if (lastOpenedSessionId === id && current === id) return true;
				queueOpenSession(id);
				return true;
			};
			const claimOpenSession = () => callDesktopRPC(ctx.connection, "claimOpenSession", {})
				.then(handleClaimedOpenSession)
				.catch(() => false);
			const onOpenSession = (event) => {
				const id = event && event.detail;
				consumeQueuedOpenSession(id);
				queueOpenSession(id, true, event?.desktopRequestId || 0);
			};
			if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
				window.addEventListener(OPEN_SESSION_EVENT, onOpenSession);
				window[NOTIFICATION_OPEN_GLOBAL] = receiveNotification;
				window.addEventListener("focus", reportNotificationView);
				window.addEventListener("blur", reportNotificationView);
				if (typeof document !== "undefined") document.addEventListener?.("visibilitychange", reportNotificationView);
				window[OPEN_SESSION_FAST_GLOBAL] = (sessionId, requestId = 0) => {
					consumeQueuedOpenSession(sessionId);
					queueOpenSession(sessionId, true, requestId);
				};
				const onStorage = (event) => {
					if (event && event.key === "dsh.sessions.current") checkAndReportActiveSession();
				};
				window.addEventListener("storage", onStorage);
				let monitorTimer = null;
				if (typeof setInterval === "function") {
					monitorTimer = setInterval(() => {
						checkAndReportActiveSession();
						reportNotificationView();
						flushNotification();
					}, 3000);
				}
				if (typeof ctx.effect === "function") {
					ctx.effect(() => () => {
						window.removeEventListener(OPEN_SESSION_EVENT, onOpenSession);
						window.removeEventListener("storage", onStorage);
						window.removeEventListener("focus", reportNotificationView);
						window.removeEventListener("blur", reportNotificationView);
						if (typeof document !== "undefined") document.removeEventListener?.("visibilitychange", reportNotificationView);
						if (window[NOTIFICATION_OPEN_GLOBAL] === receiveNotification) delete window[NOTIFICATION_OPEN_GLOBAL];
						if (window[OPEN_SESSION_FAST_GLOBAL]) window[OPEN_SESSION_FAST_GLOBAL] = undefined;
						if (monitorTimer !== null) clearInterval(monitorTimer);
						cancelWarm();
					});
				}
				drainQueuedOpenSession();
				checkAndReportActiveSession();
			}
			if (typeof setTimeout === "function") {
				ctx.effect(() => {
					let stopped = false;
					let timer = null;
					let pollDelay = OPEN_SESSION_CLAIM_POLL_INITIAL_MS;
					const poll = () => {
						if (stopped) return;
						// 窗口处于隐藏/最小化后台且已完成启动期退避时，暂停无意义的回环 HTTP 轮询，
						// 避免长时间驻留后台持续产生 NetworkResourceLoader 请求与缓存开销。
						if (
							typeof document !== "undefined" &&
							document.hidden === true &&
							pollDelay >= OPEN_SESSION_CLAIM_POLL_MAX_MS &&
							!pendingOpenSessionId
						) {
							timer = setTimeout(poll, pollDelay);
							return;
						}
						void claimOpenSession().then((claimed) => {
							pollDelay = claimed
								? OPEN_SESSION_CLAIM_POLL_INITIAL_MS
								: Math.min(pollDelay * 2, OPEN_SESSION_CLAIM_POLL_MAX_MS);
						}).finally(() => {
							flushPendingOpenSession();
							if (!stopped) timer = setTimeout(poll, pollDelay);
						});
					};
					const onVisibilityWake = () => {
						if (stopped) return;
						if (typeof document !== "undefined" && document.hidden === true) return;
						if (timer !== null) {
							clearTimeout(timer);
							timer = null;
						}
						pollDelay = OPEN_SESSION_CLAIM_POLL_INITIAL_MS;
						poll();
					};
					if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
						document.addEventListener("visibilitychange", onVisibilityWake);
					}
					poll();
					return () => {
						stopped = true;
						if (timer !== null) clearTimeout(timer);
						if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
							document.removeEventListener("visibilitychange", onVisibilityWake);
						}
					};
				}, "desktop-bridge: poll pending open session");
			} else {
				void claimOpenSession();
			}
		}
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	};
	window.__ModuleLoader__.load({
		id: "@deepseek-ai/deepseek-harness-desktop-bridge",
		factory: (require) => bridgeFactoryFn(require)
	});
})();
