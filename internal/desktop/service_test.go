//go:build wails && (linux || darwin)

package desktop

import (
	"os"
	"runtime"
	"strings"
	"testing"

	"deepseek-harness-desktop/internal/desktopstate"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func TestApplicationMenuProvidesSystemEditShortcuts(t *testing.T) {
	raw, err := os.ReadFile(repoFile(t, "internal", "desktop", "menu.go"))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(raw), "menu.AddRole(application.EditMenu)") {
		t.Fatal("application menu must expose the system Edit role")
	}
}

func TestConfigModalStaysAboveChatWindow(t *testing.T) {
	chat := ChatWindowOptions("http://127.0.0.1:12345/?token=test")
	modal := ConfigModalWindowOptions("/?manage=1&modal=1", "zh-CN")
	if chat.Name != chatWindowName || modal.Name != configWindowName {
		t.Fatal("Chat must be a separate WebView from the config modal")
	}
	if !modal.AlwaysOnTop || modal.Width >= chat.Width {
		t.Fatal("config over Chat must be a smaller always-on-top modal")
	}
	if !modal.Frameless || modal.CloseButtonState != application.ButtonHidden {
		t.Fatal("config modal over Chat must not show traffic lights or window chrome")
	}
	if runtime.GOOS == "darwin" && modal.Mac.CornerRadius == 0 {
		t.Fatal("macOS config modal must use a custom corner radius so Wails does not keep AppKit traffic lights")
	}
	if runtime.GOOS == "darwin" && ManagementWindowOptions("/").Frameless {
		t.Fatal("first-run setup window should keep native traffic lights")
	}
}

func TestMacChatWindowUsesCompactTitlebarInset(t *testing.T) {
	if runtime.GOOS != "darwin" {
		t.Skip("macOS 标题栏配置仅适用于 darwin")
	}
	chat := ChatWindowOptions("http://127.0.0.1:12345/?token=test")
	config := ManagementWindowOptions("/")
	modal := ConfigModalWindowOptions("/?manage=1", "zh-CN")
	if chat.Name != chatWindowName || config.Name != setupWindowName || modal.Name != configWindowName {
		t.Fatal("Chat, first-run setup, and config modal must be separate windows")
	}
	if !modal.AlwaysOnTop || modal.Width >= chat.Width {
		t.Fatal("config over Chat must be a smaller always-on-top modal")
	}
	options := chat
	if options.Mac.TitleBar.ToolbarStyle != application.MacToolbarStyleUnifiedCompact {
		t.Fatalf("macOS Chat 应使用紧凑 unified 标题栏，得到 %v", options.Mac.TitleBar.ToolbarStyle)
	}
	if options.Mac.InvisibleTitleBarHeight != desktopNativeTopInset {
		t.Fatalf("macOS Chat 必须保留 InvisibleTitleBarHeight=%d（原生拖拽条，见 Wails frameless 文档），得到 %d", desktopNativeTopInset, options.Mac.InvisibleTitleBarHeight)
	}
	if config.Mac.InvisibleTitleBarHeight != desktopNativeTopInset {
		t.Fatalf("macOS 配置窗仍应保留 InvisibleTitleBarHeight=%d，得到 %d", desktopNativeTopInset, config.Mac.InvisibleTitleBarHeight)
	}
	rawService, err := os.ReadFile(repoFile(t, "internal", "desktop", "service.go"))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(rawService), "func (d *Service) ToggleChatZoom()") {
		t.Fatal("must expose ToggleChatZoom for chrome maximize button")
	}
}

func TestCloseToTrayHookHidesInsteadOfQuit(t *testing.T) {
	raw, err := os.ReadFile(repoFile(t, "internal", "desktop", "service.go"))
	if err != nil {
		t.Fatal(err)
	}
	src := string(raw)
	if !strings.Contains(src, "closeToTray") || !strings.Contains(src, "hideToTray") {
		t.Fatal("Chat WindowClosing must hide to tray when closeToTray is enabled")
	}
	if !strings.Contains(src, "Mac.WindowShouldClose") || !strings.Contains(src, "Windows.WindowClosing") || !strings.Contains(src, "Linux.WindowDeleteEvent") {
		t.Fatal("close-to-tray must bind platform-native close events on darwin/windows/linux")
	}
	tray, err := os.ReadFile(repoFile(t, "internal", "desktop", "tray.go"))
	if err != nil {
		t.Fatal(err)
	}
	traySrc := string(tray)
	if !strings.Contains(traySrc, "app.SystemTray.New()") {
		t.Fatal("must create the tray with Wails SystemTray.New")
	}
	if !strings.Contains(traySrc, "SetIcon") {
		t.Fatal("tray must use SetIcon for the colorful app icon")
	}
}

