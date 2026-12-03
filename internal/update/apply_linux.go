//go:build linux

package update

import (
	"os"
	"os/exec"
	"strconv"
	"syscall"
)

func prepareApply(staged, _ string, _ updateIdentity) (preparedApply, error) {
	return preparedApply{stagedPath: staged}, nil
}

func commitApply(prepared preparedApply, identity updateIdentity) error {
	return replaceFile(identity.Target, prepared.stagedPath)
}

func relaunchApplied(applied AppliedUpdate) error {
	cmd := exec.Command("/bin/sh", "-c", `while kill -0 "$1" 2>/dev/null; do sleep 0.2; done; exec "$2"`, "_", strconv.Itoa(os.Getpid()), applied.Target)
	cmd.SysProcAttr = &syscall.SysProcAttr{Setsid: true}
	cmd.Stdin = nil
	cmd.Stdout = nil
	cmd.Stderr = nil
	return cmd.Start()
}
