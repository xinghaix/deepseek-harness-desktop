package desktop

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"deepseek-harness-desktop/internal/i18n"
)

const (
	darwinAppBundleName        = "Deepseek Harness.app"
	darwinSystemApplications   = "/Applications"
	darwinSkipInstallPromptEnv = "DSH_DESKTOP_SKIP_INSTALL_PROMPT"
)

type installLocationKind string

const (
	installLocationNotBundle installLocationKind = "not-bundle"
	installLocationSystem    installLocationKind = "system"
	installLocationUser      installLocationKind = "user"
	installLocationOutside   installLocationKind = "outside"
)

type installTarget string

const (
	installTargetSystem installTarget = "system"
	installTargetUser   installTarget = "user"
)

type darwinBundleInfo struct {
	Executable     string
	BundlePath     string
	Location       installLocationKind
	SystemDir      string
	UserDir        string
	SystemExists   bool
	UserExists     bool
	ReadOnlySource bool
}

func (info darwinBundleInfo) targetDir(target installTarget) string {
	switch target {
	case installTargetSystem:
		return info.SystemDir
	case installTargetUser:
		return info.UserDir
	default:
		return ""
	}
}

func skipInstallPromptByEnv() bool {
	if testing.Testing() {
		return true
	}
	v := strings.ToLower(strings.TrimSpace(os.Getenv(darwinSkipInstallPromptEnv)))
	return v == "1" || v == "true" || v == "yes"
}

func extractAppBundlePath(executable string) (string, bool) {
	exe := strings.TrimSpace(executable)
	if exe == "" {
		return "", false
	}
	clean := filepath.Clean(exe)
	macOSDir := filepath.Dir(clean)
	contentsDir := filepath.Dir(macOSDir)
	bundle := filepath.Dir(contentsDir)
	if filepath.Base(macOSDir) == "MacOS" &&
		filepath.Base(contentsDir) == "Contents" &&
		strings.HasSuffix(strings.ToLower(filepath.Base(bundle)), ".app") {
		return bundle, true
	}
	return "", false
}

func detectDarwinBundleInfo(executable, home, systemDir string) darwinBundleInfo {
	if strings.TrimSpace(systemDir) == "" {
		systemDir = darwinSystemApplications
	}
	systemDir = filepath.Clean(systemDir)
	userDir := ""
	if strings.TrimSpace(home) != "" {
		userDir = filepath.Join(filepath.Clean(home), "Applications")
	}

	info := darwinBundleInfo{
		Executable: filepath.Clean(executable),
		Location:   installLocationNotBundle,
		SystemDir:  systemDir,
		UserDir:    userDir,
	}
	bundle, ok := extractAppBundlePath(executable)
	if !ok {
		if resolved, err := filepath.EvalSymlinks(executable); err == nil {
			bundle, ok = extractAppBundlePath(resolved)
		}
	}
	if !ok {
		return info
	}
	info.BundlePath = filepath.Clean(bundle)
	switch {
	case isWithinDirectory(systemDir, info.BundlePath):
		info.Location = installLocationSystem
	case userDir != "" && isWithinDirectory(userDir, info.BundlePath):
		info.Location = installLocationUser
	default:
		info.Location = installLocationOutside
	}
	info.SystemExists = otherBundleExists(filepath.Join(systemDir, darwinAppBundleName), info.BundlePath)
	if userDir != "" {
		info.UserExists = otherBundleExists(filepath.Join(userDir, darwinAppBundleName), info.BundlePath)
	}
	info.ReadOnlySource = isReadOnlyInstallSource(info.BundlePath)
	return info
}

func isWithinDirectory(dir, target string) bool {
	if strings.TrimSpace(dir) == "" || strings.TrimSpace(target) == "" {
		return false
	}
	if ancestorMatches(filepath.Clean(dir), filepath.Clean(target)) {
		return true
	}
	resolvedDir, err1 := filepath.EvalSymlinks(dir)
	resolvedTarget, err2 := filepath.EvalSymlinks(target)
	if err1 == nil && err2 == nil {
		return ancestorMatches(filepath.Clean(resolvedDir), filepath.Clean(resolvedTarget))
	}
	return false
}

func ancestorMatches(dir, target string) bool {
	dirInfo, dirErr := os.Stat(dir)
	curr := filepath.Dir(target)
	for {
		if curr == dir {
			return true
		}
		if dirErr == nil {
			if currInfo, err := os.Stat(curr); err == nil && os.SameFile(dirInfo, currInfo) {
				return true
			}
		}
		parent := filepath.Dir(curr)
		if parent == curr {
			return false
		}
		curr = parent
	}
}

func otherBundleExists(candidate, currentBundle string) bool {
	info, err := os.Stat(candidate)
	if err != nil || !info.IsDir() {
		return false
	}
	if filepath.Clean(candidate) == filepath.Clean(currentBundle) {
		return false
	}
	if curInfo, err := os.Stat(currentBundle); err == nil && os.SameFile(info, curInfo) {
		return false
	}
	return true
}

func isReadOnlyInstallSource(bundlePath string) bool {
	clean := filepath.Clean(bundlePath)
	if strings.Contains(clean, "/AppTranslocation/") || strings.HasPrefix(clean, "/Volumes/") {
		return true
	}
	parent := filepath.Dir(clean)
	if st, err := os.Stat(parent); err == nil && st.IsDir() {
		if err := probeDirWritable(parent); err != nil {
			return true
		}
	}
	if st, err := os.Stat(clean); err == nil && st.IsDir() {
		if err := checkReplaceableBundle(clean); err != nil {
			return true
		}
	}
	return false
}

