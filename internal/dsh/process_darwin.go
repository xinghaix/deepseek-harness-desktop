//go:build darwin

package dsh

import (
	"bytes"
	"os"
	"os/exec"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

const (
	procInfoCallListPIDs = 1
	procInfoCallPIDInfo  = 2

	procAllPIDs = 1

	procPIDTBSDInfo      = 3
	procPIDPathInfo      = 11
	procPIDCoalitionInfo = 20

	procPIDTBSDInfoSize      = 136
	procPIDPathInfoSize      = 4096
	procPIDCoalitionInfoSize = 40
)

type darwinCoalitionInfo struct {
	Resource uint64
	Jetsam   uint64
	Reserved [3]uint64
}

const darwinAppBundleID = "com.deepseek.harness.desktop"

type darwinProcSnapshot struct {
	pid          int
	ppid         int
	pgid         int
	resourceCoal uint64
	jetsamCoal   uint64
	path         string
}

func configureProcess(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
}

func appBundlePrefix(exePath string) (string, bool) {
	const marker = ".app/Contents/MacOS/"
	idx := strings.Index(exePath, marker)
	if idx < 0 {
		return "", false
	}
	return exePath[:idx+len(".app/")], true
}

func isOwnLaunchServicesService(xpcServiceName string) bool {
	name := strings.TrimSpace(xpcServiceName)
	const prefix = "application." + darwinAppBundleID
	return name == prefix || strings.HasPrefix(name, prefix+".")
}

func currentAppBundlePrefix() (string, bool) {
	exe, err := os.Executable()
	if err != nil {
		return "", false
	}
	return appBundlePrefix(exe)
}

func darwinListAllPIDs() []int {
	r1, _, errno := syscall.Syscall6(
		syscall.SYS_PROC_INFO,
		procInfoCallListPIDs,
		procAllPIDs,
		0,
		0,
		0,
		0,
	)
	if errno != 0 || int(r1) <= 0 {
		return nil
	}
	capCount := int(r1)/4 + 64
	buf := make([]int32, capCount)
	r1, _, errno = syscall.Syscall6(
		syscall.SYS_PROC_INFO,
		procInfoCallListPIDs,
		procAllPIDs,
		0,
		0,
		uintptr(unsafe.Pointer(&buf[0])),
		uintptr(len(buf)*4),
	)
	if errno != 0 || int(r1) <= 0 {
		return nil
	}
	n := int(r1) / 4
	if n > len(buf) {
		n = len(buf)
	}
	out := make([]int, 0, n)
	for i := 0; i < n; i++ {
		if buf[i] > 0 {
			out = append(out, int(buf[i]))
		}
	}
	return out
}

func darwinProcBSDInfo(pid int) (ppid, pgid int, ok bool) {
	if pid <= 0 {
		return 0, 0, false
	}
	var buf [34]uint32
	r1, _, errno := syscall.Syscall6(
		syscall.SYS_PROC_INFO,
		procInfoCallPIDInfo,
		uintptr(pid),
		procPIDTBSDInfo,
		0,
		uintptr(unsafe.Pointer(&buf[0])),
		procPIDTBSDInfoSize,
	)
	if errno != 0 || int(r1) < procPIDTBSDInfoSize {
		return 0, 0, false
	}
	return int(buf[4]), int(buf[25]), true
}

func darwinProcCoalition(pid int) (resource, jetsam uint64, ok bool) {
	if pid <= 0 {
		return 0, 0, false
	}
	var info darwinCoalitionInfo
	r1, _, errno := syscall.Syscall6(
		syscall.SYS_PROC_INFO,
		procInfoCallPIDInfo,
		uintptr(pid),
		procPIDCoalitionInfo,
		0,
		uintptr(unsafe.Pointer(&info)),
		procPIDCoalitionInfoSize,
	)
	if errno != 0 || int(r1) < procPIDCoalitionInfoSize || info.Resource == 0 {
		return 0, 0, false
	}
	return info.Resource, info.Jetsam, true
}

func darwinProcPath(pid int) string {
	if pid <= 0 {
		return ""
	}
	var buf [procPIDPathInfoSize]byte
	_, _, errno := syscall.Syscall6(
		syscall.SYS_PROC_INFO,
		procInfoCallPIDInfo,
		uintptr(pid),
		procPIDPathInfo,
		0,
		uintptr(unsafe.Pointer(&buf[0])),
		procPIDPathInfoSize,
	)
	if errno != 0 {
		return ""
	}
	if idx := bytes.IndexByte(buf[:], 0); idx >= 0 {
		return string(buf[:idx])
	}
	return string(buf[:])
}

// isProtectedDesktopOrXPCPath 保护系统 XPC 服务与桌面主包可执行文件本身（.app/Contents/MacOS/），
// 确保重启 DSH（重新打开）或子进程清理时绝不误杀桌面宿主 GUI 进程或 WebKit XPC 进程。
func isProtectedDesktopOrXPCPath(path string) bool {
	if path == "" {
		return false
	}
	return strings.HasPrefix(path, "/System/Library/") ||
		strings.HasPrefix(path, "/Library/Apple/") ||
		strings.Contains(path, ".xpc/Contents/MacOS/") ||
		strings.Contains(path, ".app/Contents/MacOS/")
}

func collectDarwinProcSnapshots(includeCoalition bool) []darwinProcSnapshot {
	allPIDs := darwinListAllPIDs()
	if len(allPIDs) == 0 {
		return nil
	}
	rows := make([]darwinProcSnapshot, 0, len(allPIDs))
	for _, pid := range allPIDs {
		ppid, cpgid, ok := darwinProcBSDInfo(pid)
		if !ok {
			continue
		}
		snap := darwinProcSnapshot{
			pid:  pid,
			ppid: ppid,
			pgid: cpgid,
		}
		if includeCoalition {
			resCoal, jetCoal, coalOK := darwinProcCoalition(pid)
			if coalOK {
				snap.resourceCoal = resCoal
				snap.jetsamCoal = jetCoal
			}
		}
		rows = append(rows, snap)
	}
	return rows
}

func ancestorPIDSet(rows []darwinProcSnapshot, seeds ...int) map[int]bool {
	ppidByPID := make(map[int]int, len(rows))
	for _, r := range rows {
		ppidByPID[r.pid] = r.ppid
	}
	ancestors := make(map[int]bool)
	for _, seed := range seeds {
		curr := seed
		for curr > 1 && !ancestors[curr] {
			ancestors[curr] = true
			curr = ppidByPID[curr]
		}
	}
	return ancestors
}

// safeTargetPGIDs 仅返回“进程组内所有存活成员均在 targetPIDs 且未触碰任何受保护 PGID”的安全 PGID 列表。
// 这样即使某个未受保护的子进程与宿主 IDE/桌面主进程共享 PGID，也绝不会通过 kill(-pgid, SIGKILL) 误杀无关进程。
func safeTargetPGIDs(rows []darwinProcSnapshot, targetPIDs map[int]struct{}, extraProtectedPGIDs map[int]bool) []int {
	if len(targetPIDs) == 0 {
		return nil
	}
	unsafePGIDs := make(map[int]bool, len(extraProtectedPGIDs)+len(rows))
	for g := range extraProtectedPGIDs {
		if g > 1 {
			unsafePGIDs[g] = true
		}
	}
	for _, r := range rows {
		if r.pgid <= 1 {
			continue
		}
		if _, targeted := targetPIDs[r.pid]; !targeted {
			unsafePGIDs[r.pgid] = true
		}
	}
	seen := make(map[int]bool)
	var out []int
	for _, r := range rows {
		if r.pgid <= 1 || unsafePGIDs[r.pgid] || seen[r.pgid] {
			continue
		}
		if _, targeted := targetPIDs[r.pid]; !targeted {
			continue
		}
		seen[r.pgid] = true
		out = append(out, r.pgid)
	}
	return out
}

func selectDarwinDetachedChildTargets(rows []darwinProcSnapshot, rootPGID, selfPID, parentPID int, pathLookup func(int) string) (targetPIDs []int, targetPGIDs []int) {
	if rootPGID <= 1 || len(rows) == 0 {
		return nil, nil
	}
	ancestors := ancestorPIDSet(rows, selfPID, parentPID)
	childrenByPPID := make(map[int][]darwinProcSnapshot, 64)
	extraProtectedPGIDs := map[int]bool{
		selfPID:   true,
		parentPID: true,
		rootPGID:  true,
	}
	for _, r := range rows {
		childrenByPPID[r.ppid] = append(childrenByPPID[r.ppid], r)
		if ancestors[r.pid] && r.pgid > 1 {
			extraProtectedPGIDs[r.pgid] = true
		}
	}

	resolvePath := func(r darwinProcSnapshot) string {
		if r.path != "" || pathLookup == nil {
			return r.path
		}
		return pathLookup(r.pid)
	}

	visited := make(map[int]bool)
	var queue []int
	for _, r := range rows {
		if r.pid == rootPGID || r.pgid == rootPGID {
			if r.pid != rootPGID && (ancestors[r.pid] || isProtectedDesktopOrXPCPath(resolvePath(r))) {
				continue
			}
			if !visited[r.pid] {
				visited[r.pid] = true
				queue = append(queue, r.pid)
			}
		}
	}

	targetSet := make(map[int]struct{})
	for len(queue) > 0 {
		curr := queue[0]
		queue = queue[1:]
		for _, child := range childrenByPPID[curr] {
			if !visited[child.pid] {
				visited[child.pid] = true
				queue = append(queue, child.pid)
			}
			if child.pid <= 1 || child.pid == selfPID || child.pid == parentPID || child.pid == rootPGID || ancestors[child.pid] {
				continue
			}
			if isProtectedDesktopOrXPCPath(resolvePath(child)) {
				continue
			}
			targetSet[child.pid] = struct{}{}
		}
	}
	if len(targetSet) == 0 {
		return nil, nil
	}
	targetPIDs = make([]int, 0, len(targetSet))
	for pid := range targetSet {
		targetPIDs = append(targetPIDs, pid)
	}
	targetPGIDs = safeTargetPGIDs(rows, targetSet, extraProtectedPGIDs)
	return targetPIDs, targetPGIDs
}

func selectDarwinCoalitionTargets(rows []darwinProcSnapshot, targetResourceCoal uint64, selfAppBundlePrefix, xpcServiceName string, selfPID, parentPID int, pathLookup func(int) string) (targetPIDs []int, targetPGIDs []int) {
	// 仅在由 LaunchServices 为本应用包创建独立 XNU Coalition 时执行清扫；
	// 从终端 / IDE（如 Antigravity、VS Code、iTerm2）直接执行 .app/Contents/MacOS/ 二进制时，
	// 进程会继承宿主应用的 Coalition，必须立即跳过，绝不扫描外部宿主 Coalition。
	if targetResourceCoal == 0 || selfAppBundlePrefix == "" || !isOwnLaunchServicesService(xpcServiceName) || len(rows) == 0 {
		return nil, nil
	}

	ancestors := ancestorPIDSet(rows, selfPID, parentPID)
	resolvePath := func(r darwinProcSnapshot) string {
		if r.path != "" || pathLookup == nil {
			return r.path
		}
		return pathLookup(r.pid)
	}

	extraProtectedPGIDs := map[int]bool{
		selfPID:   true,
		parentPID: true,
	}
	pathCache := make(map[int]string)
	getPath := func(r darwinProcSnapshot) string {
		if p, ok := pathCache[r.pid]; ok {
			return p
		}
		p := resolvePath(r)
		pathCache[r.pid] = p
		return p
	}

	// 二次校验 Coalition 纯净度与祖先链：
	// 1) 若祖先链中存在非本 .app 的进程（例如 shell、IDE、sshd），说明并非独立 LaunchServices 启动，立即放弃；
	// 2) 若同一 Resource Coalition 内存在由 launchd 启动（ppid<=1）或位于祖先链中的其它 .app 主程序
	//   （例如 Antigravity.app、Terminal.app、iTerm.app），说明继承了外部宿主 Coalition，立即放弃。
	for _, r := range rows {
		if ancestors[r.pid] {
			if r.pgid > 1 {
				extraProtectedPGIDs[r.pgid] = true
			}
			if r.pid > 1 {
				p := getPath(r)
				if p == "" || !strings.HasPrefix(p, selfAppBundlePrefix) {
					return nil, nil
				}
			}
		}
		if r.resourceCoal == targetResourceCoal && (r.ppid <= 1 || ancestors[r.pid]) {
			p := getPath(r)
			if strings.Contains(p, ".app/Contents/MacOS/") && !strings.HasPrefix(p, selfAppBundlePrefix) {
				return nil, nil
			}
		}
	}

	targetSet := make(map[int]struct{})
	for _, r := range rows {
		if r.resourceCoal != targetResourceCoal {
			continue
		}
		if r.pid <= 1 || r.pid == selfPID || r.pid == parentPID || ancestors[r.pid] {
			continue
		}
		p := getPath(r)
		if isProtectedDesktopOrXPCPath(p) || strings.HasPrefix(p, selfAppBundlePrefix) {
			continue
		}
		targetSet[r.pid] = struct{}{}
	}
	if len(targetSet) == 0 {
		return nil, nil
	}
	targetPIDs = make([]int, 0, len(targetSet))
	for pid := range targetSet {
		targetPIDs = append(targetPIDs, pid)
	}
	targetPGIDs = safeTargetPGIDs(rows, targetSet, extraProtectedPGIDs)
	return targetPIDs, targetPGIDs
}

// killSupervisedDetachedChildren 清理指定 DSH 进程组（pgid）派生出的后代进程（含通过 setsid/setpgid
// 脱离原进程组的子进程）。此函数在 Stop / Restart（“重新打开”）时也会调用，因此只扫描 pgid 的后代树，
// 绝不扫描整个应用 Coalition，且无条件跳过自身、父进程、祖先链及桌面主程序。
func killSupervisedDetachedChildren(pgid int) {
	if pgid <= 1 {
		return
	}
	rows := collectDarwinProcSnapshots(false)
	if len(rows) == 0 {
		return
	}
	targetPIDs, targetPGIDs := selectDarwinDetachedChildTargets(rows, pgid, os.Getpid(), os.Getppid(), darwinProcPath)
	for _, g := range targetPGIDs {
		_ = syscall.Kill(-g, syscall.SIGKILL)
	}
	for _, pid := range targetPIDs {
		_ = syscall.Kill(pid, syscall.SIGKILL)
	}
}

// killApplicationCoalitionChildren 仅在桌面端整体退出（Manager.Close）或宿主崩溃（watchParent）时调用，
// 在确认当前处于本应用包独立 LaunchServices XNU Coalition 后，清理已脱离父进程（PPID=1）且清空了环境变量的
// 后台守护进程（如 ssh -fN、ego-cast-worker.mjs 等），并等待它们从内核进程表彻底消失后再退出主进程。
func killApplicationCoalitionChildren(pgid int) {
	bundlePrefix, ok := currentAppBundlePrefix()
	if !ok {
		return
	}
	xpcServiceName := os.Getenv("XPC_SERVICE_NAME")
	if !isOwnLaunchServicesService(xpcServiceName) {
		return
	}
	selfPID := os.Getpid()
	parentPID := os.Getppid()
	inSupervisor := os.Getenv("DSHD_SUPERVISE") == "1"

	var targetResourceCoal uint64
	if pgid > 0 {
		targetResourceCoal, _, _ = darwinProcCoalition(pgid)
	}
	if targetResourceCoal == 0 {
		targetResourceCoal, _, _ = darwinProcCoalition(selfPID)
	}
	if targetResourceCoal == 0 {
		return
	}

	sweepOnce := func() int {
		rows := collectDarwinProcSnapshots(true)
		if len(rows) == 0 {
			return 0
		}
		targetPIDs, targetPGIDs := selectDarwinCoalitionTargets(
			rows,
			targetResourceCoal,
			bundlePrefix,
			xpcServiceName,
			selfPID,
			parentPID,
			darwinProcPath,
		)
		for _, g := range targetPGIDs {
			_ = syscall.Kill(-g, syscall.SIGKILL)
		}
		for _, pid := range targetPIDs {
			_ = syscall.Kill(pid, syscall.SIGKILL)
		}
		return len(targetPIDs)
	}

	remaining := sweepOnce()
	if remaining == 0 || inSupervisor {
		return
	}
	deadline := time.Now().Add(1500 * time.Millisecond)
	for time.Now().Before(deadline) {
		time.Sleep(15 * time.Millisecond)
		if sweepOnce() == 0 {
			return
		}
	}
}
