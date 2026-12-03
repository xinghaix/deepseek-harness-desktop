//go:build wails && !darwin

package desktop

func (s *Service) MaybePromptInstallOnLaunch() {}

func (s *Service) PromptInstallOrMoveApp() error { return nil }