func probeDirWritable(dir string) error {
	f, err := os.CreateTemp(dir, ".dsh-write-probe-*")
	if err != nil {
		return err
	}
	name := f.Name()
	_ = f.Close()
	_ = os.Remove(name)
	return nil
}

func checkReplaceableBundle(destBundle string) error {
	info, err := os.Lstat(destBundle)
	if err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	if !info.IsDir() {
		return nil
	}
	if err := probeDirWritable(destBundle); err != nil {
		return err
	}
	contents := filepath.Join(destBundle, "Contents")
	if st, err := os.Stat(contents); err == nil && st.IsDir() {
		if err := probeDirWritable(contents); err != nil {
			return err
		}
	}
	return nil
}

func installBundleToDir(sourceBundle, targetDir string, copyBundle func(src, dst string) error) (string, bool, error) {
	sourceBundle = filepath.Clean(strings.TrimSpace(sourceBundle))
	targetDir = filepath.Clean(strings.TrimSpace(targetDir))
	if sourceBundle == "" || targetDir == "" {
		return "", false, errors.New("install: source bundle and target directory are required")
	}
	srcInfo, err := os.Stat(sourceBundle)
	if err != nil {
		return "", false, err
	}
	if !srcInfo.IsDir() {
		return "", false, fmt.Errorf("install: source is not an app bundle directory: %s", sourceBundle)
	}
	if err := os.MkdirAll(targetDir, 0o755); err != nil {
		return "", false, err
	}

	destBundle := filepath.Join(targetDir, darwinAppBundleName)
	if dstInfo, err := os.Stat(destBundle); err == nil && os.SameFile(srcInfo, dstInfo) {
		if sourceBundle != destBundle {
			if err := os.Rename(sourceBundle, destBundle); err != nil {
				return "", false, err
			}
		}
		return destBundle, true, nil
	}

	if err := checkReplaceableBundle(destBundle); err != nil {
		return "", false, err
	}

	stagingDir, err := os.MkdirTemp(targetDir, ".dsh-install-*")
	if err != nil {
		return "", false, err
	}
	defer os.RemoveAll(stagingDir)

	stagedBundle := filepath.Join(stagingDir, darwinAppBundleName)
	if err := copyBundle(sourceBundle, stagedBundle); err != nil {
		return "", false, err
	}
	if _, err := os.Stat(filepath.Join(stagedBundle, "Contents", "Info.plist")); err != nil {
		return "", false, fmt.Errorf("install: copied bundle is incomplete: %w", err)
	}

	var backup string
	if _, err := os.Lstat(destBundle); err == nil {
		backup = filepath.Join(stagingDir, "previous.app")
		if err := os.Rename(destBundle, backup); err != nil {
			return "", false, err
		}
	} else if !os.IsNotExist(err) {
		return "", false, err
	}

	if err := os.Rename(stagedBundle, destBundle); err != nil {
		if backup != "" {
			_ = os.Rename(backup, destBundle)
		}
		return "", false, err
	}
	return destBundle, false, nil
}

func shouldRemoveSourceAfterInstall(info darwinBundleInfo, destBundle string) bool {
	if info.ReadOnlySource || strings.TrimSpace(info.BundlePath) == "" || strings.TrimSpace(destBundle) == "" {
		return false
	}
	srcClean := filepath.Clean(info.BundlePath)
	dstClean := filepath.Clean(destBundle)
	if srcClean == dstClean {
		return false
	}
	if srcInfo, err1 := os.Stat(srcClean); err1 == nil {
		if dstInfo, err2 := os.Stat(dstClean); err2 == nil && os.SameFile(srcInfo, dstInfo) {
			return false
		}
	}
	return true
}

func buildInstallPromptText(locale string, info darwinBundleInfo) (title, message string) {
	switch info.Location {
	case installLocationSystem:
		title = i18n.T(locale, "install_app.migrate_title")
		message = i18n.T(locale, "install_app.message_in_system", info.BundlePath)
		if info.UserExists {
			message += "\n\n" + i18n.T(locale, "install_app.migrate_replace_user")
		}
		if info.ReadOnlySource {
			message += "\n\n" + i18n.T(locale, "install_app.migrate_system_readonly_note")
		}
		return title, message
	case installLocationUser:
		title = i18n.T(locale, "install_app.migrate_title")
		message = i18n.T(locale, "install_app.message_in_user", info.BundlePath)
		if info.SystemExists {
			message += "\n\n" + i18n.T(locale, "install_app.migrate_replace_system")
		}
		return title, message
	default:
		title = i18n.T(locale, "install_app.title")
		message = i18n.T(locale, "install_app.message_outside", info.BundlePath)
		switch {
		case info.SystemExists && info.UserExists:
			message += "\n\n" + i18n.T(locale, "install_app.duplicate_both")
		case info.SystemExists:
			message += "\n\n" + i18n.T(locale, "install_app.duplicate_system")
		case info.UserExists:
			message += "\n\n" + i18n.T(locale, "install_app.duplicate_user")
		}
		return title, message
	}
}
