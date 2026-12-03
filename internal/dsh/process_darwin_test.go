//go:build darwin

package dsh

import (
	"os"
	"slices"
	"testing"
)

func TestDarwinProcInfoSyscalls(t *testing.T) {
	self := os.Getpid()
	pids := darwinListAllPIDs()
	if len(pids) == 0 {
		t.Fatal("expected non-empty PID list from darwinListAllPIDs")
	}
	ppid, pgid, ok := darwinProcBSDInfo(self)
	if !ok || ppid <= 0 || pgid <= 0 {
		t.Fatalf("unexpected darwinProcBSDInfo(%d): ppid=%d pgid=%d ok=%v", self, ppid, pgid, ok)
	}
	resCoal, jetCoal, ok := darwinProcCoalition(self)
	if !ok || resCoal == 0 {
		t.Fatalf("unexpected darwinProcCoalition(%d): resource=%d jetsam=%d ok=%v", self, resCoal, jetCoal, ok)
	}
	path := darwinProcPath(self)
	if path == "" {
		t.Fatalf("expected non-empty process path for self pid %d", self)
	}
}

func TestIsProtectedDesktopOrXPCPath(t *testing.T) {
	protected := []string{
		"/Applications/Deepseek Harness.app/Contents/MacOS/Deepseek Harness",
		"/Users/u/dist/Deepseek Harness.app/Contents/MacOS/Deepseek Harness",
		"/System/Library/Frameworks/WebKit.framework/Versions/A/XPCServices/com.apple.WebKit.WebContent.xpc/Contents/MacOS/com.apple.WebKit.WebContent",
		"/Library/Apple/System/Library/PrivateFrameworks/Foo.xpc/Contents/MacOS/Foo",
	}
	for _, p := range protected {
		if !isProtectedDesktopOrXPCPath(p) {
			t.Fatalf("expected path %q to be protected", p)
		}
	}
	unprotected := []string{
		"/opt/homebrew/Cellar/node/26.8.2/bin/node",
		"/usr/bin/ssh",
		"/Users/u/.cache/uv/builds-v0/bin/python",
	}
	for _, p := range unprotected {
		if isProtectedDesktopOrXPCPath(p) {
			t.Fatalf("expected worker path %q not to be protected", p)
		}
	}
}

func TestAppBundlePrefixAndOwnLaunchServicesService(t *testing.T) {
	prefix, ok := appBundlePrefix("/Applications/Deepseek Harness.app/Contents/MacOS/Deepseek Harness")
	if !ok || prefix != "/Applications/Deepseek Harness.app/" {
		t.Fatalf("appBundlePrefix() = (%q, %v), want (%q, true)", prefix, ok, "/Applications/Deepseek Harness.app/")
	}
	if _, ok := appBundlePrefix("/usr/local/bin/deepseek-harness-desktop"); ok {
		t.Fatal("expected bare binary not to match appBundlePrefix")
	}

	if !isOwnLaunchServicesService("application.com.deepseek.harness.desktop.181669100.181669128") {
		t.Fatal("expected LaunchServices job name for own bundle ID to match")
	}
	if !isOwnLaunchServicesService("application.com.deepseek.harness.desktop") {
		t.Fatal("expected exact own bundle service name to match")
	}
	for _, foreign := range []string{
		"",
		"0",
		"application.com.google.antigravity.181542233.181542245",
		"application.com.deepseek.harness.desktop2.1.2",
	} {
		if isOwnLaunchServicesService(foreign) {
			t.Fatalf("expected XPC_SERVICE_NAME=%q not to match own LaunchServices service", foreign)
		}
	}
}

