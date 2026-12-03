//go:build windows

package update

import (
	"fmt"
	"os/exec"
	"syscall"
)

func prepareApply(staged, _ string, _ updateIdentity) (preparedApply, error) {
	return preparedApply{stagedPath: staged}, nil
}

func commitApply(prepared preparedApply, identity updateIdentity) error {
	return replaceFile(identity.Target, prepared.stagedPath)
}

func relaunchApplied(applied AppliedUpdate) error {
	cmd := exec.Command("cmd", "/C", fmt.Sprintf("ping 127.0.0.1 -n 2 >nul & start \"\" %q", applied.Target))
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x00000200}
	return cmd.Start()
}
