package desktop

import (
	"errors"
	"io"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"deepseek-harness-desktop/internal/desktopstate"
)

func createFakeAppBundle(t *testing.T, bundlePath, marker string) string {
	t.Helper()
	macOSDir := filepath.Join(bundlePath, "Contents", "MacOS")
	if err := os.MkdirAll(macOSDir, 0o755); err != nil {
		t.Fatal(err)
	}
	plist := filepath.Join(bundlePath, "Contents", "Info.plist")
	if err := os.WriteFile(plist, []byte("<plist>"+marker+"</plist>"), 0o644); err != nil {
		t.Fatal(err)
	}
	exe := filepath.Join(macOSDir, "Deepseek Harness")
	if err := os.WriteFile(exe, []byte("#!/bin/sh\n# "+marker+"\n"), 0o755); err != nil {
		t.Fatal(err)
	}
	return exe
}

func testCopyBundle(src, dst string) error {
	return filepath.Walk(src, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if info.IsDir() {
			return os.MkdirAll(target, info.Mode().Perm())
		}
		in, err := os.Open(path)
		if err != nil {
			return err
		}
		defer in.Close()
		out, err := os.OpenFile(target, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, info.Mode().Perm())
		if err != nil {
			return err
		}
		if _, err := io.Copy(out, in); err != nil {
			_ = out.Close()
			return err
		}
		return out.Close()
	})
}

func TestExtractAppBundlePath(t *testing.T) {
	cases := []struct {
		exe    string
		want   string
		wantOK bool
	}{
		{"/Applications/Deepseek Harness.app/Contents/MacOS/Deepseek Harness", "/Applications/Deepseek Harness.app", true},
		{"/Users/alice/Applications/Deepseek Harness.app/Contents/MacOS/Deepseek Harness", "/Users/alice/Applications/Deepseek Harness.app", true},
		{"/private/var/folders/xx/T/AppTranslocation/ABC/d/Deepseek Harness.app/Contents/MacOS/Deepseek Harness", "/private/var/folders/xx/T/AppTranslocation/ABC/d/Deepseek Harness.app", true},
		{"/Users/alice/dist/deepseek-harness-desktop", "", false},
		{"", "", false},
	}
	for _, tc := range cases {
		got, ok := extractAppBundlePath(tc.exe)
		if ok != tc.wantOK || got != tc.want {
			t.Fatalf("extractAppBundlePath(%q) = (%q, %v), want (%q, %v)", tc.exe, got, ok, tc.want, tc.wantOK)
		}
	}
}

