//go:build wails

package desktop

import (
	"time"

	"github.com/wailsapp/wails/v3/pkg/application"
)

const statusEmitDebounce = 16 * time.Millisecond

// emitStatusChanged is the notify half of notify-pull. It never serializes
// Status/logs through eval; the frontend pulls Status() after the signal.
func (d *Service) emitStatusChanged() {
	if d.prestartAutoOpen.Load() && !d.closing.Load() {
		switch d.Status().State {
		case "running":
			if d.prestartAutoOpen.CompareAndSwap(true, false) {
				d.cancelStartupWindowFallback()
				go func() {
					if err := d.OpenDSH(); err != nil {
						d.EnsureStartupWindow(true)
					}
				}()
			}
		case "failed", "stopped":
			if d.prestartAutoOpen.CompareAndSwap(true, false) {
				d.cancelStartupWindowFallback()
				go d.EnsureStartupWindow(true)
			}
		}
	}
	d.statusEmitMu.Lock()
	defer d.statusEmitMu.Unlock()
	if d.closing.Load() {
		return
	}
	if d.statusEmitTimer != nil {
		d.statusEmitTimer.Stop()
	}
	d.statusEmitTimer = time.AfterFunc(statusEmitDebounce, func() {
		app := application.Get()
		if app == nil {
			return
		}
		app.Event.Emit(StatusChangedEvent)
	})
}
