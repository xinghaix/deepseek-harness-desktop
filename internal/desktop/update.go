//go:build wails

package desktop

import (
	"context"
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

func (s *Service) InstallUpdate() error {
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Minute)
	defer cancel()
	if err := s.updater.Prepare(ctx); err != nil {
		return err
	}
	if err := s.Close(); err != nil {
		return err
	}
	if err := s.updater.ApplyAndRelaunch(); err != nil {
		return err
	}
	app := application.Get()
	if app == nil {
		return i18n.ErrorfActive("err.app_not_ready")
	}
	s.allowQuit.Store(true)
	app.Quit()
	return nil
}