func TestDetectDarwinBundleInfoClassifiesLocationsAndDuplicates(t *testing.T) {
	root := t.TempDir()
	sysApps := filepath.Join(root, "Applications")
	home := filepath.Join(root, "home")
	userApps := filepath.Join(home, "Applications")
	downloads := filepath.Join(home, "Downloads")
	if err := os.MkdirAll(sysApps, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(userApps, 0o755); err != nil {
		t.Fatal(err)
	}

	dlExe := createFakeAppBundle(t, filepath.Join(downloads, darwinAppBundleName), "dl")
	info := detectDarwinBundleInfo(dlExe, home, sysApps)
	if info.Location != installLocationOutside {
		t.Fatalf("downloads location = %q, want %q", info.Location, installLocationOutside)
	}
	if info.SystemExists || info.UserExists {
		t.Fatalf("expected no duplicates yet, got system=%v user=%v", info.SystemExists, info.UserExists)
	}
	if info.ReadOnlySource {
		t.Fatal("writable Downloads source should not be marked read-only")
	}

	sysExe := createFakeAppBundle(t, filepath.Join(sysApps, darwinAppBundleName), "sys")
	info = detectDarwinBundleInfo(dlExe, home, sysApps)
	if !info.SystemExists || info.UserExists {
		t.Fatalf("expected system duplicate only, got system=%v user=%v", info.SystemExists, info.UserExists)
	}

	sysInfo := detectDarwinBundleInfo(sysExe, home, sysApps)
	if sysInfo.Location != installLocationSystem {
		t.Fatalf("system location = %q, want %q", sysInfo.Location, installLocationSystem)
	}
	if sysInfo.SystemExists {
		t.Fatal("running system bundle must not count itself as an existing duplicate")
	}

	userExe := createFakeAppBundle(t, filepath.Join(userApps, darwinAppBundleName), "user")
	userInfo := detectDarwinBundleInfo(userExe, home, sysApps)
	if userInfo.Location != installLocationUser {
		t.Fatalf("user location = %q, want %q", userInfo.Location, installLocationUser)
	}
	if !userInfo.SystemExists || userInfo.UserExists {
		t.Fatalf("user bundle should see system copy only, got system=%v user=%v", userInfo.SystemExists, userInfo.UserExists)
	}

	// Nested subfolder under /Applications counts as installed in system Applications.
	nestedExe := createFakeAppBundle(t, filepath.Join(sysApps, "AI", darwinAppBundleName), "nested")
	nestedInfo := detectDarwinBundleInfo(nestedExe, home, sysApps)
	if nestedInfo.Location != installLocationSystem {
		t.Fatalf("nested /Applications location = %q, want %q", nestedInfo.Location, installLocationSystem)
	}

	// Non-bundle binary is classified as not-bundle.
	bareInfo := detectDarwinBundleInfo(filepath.Join(root, "deepseek-harness-desktop"), home, sysApps)
	if bareInfo.Location != installLocationNotBundle {
		t.Fatalf("bare binary location = %q, want %q", bareInfo.Location, installLocationNotBundle)
	}
}

func TestDetectDarwinBundleInfoMarksTranslocatedAndVolumesReadOnly(t *testing.T) {
	translocated := "/private/var/folders/ab/cd/T/AppTranslocation/1234/d/Deepseek Harness.app/Contents/MacOS/Deepseek Harness"
	info := detectDarwinBundleInfo(translocated, "/Users/tester", "/Applications")
	if info.Location != installLocationOutside || !info.ReadOnlySource {
		t.Fatalf("translocated info = %+v, want outside + read-only", info)
	}
	if shouldRemoveSourceAfterInstall(info, "/Users/tester/Applications/Deepseek Harness.app") {
		t.Fatal("must never remove a translocated source bundle")
	}

	volumeExe := "/Volumes/Deepseek Harness/Deepseek Harness.app/Contents/MacOS/Deepseek Harness"
	volInfo := detectDarwinBundleInfo(volumeExe, "/Users/tester", "/Applications")
	if volInfo.Location != installLocationOutside || !volInfo.ReadOnlySource {
		t.Fatalf("volume info = %+v, want outside + read-only", volInfo)
	}
}

func TestInstallBundleToDirCreatesUserApplicationsAndReplacesExisting(t *testing.T) {
	root := t.TempDir()
	srcBundle := filepath.Join(root, "Downloads", darwinAppBundleName)
	createFakeAppBundle(t, srcBundle, "v2")

	// ~/Applications does not exist yet: installBundleToDir must create it.
	userApps := filepath.Join(root, "home", "Applications")
	dest, sameInode, err := installBundleToDir(srcBundle, userApps, testCopyBundle)
	if err != nil {
		t.Fatalf("installBundleToDir create ~/Applications: %v", err)
	}
	if sameInode {
		t.Fatal("fresh install must not report sameInode")
	}
	wantDest := filepath.Join(userApps, darwinAppBundleName)
	if dest != wantDest {
		t.Fatalf("dest = %q, want %q", dest, wantDest)
	}
	gotPlist, err := os.ReadFile(filepath.Join(dest, "Contents", "Info.plist"))
	if err != nil || !strings.Contains(string(gotPlist), "v2") {
		t.Fatalf("installed plist = %q, err=%v", gotPlist, err)
	}

	// Replacing an existing bundle overwrites cleanly and leaves no staging dir.
	srcV3 := filepath.Join(root, "DownloadsV3", darwinAppBundleName)
	createFakeAppBundle(t, srcV3, "v3")
	dest, _, err = installBundleToDir(srcV3, userApps, testCopyBundle)
	if err != nil {
		t.Fatalf("installBundleToDir replace: %v", err)
	}
	gotPlist, err = os.ReadFile(filepath.Join(dest, "Contents", "Info.plist"))
	if err != nil || !strings.Contains(string(gotPlist), "v3") {
		t.Fatalf("replaced plist = %q, err=%v", gotPlist, err)
	}
	entries, err := os.ReadDir(userApps)
	if err != nil {
		t.Fatal(err)
	}
	if len(entries) != 1 || entries[0].Name() != darwinAppBundleName {
		t.Fatalf("unexpected leftover entries in target dir: %v", entries)
	}
}

func TestInstallBundleToDirPreservesExistingOnCopyFailure(t *testing.T) {
	root := t.TempDir()
	targetDir := filepath.Join(root, "Applications")
	existing := filepath.Join(targetDir, darwinAppBundleName)
	createFakeAppBundle(t, existing, "keep-old")
	src := filepath.Join(root, "Downloads", darwinAppBundleName)
	createFakeAppBundle(t, src, "new")

	copyErr := errors.New("simulated copy failure")
	_, _, err := installBundleToDir(src, targetDir, func(string, string) error { return copyErr })
	if !errors.Is(err, copyErr) {
		t.Fatalf("expected copyErr, got %v", err)
	}
	gotPlist, err := os.ReadFile(filepath.Join(existing, "Contents", "Info.plist"))
	if err != nil || !strings.Contains(string(gotPlist), "keep-old") {
		t.Fatalf("existing bundle was damaged on failure: %q err=%v", gotPlist, err)
	}
}

func TestInstallBundleToDirRejectsUnwritableTargetWithPermissionError(t *testing.T) {
	if runtime.GOOS == "windows" || os.Geteuid() == 0 {
		t.Skip("POSIX non-root permission test")
	}
	root := t.TempDir()
	src := filepath.Join(root, "Downloads", darwinAppBundleName)
	createFakeAppBundle(t, src, "v1")

	lockedDir := filepath.Join(root, "LockedApps")
	if err := os.MkdirAll(lockedDir, 0o555); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = os.Chmod(lockedDir, 0o755) })

	_, _, err := installBundleToDir(src, lockedDir, testCopyBundle)
	if !errors.Is(err, os.ErrPermission) {
		t.Fatalf("expected os.ErrPermission for unwritable target, got %v", err)
	}
}