func TestCloseChatToTrayHidesWithoutQuit(t *testing.T) {
	tray, err := os.ReadFile(repoFile(t, "internal", "desktop", "tray.go"))
	if err != nil {
		t.Fatal(err)
	}
	traySrc := string(tray)
	if !strings.Contains(traySrc, "func (d *Service) CloseChatToTray()") {
		t.Fatal("must expose CloseChatToTray for Cmd/Ctrl+W")
	}
	if !strings.Contains(traySrc, "ensureTrayForHide") {
		t.Fatal("CloseChatToTray must ensure tray only when trayEnabled is on")
	}
	if !strings.Contains(traySrc, "trayEnabled.Load()") {
		t.Fatal("tray creation must gate on trayEnabled")
	}
	// CloseChatToTray body must not call RequestQuit.
	idx := strings.Index(traySrc, "func (d *Service) CloseChatToTray()")
	if idx < 0 {
		t.Fatal("CloseChatToTray missing")
	}
	rest := traySrc[idx:]
	end := strings.Index(rest, "\nfunc ")
	if end > 0 {
		rest = rest[:end]
	}
	if strings.Contains(rest, "RequestQuit") {
		t.Fatal("CloseChatToTray must not RequestQuit (W hides; Q quits)")
	}
	if !strings.Contains(rest, "hideToTray") {
		t.Fatal("CloseChatToTray must call hideToTray")
	}

	menu, err := os.ReadFile(repoFile(t, "internal", "desktop", "menu.go"))
	if err != nil {
		t.Fatal(err)
	}
	menuSrc := string(menu)
	if !strings.Contains(menuSrc, "shortcuts[ShortcutCloseChat]") {
		t.Fatal("menu must bind Close Window to ShortcutCloseChat (default CmdOrCtrl+w)")
	}
	if !strings.Contains(menuSrc, "CloseChatToTray") {
		t.Fatal("Close Window menu path must call CloseChatToTray, not RequestQuit")
	}
	if !strings.Contains(menuSrc, "shortcuts[ShortcutQuit]") {
		t.Fatal("quit must keep ShortcutQuit (default CmdOrCtrl+q)")
	}
}

func TestRestoreLastSessionPersistenceAndLifecycle(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("DSH_DESKTOP_STATE_DIR", dir)
	desktopstate.ResetCacheForTest()

	s := New(nil)
	defer func() { _ = s.Close() }()

	// Report active session
	s.ReportCurrentSession("session-test-active")
	s.flushPendingLastSession()

	// Verify it was saved to desktop-state.json
	savedID, err := desktopstate.LoadLastSessionID()
	if err != nil {
		t.Fatal(err)
	}
	if savedID != "session-test-active" {
		t.Fatalf("expected session-test-active, got %q", savedID)
	}

	// Verify that cold start / OpenDSH primes pendingOpen with the saved session
	desktopstate.ResetCacheForTest()
	s2 := New(nil)
	defer func() { _ = s2.Close() }()

	// Check that New loaded cachedLastSessionID
	if s2.cachedLastSessionID != "session-test-active" {
		t.Fatalf("expected s2 to load cachedLastSessionID, got %q", s2.cachedLastSessionID)
	}

	// Simulate clear-last-session via ReportCurrentSession("")
	s2.ReportCurrentSession("")
	s2.flushPendingLastSession()

	clearedID, err := desktopstate.LoadLastSessionID()
	if err != nil {
		t.Fatal(err)
	}
	if clearedID != "" {
		t.Fatalf("expected cleared ID, got %q", clearedID)
	}
}