func TestSelectDarwinCoalitionTargetsRefusesForeignHostCoalition(t *testing.T) {
	const (
		hostCoal      uint64 = 9001
		otherCoal     uint64 = 9002
		sharedJetsam  uint64 = 777
		selfAppPrefix        = "/Applications/Deepseek Harness.app/"
		selfExe              = "/Applications/Deepseek Harness.app/Contents/MacOS/Deepseek Harness"
	)

	// 场景 1：从 Antigravity 终端直接拉起 .app/Contents/MacOS/Deepseek Harness，
	// 主进程崩溃后 supervisor(63770) 的 ppid 变为 1，仍继承 Antigravity(63450) 的 Coalition。
	rows := []darwinProcSnapshot{
		{pid: 63450, ppid: 1, pgid: 63450, resourceCoal: hostCoal, jetsamCoal: sharedJetsam, path: "/Applications/Antigravity.app/Contents/MacOS/Antigravity"},
		{pid: 63500, ppid: 63450, pgid: 63450, resourceCoal: hostCoal, jetsamCoal: sharedJetsam, path: "/Applications/Antigravity.app/Contents/Resources/app/extensions/antigravity/bin/language_server_macos_arm"},
		{pid: 63700, ppid: 63500, pgid: 63700, resourceCoal: hostCoal, jetsamCoal: sharedJetsam, path: "/bin/zsh"},
		{pid: 63770, ppid: 1, pgid: 63770, resourceCoal: hostCoal, jetsamCoal: sharedJetsam, path: selfExe},
		{pid: 63780, ppid: 63770, pgid: 63770, resourceCoal: hostCoal, jetsamCoal: sharedJetsam, path: "/opt/homebrew/bin/node"},
	}

	// XPC_SERVICE_NAME=0（终端/IDE 继承）必须直接跳过
	if pids, pgids := selectDarwinCoalitionTargets(rows, hostCoal, selfAppPrefix, "0", 63770, 1, nil); len(pids) != 0 || len(pgids) != 0 {
		t.Fatalf("expected empty targets under XPC_SERVICE_NAME=0, got pids=%v pgids=%v", pids, pgids)
	}
	// 即使 XPC_SERVICE_NAME 被伪造，同 Coalition 内存在其它 .app 主程序（ppid=1）也必须直接放弃
	if pids, pgids := selectDarwinCoalitionTargets(rows, hostCoal, selfAppPrefix, "application.com.deepseek.harness.desktop.1.2", 63770, 1, nil); len(pids) != 0 || len(pgids) != 0 {
		t.Fatalf("expected empty targets when foreign host .app shares coalition, got pids=%v pgids=%v", pids, pgids)
	}

	// 场景 2：从非 .app 祖先（如 sshd/zsh）启动且尚未孤儿化，祖先链校验也必须拒绝
	shellRows := []darwinProcSnapshot{
		{pid: 500, ppid: 1, pgid: 500, resourceCoal: otherCoal, jetsamCoal: sharedJetsam, path: "/bin/zsh"},
		{pid: 600, ppid: 500, pgid: 600, resourceCoal: otherCoal, jetsamCoal: sharedJetsam, path: selfExe},
		{pid: 601, ppid: 500, pgid: 601, resourceCoal: otherCoal, jetsamCoal: sharedJetsam, path: "/usr/bin/vim"},
	}
	if pids, pgids := selectDarwinCoalitionTargets(shellRows, otherCoal, selfAppPrefix, "application.com.deepseek.harness.desktop.1.2", 600, 500, nil); len(pids) != 0 || len(pgids) != 0 {
		t.Fatalf("expected empty targets when non-bundle ancestor exists, got pids=%v pgids=%v", pids, pgids)
	}
}