func TestSuppressMoveToApplicationsPersistsInDesktopState(t *testing.T) {
	t.Setenv(desktopstate.StateDirEnv, t.TempDir())
	desktopstate.ResetCacheForTest()

	var p desktopPrefs
	p.load()
	if p.isMoveToApplicationsSuppressed() {
		t.Fatal("suppressMoveToApplications should default to false")
	}
	if err := p.setSuppressMoveToApplications(true); err != nil {
		t.Fatalf("setSuppressMoveToApplications(true): %v", err)
	}
	desktopstate.ResetCacheForTest()
	var reloaded desktopPrefs
	reloaded.load()
	if !reloaded.isMoveToApplicationsSuppressed() {
		t.Fatal("suppressMoveToApplications did not persist")
	}
	if err := reloaded.setSuppressMoveToApplications(false); err != nil {
		t.Fatalf("setSuppressMoveToApplications(false): %v", err)
	}
	desktopstate.ResetCacheForTest()
	var cleared desktopPrefs
	cleared.load()
	if cleared.isMoveToApplicationsSuppressed() {
		t.Fatal("suppressMoveToApplications did not clear")
	}
}

func TestBuildInstallPromptTextIncludesDuplicateAndReadOnlyNotes(t *testing.T) {
	outside := darwinBundleInfo{
		BundlePath:   "/Users/alice/Downloads/Deepseek Harness.app",
		Location:     installLocationOutside,
		SystemExists: true,
	}
	title, msg := buildInstallPromptText("zh-CN", outside)
	if title == "" || !strings.Contains(msg, "/Users/alice/Downloads/Deepseek Harness.app") || !strings.Contains(msg, "/Applications") {
		t.Fatalf("unexpected zh-CN outside prompt: title=%q msg=%q", title, msg)
	}

	inSys := darwinBundleInfo{
		BundlePath:     "/Applications/Deepseek Harness.app",
		Location:       installLocationSystem,
		UserExists:     true,
		ReadOnlySource: true,
	}
	title, msg = buildInstallPromptText("en", inSys)
	if title == "" || !strings.Contains(msg, "~/Applications") || !strings.Contains(msg, "/Applications") {
		t.Fatalf("unexpected en system migrate prompt: title=%q msg=%q", title, msg)
	}
}
