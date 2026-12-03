//go:build wails && darwin

package desktop

import (
	"errors"
	"fmt"
	"log"
	"os"
	"os/exec"
	"strconv"
	"strings"
	"syscall"
	"time"

	"deepseek-harness-desktop/internal/i18n"

	"github.com/wailsapp/wails/v3/pkg/application"
)

const darwinInstallPromptDelay = 350 * time.Millisecond

func currentDarwinBundleInfo() darwinBundleInfo {
	exe, err := os.Executable()
	if err != nil {
		return darwinBundleInfo{Location: installLocationNotBundle, SystemDir: darwinSystemApplications}
	}
	home, _ := os.UserHomeDir()
	return detectDarwinBundleInfo(exe, home, darwinSystemApplications)
}

// MaybePromptInstallOnLaunch checks on macOS startup whether the app bundle is
// running outside /Applications and ~/Applications, and prompts once to install
// into either directory unless the user previously suppressed the prompt.
func (s *Service) MaybePromptInstallOnLaunch() {
	s.installPromptOnce.Do(func() {
		if s.closing.Load() || s.quitStarted.Load() || skipInstallPromptByEnv() {
			return
		}
		if s.prefs.isMoveToApplicationsSuppressed() {
			return
		}
		info := currentDarwinBundleInfo()
		if info.Location != installLocationOutside {
			return
		}
		go func() {
			time.Sleep(darwinInstallPromptDelay)
			if s.closing.Load() || s.quitStarted.Load() || s.allowQuit.Load() {
				return
			}
			s.showDarwinInstallDialog(info, false)
		}()
	})
}

// PromptInstallOrMoveApp opens the macOS install/migration dialog on demand
// from the Application menu (supports installing from outside Applications or
// migrating between /Applications and ~/Applications).
func (s *Service) PromptInstallOrMoveApp() error {
	if s.closing.Load() || s.quitStarted.Load() || s.allowQuit.Load() {
		return nil
	}
	info := currentDarwinBundleInfo()
	if info.Location == installLocationNotBundle {
		app, err := desktopApp()
		if err != nil {
			return err
		}
		locale := s.resolvedLocale()
		dialog := app.Dialog.Info().
			SetTitle(i18n.T(locale, "install_app.not_bundle_title")).
			SetMessage(i18n.T(locale, "install_app.not_bundle_message"))
		if len(s.icon) > 0 {
			dialog.SetIcon(s.icon)
		}
		okBtn := dialog.AddButton(i18n.T(locale, "install_app.btn_ok"))
		dialog.SetDefaultButton(okBtn)
		dialog.Show()
		return nil
	}
	go s.showDarwinInstallDialog(info, true)
	return nil
}

func (s *Service) showDarwinInstallDialog(info darwinBundleInfo, manual bool) {
	if s.installRunning.Load() || !s.installPromptOpen.CompareAndSwap(false, true) {
		return
	}
	app, err := desktopApp()
	if err != nil {
		s.installPromptOpen.Store(false)
		return
	}
	locale := s.resolvedLocale()
	title, message := buildInstallPromptText(locale, info)
	dialog := app.Dialog.Info().SetTitle(title).SetMessage(message)
	if len(s.icon) > 0 {
		dialog.SetIcon(s.icon)
	}

	// Wails reverses button order before adding to macOS NSAlert so the last
	// AddButton becomes NSAlertFirstButtonReturn (top/primary button).
	switch info.Location {
	case installLocationSystem:
		cancelBtn := dialog.AddButton(i18n.T(locale, "install_app.btn_cancel"))
		migrateUser := dialog.AddButton(i18n.T(locale, "install_app.btn_migrate_user"))
		dialog.SetCancelButton(cancelBtn)
		dialog.SetDefaultButton(migrateUser)
		cancelBtn.OnClick(func() { s.installPromptOpen.Store(false) })
		migrateUser.OnClick(func() {
			s.installPromptOpen.Store(false)
			go s.executeDarwinInstall(info, installTargetUser)
		})
	case installLocationUser:
		cancelBtn := dialog.AddButton(i18n.T(locale, "install_app.btn_cancel"))
		migrateSystem := dialog.AddButton(i18n.T(locale, "install_app.btn_migrate_system"))
		dialog.SetCancelButton(cancelBtn)
		dialog.SetDefaultButton(migrateSystem)
		cancelBtn.OnClick(func() { s.installPromptOpen.Store(false) })
		migrateSystem.OnClick(func() {
			s.installPromptOpen.Store(false)
			go s.executeDarwinInstall(info, installTargetSystem)
		})
	default:
		if !manual {
			dontAsk := dialog.AddButton(i18n.T(locale, "install_app.btn_dont_ask"))
			dontAsk.OnClick(func() {
				s.installPromptOpen.Store(false)
				if err := s.prefs.setSuppressMoveToApplications(true); err != nil {
					log.Printf("保存不再提示移动应用偏好失败: %v", err)
				}
			})
			notNow := dialog.AddButton(i18n.T(locale, "install_app.btn_not_now"))
			dialog.SetCancelButton(notNow)
			notNow.OnClick(func() { s.installPromptOpen.Store(false) })
		} else {
			cancelBtn := dialog.AddButton(i18n.T(locale, "install_app.btn_cancel"))
			dialog.SetCancelButton(cancelBtn)
			cancelBtn.OnClick(func() { s.installPromptOpen.Store(false) })
		}
		if info.UserDir != "" {
			installUser := dialog.AddButton(i18n.T(locale, "install_app.btn_install_user"))
			installUser.OnClick(func() {
				s.installPromptOpen.Store(false)
				go s.executeDarwinInstall(info, installTargetUser)
			})
		}
		installSystem := dialog.AddButton(i18n.T(locale, "install_app.btn_install_system"))
		dialog.SetDefaultButton(installSystem)
		installSystem.OnClick(func() {
			s.installPromptOpen.Store(false)
			go s.executeDarwinInstall(info, installTargetSystem)
		})
	}
	dialog.Show()
}

