//go:build wails

package desktop

import (
	"context"
	"log"
	"time"

	"deepseek-harness-desktop/internal/i18n"
	"deepseek-harness-desktop/internal/update"
	"deepseek-harness-desktop/internal/version"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func (s *Service) AppVersion() string {
	return version.Version
}

func (s *Service) UpdateStatus() update.Snapshot {
	return s.updater.Snapshot()
}

func (s *Service) CheckUpdate() (update.Snapshot, error) {
	s.updater.KickCheck()
	return s.updater.Snapshot(), nil
}

func (s *Service) SetAutoCheckUpdate(enabled bool) (update.Snapshot, error) {
	if err := s.updater.SetAutoCheck(enabled); err != nil {
		return s.updater.Snapshot(), err
	}
	return s.updater.Snapshot(), nil
}

func (s *Service) Close() error {
	s.closeOnce.Do(func() {
		s.closing.Store(true)
		s.prestartAutoOpen.Store(false)
		s.cancelStartupWindowFallback()
		if s.stopAuto != nil {
			s.stopAuto()
		}
		s.destroyTray()
		s.stopNotifications()
		s.statusEmitMu.Lock()
		if s.statusEmitTimer != nil {
			s.statusEmitTimer.Stop()
			s.statusEmitTimer = nil
		}
		s.statusEmitMu.Unlock()
		s.flushPendingWindowState()
		s.flushPendingLastSession()
		if s.Manager != nil {
			s.closeErr = s.Manager.Close()
		}
	})
	return s.closeErr
}

func (s *Service) OpenReleasePage() error {
	url := s.updater.ReleasePageURL()
	app, err := desktopApp()
	if err != nil {
		return err
	}
	return app.Browser.OpenURL(url)
}

const updateBridgeResponseGrace = 150 * time.Millisecond

func (s *Service) InstallUpdate() error {
	if s.closing.Load() || s.quitStarted.Load() || s.allowQuit.Load() {
		return i18n.ErrorfActive("err.app_shutting_down")
	}
	if !s.updateInstalling.CompareAndSwap(false, true) {
		if s.updateHandoff.Load() {
			return nil
		}
		state := update.StateDownloading
		if s.updater != nil {
			if current := s.updater.Snapshot().State; current != "" && current != update.StateAvailable && current != update.StateReady {
				state = current
			}
		}
		return i18n.ErrorfActive("update.download_not_allowed", state)
	}
	keepLocked := false
	defer func() {
		if !keepLocked {
			s.updateInstalling.Store(false)
		}
	}()

	if s.nativeQuit == nil && application.Get() == nil {
		return i18n.ErrorfActive("err.app_not_ready")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Minute)
	defer cancel()

	prepare := s.updatePrepare
	if prepare == nil {
		prepare = s.updater.Prepare
	}
	if err := prepare(ctx); err != nil {
		return err
	}
	if s.closing.Load() || s.quitStarted.Load() || s.allowQuit.Load() {
		return i18n.ErrorfActive("err.app_shutting_down")
	}

	applyFn := s.updateApply
	if applyFn == nil {
		applyFn = s.updater.Apply
	}
	applied, err := applyFn()
	if err != nil {
		return err
	}

	// 在当前调用返回后再异步停服、拉起新版本并退出：
	// 1) 通过桌面桥接 /v1/install-update 触发时，s.Close() 内含 http.Server.Shutdown，
	//    若在 handler 内同步调用会自死锁 2s 返回 context deadline exceeded 并中止更新；
	// 2) 先让 HTTP 200 / Wails 调用返回，可避免 dsh 提前被停掉导致 Chat 出现 Load failed；
	// 3) Relaunch 必须留在 s.Close() 之后执行，避免 macOS killApplicationCoalitionChildren
	//    清扫刚派生的 /bin/sh 重启脚本，也避免 Windows 在旧 dsh 退出前拉起新实例。
	keepLocked = true
	s.updateHandoff.Store(true)
	go s.finishInstalledUpdate(applied)
	return nil
}

func (s *Service) finishInstalledUpdate(applied update.AppliedUpdate) {
	if s.updateBeforeClose != nil {
		s.updateBeforeClose()
	} else {
		time.Sleep(updateBridgeResponseGrace)
	}
	s.quitStarted.Store(true)
	if err := s.Close(); err != nil {
		log.Printf("更新重启前关闭桌面服务失败: %v", err)
	}
	relaunchFn := s.updateRelaunch
	if relaunchFn == nil {
		relaunchFn = s.updater.Relaunch
	}
	if err := relaunchFn(applied); err != nil {
		log.Printf("更新后拉起新版本失败: %v", err)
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
