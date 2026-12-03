//go:build darwin

package update

import (
	"archive/zip"
	"deepseek-harness-desktop/internal/i18n"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
)

func prepareApply(staged, _ string, identity updateIdentity) (preparedApply, error) {
	bundle, isBundleErr := bundleFromExecutable(identity.Executable)
	tempParent := ""
	if isBundleErr == nil {
		// Stage beside the target bundle so os.Rename stays on one filesystem
		// (avoiding EXDEV) and non-writable destinations fail before touching
		// the update transaction or installed bundle.
		tempParent = filepath.Dir(bundle)
	}
	dir, err := os.MkdirTemp(tempParent, ".dsh-update-*")
	if err != nil {
		return preparedApply{}, err
	}
	app, err := unzipApp(staged, dir)
	if err != nil {
		_ = os.RemoveAll(dir)
		return preparedApply{}, err
	}
	if err := verifyPlatformBundle(app); err != nil {
		_ = os.RemoveAll(dir)
		return preparedApply{}, err
	}
	if isBundleErr == nil {
		return preparedApply{stagedPath: app, isBundle: true, cleanupDir: dir}, nil
	}
	inner := filepath.Join(app, "Contents", "MacOS", filepath.Base(identity.Executable))
	if _, err := os.Stat(inner); err != nil {
		inner = filepath.Join(app, "Contents", "MacOS", "Deepseek Harness")
		if _, err2 := os.Stat(inner); err2 != nil {
			_ = os.RemoveAll(dir)
			return preparedApply{}, i18n.ErrorfActive("update.no_executable_in_package")
		}
	}
	return preparedApply{stagedPath: inner, isBundle: false, cleanupDir: dir}, nil
}

func commitApply(prepared preparedApply, identity updateIdentity) error {
	if prepared.isBundle {
		return replaceDir(identity.Target, prepared.stagedPath)
	}
	return replaceFile(identity.Target, prepared.stagedPath)
}

func relaunchApplied(applied AppliedUpdate) error {
	if applied.IsBundle {
		launchTarget := preferDisplayBundle(applied.Target)
		if err := relaunchOpen(launchTarget); err != nil {
			if filepath.Clean(launchTarget) != filepath.Clean(applied.Target) {
				_ = os.Rename(launchTarget, applied.Target)
			}
			return err
		}
		return nil
	}
	return relaunchWait(applied.Target)
}

const macOSBundleName = "Deepseek Harness.app"

func preferDisplayBundle(bundle string) string {
	wanted := filepath.Join(filepath.Dir(bundle), macOSBundleName)
	if filepath.Clean(bundle) == filepath.Clean(wanted) {
		return bundle
	}
	// 在 macOS 默认不区分大小写的 APFS 上，仅大小写不同的路径（如 DeepSeek Harness.app）
	// 指向同一目录 inode；不能先 RemoveAll(wanted)，否则会误删刚更新完的自身目录。
	if srcInfo, err1 := os.Stat(bundle); err1 == nil {
		if dstInfo, err2 := os.Stat(wanted); err2 == nil && os.SameFile(srcInfo, dstInfo) {
			if err := os.Rename(bundle, wanted); err != nil {
				return bundle
			}
			return wanted
		}
	}
	_ = os.RemoveAll(wanted)
	if err := os.Rename(bundle, wanted); err != nil {
		return bundle
	}
	return wanted
}

func replaceDir(dest, src string) error {
	old := dest + ".old"
	if _, err := os.Lstat(old); err == nil {
		return fmt.Errorf("%w: %s", ErrBackupExists, old)
	} else if !os.IsNotExist(err) {
		return err
	}
	if err := os.Rename(dest, old); err != nil {
		return err
	}
	if err := os.Rename(src, dest); err != nil {
		_ = os.Rename(old, dest)
		return err
	}
	return nil
}

func unzipApp(zipPath, dest string) (string, error) {
	r, err := zip.OpenReader(zipPath)
	if err != nil {
		return "", err
	}
	defer r.Close()
	var appRel string
	for _, f := range r.File {
		rel := filepath.Clean(f.Name)
		if rel == "." || strings.HasPrefix(rel, "..") {
			continue
		}
		target := filepath.Join(dest, rel)
		if !strings.HasPrefix(target, dest+string(os.PathSeparator)) && target != dest {
			return "", i18n.ErrorfActive("update.illegal_package_path")
		}
		if f.FileInfo().IsDir() || strings.HasSuffix(f.Name, "/") {
			_ = os.MkdirAll(target, 0o755)
			continue
		}
		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return "", err
		}
		rc, err := f.Open()
		if err != nil {
			return "", err
		}
		out, err := os.OpenFile(target, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, f.Mode())
		if err != nil {
			rc.Close()
			return "", err
		}
		_, err = io.Copy(out, rc)
		_ = out.Close()
		_ = rc.Close()
		if err != nil {
			return "", err
		}
		if appRel == "" {
			appRel = appPrefix(rel)
		}
	}
	if appRel == "" {
		return "", i18n.ErrorfActive("update.no_app_in_package")
	}
	return filepath.Join(dest, appRel), nil
}

func appPrefix(rel string) string {
	parts := strings.Split(rel, string(os.PathSeparator))
	for i, part := range parts {
		if strings.HasSuffix(part, ".app") {
			return filepath.Join(parts[:i+1]...)
		}
	}
	return ""
}

func relaunchOpen(bundle string) error {
	cmd := exec.Command("/bin/sh", "-c", `while kill -0 "$1" 2>/dev/null; do sleep 0.2; done; exec /usr/bin/open "$2"`, "_", strconv.Itoa(os.Getpid()), bundle)
	cmd.SysProcAttr = &syscall.SysProcAttr{Setsid: true}
	cmd.Stdin = nil
	cmd.Stdout = nil
	cmd.Stderr = nil
	return cmd.Start()
}

func relaunchWait(exe string) error {
	cmd := exec.Command("/bin/sh", "-c", `while kill -0 "$1" 2>/dev/null; do sleep 0.2; done; exec "$2"`, "_", strconv.Itoa(os.Getpid()), exe)
	cmd.SysProcAttr = &syscall.SysProcAttr{Setsid: true}
	cmd.Stdin = nil
	cmd.Stdout = nil
	cmd.Stderr = nil
	return cmd.Start()
}