func TestResolveChatBackgroundRGBAMatchesTheme(t *testing.T) {
	if got := resolveChatBackgroundRGBA("idea-dark", true, false); got != chatIdeaDarkBackgroundRGBA {
		t.Fatalf("idea-dark with eyeCare enabled: got %+v, want %+v", got, chatIdeaDarkBackgroundRGBA)
	}
	if got := resolveChatBackgroundRGBA("idea-dark", false, false); got != chatDarkBackgroundRGBA {
		t.Fatalf("idea-dark with eyeCare disabled must fall back to dark: got %+v, want %+v", got, chatDarkBackgroundRGBA)
	}
	if got := resolveChatBackgroundRGBA("dark", true, false); got != chatDarkBackgroundRGBA {
		t.Fatalf("dark theme: got %+v, want %+v", got, chatDarkBackgroundRGBA)
	}
	if got := resolveChatBackgroundRGBA("light", true, true); got != chatLightBackgroundRGBA {
		t.Fatalf("light theme: got %+v, want %+v", got, chatLightBackgroundRGBA)
	}
	if got := resolveChatBackgroundRGBA("system", true, true); got != chatDarkBackgroundRGBA {
		t.Fatalf("system theme in dark mode: got %+v, want %+v", got, chatDarkBackgroundRGBA)
	}
	if got := resolveChatBackgroundRGBA("system", true, false); got != chatLightBackgroundRGBA {
		t.Fatalf("system theme in light mode: got %+v, want %+v", got, chatLightBackgroundRGBA)
	}
	if got := resolveChatBackgroundRGBA("", true, false); got != chatIdeaDarkBackgroundRGBA {
		t.Fatalf("unset theme with eyeCare default: got %+v, want %+v", got, chatIdeaDarkBackgroundRGBA)
	}

	opts := ChatWindowOptions("http://127.0.0.1:12345/?token=test")
	if opts.BackgroundColour.Alpha != 255 {
		t.Fatalf("ChatWindowOptions must set an opaque initial BackgroundColour, got %+v", opts.BackgroundColour)
	}
}

func TestInMemorySessionRecoveryAndWebContentTerminationHook(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("DSH_DESKTOP_STATE_DIR", dir)
	desktopstate.ResetCacheForTest()

	s := New(nil)
	defer func() { _ = s.Close() }()

	// 即使关闭冷启动恢复上次会话，运行期内存仍应记录当前会话以供 WebContent 崩溃重建后无感恢复
	s.prefs.restoreLastSession.Store(false)
	s.ReportCurrentSession("session-live-crash-recover")
	if got := s.currentSessionIDForRecovery(); got != "session-live-crash-recover" {
		t.Fatalf("currentSessionIDForRecovery() = %q, want %q", got, "session-live-crash-recover")
	}
	if persisted, err := desktopstate.LoadLastSessionID(); err != nil || persisted != "" {
		t.Fatalf("disabled restoreLastSession must not persist to disk, got %q (err=%v)", persisted, err)
	}

	// 验证 macOS 钩子绑定了 WebViewWebContentProcessDidTerminate 与高内存主动回收
	serviceSrc, err := os.ReadFile("service.go")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(serviceSrc), "WebViewWebContentProcessDidTerminate") {
		t.Fatal("hookChatWindow must handle events.Mac.WebViewWebContentProcessDidTerminate")
	}
	if !strings.Contains(string(serviceSrc), "maybeRelieveChatWebViewMemory") {
		t.Fatal("monitorChatWindowGeometry must periodically run maybeRelieveChatWebViewMemory")
	}
	if !strings.Contains(string(serviceSrc), "closeConfigOrSetupWindow") || !strings.Contains(string(serviceSrc), "teardownClosedWindowWebView") {
		t.Fatal("closing config or setup window must tear down its WKWebView to release the WebContent process")
	}
	if !strings.Contains(string(serviceSrc), "maxWebContentPhysFootprint(window)") || !strings.Contains(string(serviceSrc), "purgeWebViewMemoryCache(window)") {
		t.Fatal("maybeRelieveChatWebViewMemory must pass target window to footprint and cache purge helpers")
	}
	_ = maxWebContentPhysFootprint()
}

func TestDeferredStartupWindowLifecycle(t *testing.T) {
	t.Setenv("DSH_DESKTOP_STATE_DIR", t.TempDir())
	s := New(nil)
	defer func() { _ = s.Close() }()

	// 无历史成功配置时，PrestartPersistedLaunch 必须返回 false，走立即创建启动窗分支
	if s.PrestartPersistedLaunch() {
		t.Fatal("PrestartPersistedLaunch() = true without persisted launch, want false")
	}

	// 热启动兜底计时器可被正常设定与取消且不会 panic
	s.prestartAutoOpen.Store(true)
	s.ScheduleStartupWindowFallback()
	s.startupWindowMu.Lock()
	armed := s.startupFallbackTimer != nil
	s.startupWindowMu.Unlock()
	if !armed {
		t.Fatal("ScheduleStartupWindowFallback must arm fallback timer when prestartAutoOpen is true")
	}
	s.cancelStartupWindowFallback()
	s.startupWindowMu.Lock()
	cleared := s.startupFallbackTimer == nil
	s.startupWindowMu.Unlock()
	if !cleared {
		t.Fatal("cancelStartupWindowFallback must stop and clear fallback timer")
	}
}