func (s *Service) executeDarwinInstall(info darwinBundleInfo, target installTarget) {
	if s.closing.Load() || s.quitStarted.Load() || !s.installRunning.CompareAndSwap(false, true) {
		return
	}
	targetDir := info.targetDir(target)
	if strings.TrimSpace(targetDir) == "" {
		s.installRunning.Store(false)
		s.showDarwinInstallError(errors.New("target directory is unavailable"))
		return
	}

	destBundle, sameInode, err := installBundleToDir(info.BundlePath, targetDir, dittoCopyBundle)
	if err != nil {
		s.installRunning.Store(false)
		if target == installTargetSystem && errors.Is(err, os.ErrPermission) && info.UserDir != "" {
			s.showDarwinPermissionFallback(info)
			return
		}
		s.showDarwinInstallError(err)
		return
	}

	// Clear suppression once the user explicitly chooses to install/migrate.
	if s.prefs.isMoveToApplicationsSuppressed() {
		_ = s.prefs.setSuppressMoveToApplications(false)
	}

	removeSource := ""
	if !sameInode && shouldRemoveSourceAfterInstall(info, destBundle) {
		removeSource = info.BundlePath
	}

	s.quitStarted.Store(true)
	if err := s.Close(); err != nil {
		log.Printf("迁移重启前关闭桌面服务失败: %v", err)
	}
	// Spawn the relauncher AFTER s.Close() so macOS coalition cleanup cannot
	// kill the detached /bin/sh helper before it reopens destBundle.
	if err := relaunchInstalledDarwinBundle(destBundle, removeSource); err != nil {
		log.Printf("迁移后重新打开应用失败: %v", err)
	}
	s.allowQuit.Store(true)
	if s.nativeQuit != nil {
		s.nativeQuit()
		return
	}
	if app := application.Get(); app != nil {
		app.Quit()
	}
}

func (s *Service) showDarwinPermissionFallback(info darwinBundleInfo) {
	if !s.installPromptOpen.CompareAndSwap(false, true) {
		return
	}
	app, err := desktopApp()
	if err != nil {
		s.installPromptOpen.Store(false)
		return
	}
	locale := s.resolvedLocale()
	dialog := app.Dialog.Warning().
		SetTitle(i18n.T(locale, "install_app.permission_title")).
		SetMessage(i18n.T(locale, "install_app.permission_message"))
	if len(s.icon) > 0 {
		dialog.SetIcon(s.icon)
	}
	cancelBtn := dialog.AddButton(i18n.T(locale, "install_app.btn_cancel"))
	installUser := dialog.AddButton(i18n.T(locale, "install_app.btn_install_user"))
	dialog.SetCancelButton(cancelBtn)
	dialog.SetDefaultButton(installUser)
	cancelBtn.OnClick(func() { s.installPromptOpen.Store(false) })
	installUser.OnClick(func() {
		s.installPromptOpen.Store(false)
		go s.executeDarwinInstall(info, installTargetUser)
	})
	dialog.Show()
}

func (s *Service) showDarwinInstallError(installErr error) {
	app, err := desktopApp()
	if err != nil {
		return
	}
	locale := s.resolvedLocale()
	dialog := app.Dialog.Error().
		SetTitle(i18n.T(locale, "install_app.failed_title")).
		SetMessage(i18n.T(locale, "install_app.failed_message", installErr.Error()))
	if len(s.icon) > 0 {
		dialog.SetIcon(s.icon)
	}
	okBtn := dialog.AddButton(i18n.T(locale, "install_app.btn_ok"))
	dialog.SetDefaultButton(okBtn)
	dialog.Show()
}

func dittoCopyBundle(src, dst string) error {
	cmd := exec.Command("/usr/bin/ditto", src, dst)
	out, err := cmd.CombinedOutput()
	if err != nil {
		detail := strings.TrimSpace(string(out))
		if detail != "" {
			return fmt.Errorf("%w: %s", err, detail)
		}
		return err
	}
	return nil
}

func relaunchInstalledDarwinBundle(destBundle, removeSource string) error {
	script := `while kill -0 "$1" 2>/dev/null; do sleep 0.2; done; if [ -n "$3" ]; then rm -rf "$3" 2>/dev/null || true; fi; exec /usr/bin/open "$2"`
	cmd := exec.Command("/bin/sh", "-c", script, "_", strconv.Itoa(os.Getpid()), destBundle, removeSource)
	cmd.SysProcAttr = &syscall.SysProcAttr{Setsid: true}
	cmd.Stdin = nil
	cmd.Stdout = nil
	cmd.Stderr = nil
	return cmd.Start()
}