func TestSelectDarwinCoalitionTargetsOwnAppAndZeroCollateralPGID(t *testing.T) {
	const (
		ownCoal       uint64 = 74769
		foreignCoal   uint64 = 88888
		sharedJetsam  uint64 = 555
		selfAppPrefix        = "/Applications/Deepseek Harness.app/"
		selfExe              = "/Applications/Deepseek Harness.app/Contents/MacOS/Deepseek Harness"
		ownXPCService        = "application.com.deepseek.harness.desktop.181669100.181669128"
	)

	rows := []darwinProcSnapshot{
		// 自身主程序与 WebKit XPC
		{pid: 100, ppid: 1, pgid: 100, resourceCoal: ownCoal, jetsamCoal: sharedJetsam, path: selfExe},
		{pid: 101, ppid: 1, pgid: 101, resourceCoal: ownCoal, jetsamCoal: sharedJetsam, path: "/System/Library/Frameworks/WebKit.framework/Versions/A/XPCServices/com.apple.WebKit.WebContent.xpc/Contents/MacOS/com.apple.WebKit.WebContent"},
		// 独立进程组的孤儿 worker（应杀 PID 与 PGID）
		{pid: 200, ppid: 1, pgid: 200, resourceCoal: ownCoal, jetsamCoal: sharedJetsam, path: "/opt/homebrew/bin/node"},
		// 恰好与桌面主进程共享 PGID=100 的孤儿 worker（只能杀 PID，绝不能杀 PGID=100）
		{pid: 201, ppid: 1, pgid: 100, resourceCoal: ownCoal, jetsamCoal: sharedJetsam, path: "/usr/bin/ssh"},
		// 恰好与 WebKit XPC 共享 PGID=101 的 worker（只能杀 PID，绝不能杀 PGID=101）
		{pid: 202, ppid: 1, pgid: 101, resourceCoal: ownCoal, jetsamCoal: sharedJetsam, path: "/opt/homebrew/bin/node"},
		// dsh 子进程派生的辅助 .app（ppid=200 != 1）：受保护不被杀，但不会阻断本应用 Coalition 内其它 worker 清理
		{pid: 203, ppid: 200, pgid: 203, resourceCoal: ownCoal, jetsamCoal: sharedJetsam, path: "/Users/u/Library/Caches/ms-playwright/Chromium.app/Contents/MacOS/Chromium"},
		// 其它应用 Coalition 但恰好共享 jetsamCoal 的无关进程：绝不能被选中
		{pid: 999, ppid: 1, pgid: 999, resourceCoal: foreignCoal, jetsamCoal: sharedJetsam, path: "/opt/homebrew/bin/node"},
	}

	pids, pgids := selectDarwinCoalitionTargets(rows, ownCoal, selfAppPrefix, ownXPCService, 100, 1, nil)
	for _, wantPID := range []int{200, 201, 202} {
		if !slices.Contains(pids, wantPID) {
			t.Fatalf("expected worker pid %d in %v", wantPID, pids)
		}
	}
	for _, forbiddenPID := range []int{100, 101, 203, 999} {
		if slices.Contains(pids, forbiddenPID) {
			t.Fatalf("unexpected protected/foreign pid %d in %v", forbiddenPID, pids)
		}
	}
	if !slices.Contains(pgids, 200) {
		t.Fatalf("expected dedicated worker pgid 200 in %v", pgids)
	}
	for _, forbiddenPGID := range []int{100, 101, 203, 999} {
		if slices.Contains(pgids, forbiddenPGID) {
			t.Fatalf("unsafe shared/protected pgid %d must not be in %v", forbiddenPGID, pgids)
		}
	}
}

func TestSelectDarwinDetachedChildTargetsZeroCollateralPGID(t *testing.T) {
	rows := []darwinProcSnapshot{
		{pid: 50, ppid: 1, pgid: 50, path: "/Applications/Antigravity.app/Contents/MacOS/Antigravity"},
		{pid: 100, ppid: 50, pgid: 100, path: "/Applications/Deepseek Harness.app/Contents/MacOS/Deepseek Harness"},
		{pid: 200, ppid: 100, pgid: 200, path: "/Applications/Deepseek Harness.app/Contents/MacOS/Deepseek Harness"},
		{pid: 201, ppid: 200, pgid: 200, path: "/opt/homebrew/bin/node"},
		// 脱离原进程组的独立后代
		{pid: 202, ppid: 201, pgid: 202, path: "/usr/bin/ssh"},
		// 恰好落入宿主 PGID=50 的后代（不能把 50 放进 targetPGIDs）
		{pid: 203, ppid: 201, pgid: 50, path: "/opt/homebrew/bin/node"},
	}

	pids, pgids := selectDarwinDetachedChildTargets(rows, 200, 100, 50, nil)
	for _, wantPID := range []int{201, 202, 203} {
		if !slices.Contains(pids, wantPID) {
			t.Fatalf("expected descendant pid %d in %v", wantPID, pids)
		}
	}
	for _, forbiddenPID := range []int{50, 100, 200} {
		if slices.Contains(pids, forbiddenPID) {
			t.Fatalf("unexpected ancestor/root pid %d in %v", forbiddenPID, pids)
		}
	}
	if !slices.Contains(pgids, 202) {
		t.Fatalf("expected isolated detached pgid 202 in %v", pgids)
	}
	for _, forbiddenPGID := range []int{50, 100, 200} {
		if slices.Contains(pgids, forbiddenPGID) {
			t.Fatalf("protected/shared pgid %d must not be in %v", forbiddenPGID, pgids)
		}
	}
}
