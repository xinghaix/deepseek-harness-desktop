//go:build wails && (linux || darwin)

package desktop

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	"deepseek-harness-desktop/internal/desktopstate"
	"deepseek-harness-desktop/internal/dsh"
	"deepseek-harness-desktop/internal/update"
)

type testBridgeEndpoint struct {
	URL   string `json:"url"`
	Token string `json:"token"`
}

func TestMain(m *testing.M) {
	if dsh.RunSupervisorIfRequested() {
		return
	}
	os.Exit(m.Run())
}

func startServiceWithRealBridge(t *testing.T) (*Service, testBridgeEndpoint) {
	t.Helper()
	root := t.TempDir()
	home := filepath.Join(root, "home")
	desktopDir := filepath.Join(home, ".deepseek-harness-desktop")
	workspace := filepath.Join(root, "workspace")
	if err := os.MkdirAll(desktopDir, 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(workspace, 0o700); err != nil {
		t.Fatal(err)
	}
	t.Setenv(desktopstate.StateDirEnv, desktopDir)
	desktopstate.ResetCacheForTest()

	fakeDSHServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))
	t.Cleanup(fakeDSHServer.Close)

	fakeCLI := filepath.Join(root, "fake-dsh")
	script := fmt.Sprintf(`#!/bin/sh
if [ "$1" = "--version" ]; then
  echo "0.1.9-test"
  exit 0
fi
trap 'exit 0' TERM INT
echo "dsh web: %s/?token=test-launch-token"
while true; do sleep 1; done
`, fakeDSHServer.URL)
	if err := os.WriteFile(fakeCLI, []byte(script), 0o700); err != nil {
		t.Fatal(err)
	}

	s := &Service{
		Manager: dsh.New(),
		updater: update.New(),
	}
	s.SetBridgeHost(bridgeHostAdapter{service: s})
	t.Cleanup(func() { _ = s.Close() })

	if err := s.Start(dsh.Options{
		Executable: fakeCLI,
		Home:       home,
		DesktopDir: desktopDir,
		Workspace:  workspace,
	}); err != nil {
		t.Fatalf("start fake dsh: %v", err)
	}

	deadline := time.Now().Add(10 * time.Second)
	for time.Now().Before(deadline) {
		if s.Status().State == "running" {
			break
		}
		time.Sleep(20 * time.Millisecond)
	}
	if st := s.Status(); st.State != "running" {
		t.Fatalf("fake dsh did not reach running state: %+v", st)
	}

	raw, err := os.ReadFile(filepath.Join(desktopDir, "desktop-bridge-endpoint.json"))
	if err != nil {
		t.Fatalf("read bridge endpoint: %v", err)
	}
	var ep testBridgeEndpoint
	if err := json.Unmarshal(raw, &ep); err != nil {
		t.Fatalf("parse bridge endpoint: %v", err)
	}
	return s, ep
}

func postBridge(t *testing.T, ep testBridgeEndpoint, method, path string) (*http.Response, string) {
	t.Helper()
	req, err := http.NewRequest(method, ep.URL+path, nil)
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("X-DSH-Desktop-Bridge-Token", ep.Token)
	resp, err := (&http.Client{Timeout: 5 * time.Second}).Do(req)
	if err != nil {
		t.Fatalf("bridge %s %s failed: %v", method, path, err)
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatal(err)
	}
	return resp, string(body)
}

func TestInstallUpdateOverDesktopBridgeCompletesWithoutDeadlock(t *testing.T) {
	s, ep := startServiceWithRealBridge(t)

	var (
		mu             sync.Mutex
		events         []string
		relaunchTarget string
		closingAtLaunch bool
		dshStateAtLaunch string
	)
	record := func(ev string) {
		mu.Lock()
		events = append(events, ev)
		mu.Unlock()
	}

	httpReturned := make(chan struct{})
	quitCalled := make(chan struct{})

	s.updatePrepare = func(context.Context) error {
		record("prepare")
		return nil
	}
	s.updateApply = func() (update.AppliedUpdate, error) {
		record("apply")
		return update.AppliedUpdate{
			Executable: "/Applications/Deepseek Harness.app/Contents/MacOS/Deepseek Harness",
			Target:     "/Applications/Deepseek Harness.app",
			Backup:     "/Applications/Deepseek Harness.app.old",
			IsBundle:   true,
		}, nil
	}
	s.updateBeforeClose = func() {
		<-httpReturned
	}
	s.updateRelaunch = func(applied update.AppliedUpdate) error {
		mu.Lock()
		relaunchTarget = applied.Target
		closingAtLaunch = s.closing.Load()
		dshStateAtLaunch = s.Status().State
		events = append(events, "relaunch")
		mu.Unlock()
		return nil
	}
	s.nativeQuit = func() {
		record("quit")
		close(quitCalled)
	}

	start := time.Now()
	resp, body := postBridge(t, ep, http.MethodPost, "/v1/install-update")
	elapsed := time.Since(start)
	record("http-200")
	close(httpReturned)

	if resp.StatusCode != http.StatusOK || !strings.Contains(body, `"ok":true`) {
		t.Fatalf("install-update over bridge failed after %v: status=%d body=%s", elapsed, resp.StatusCode, body)
	}
	if elapsed >= 1500*time.Millisecond {
		t.Fatalf("install-update waited %v, expected immediate response without Shutdown deadlock", elapsed)
	}

	select {
	case <-quitCalled:
	case <-time.After(10 * time.Second):
		t.Fatal("timed out waiting for finishInstalledUpdate to quit")
	}

	if s.closeErr != nil {
		t.Fatalf("s.Close() returned error during update handoff: %v", s.closeErr)
	}
	if !s.allowQuit.Load() {
		t.Fatal("allowQuit must be true before nativeQuit")
	}

	mu.Lock()
	defer mu.Unlock()
	if relaunchTarget != "/Applications/Deepseek Harness.app" {
		t.Fatalf("relaunchTarget = %q", relaunchTarget)
	}
	if !closingAtLaunch || dshStateAtLaunch == "running" {
		t.Fatalf("relaunch ran before s.Close finished: closing=%v dshState=%q", closingAtLaunch, dshStateAtLaunch)
	}
	gotOrder := strings.Join(events, " -> ")
	wantOrder := "prepare -> apply -> http-200 -> relaunch -> quit"
	if gotOrder != wantOrder {
		t.Fatalf("lifecycle order = %q, want %q", gotOrder, wantOrder)
	}
}

func TestInstallUpdateApplyFailureKeepsServiceAndBridgeAlive(t *testing.T) {
	s, ep := startServiceWithRealBridge(t)

	quitCalled := make(chan struct{})
	failApply := true
	s.updatePrepare = func(context.Context) error { return nil }
	s.updateApply = func() (update.AppliedUpdate, error) {
		if failApply {
			return update.AppliedUpdate{}, errors.New("permission denied replacing bundle")
		}
		return update.AppliedUpdate{Target: "/tmp/app", Backup: "/tmp/app.old"}, nil
	}
	s.updateBeforeClose = func() {}
	s.updateRelaunch = func(update.AppliedUpdate) error { return nil }
	s.nativeQuit = func() { close(quitCalled) }

	resp, body := postBridge(t, ep, http.MethodPost, "/v1/install-update")
	if resp.StatusCode != http.StatusConflict || !strings.Contains(body, "permission denied replacing bundle") {
		t.Fatalf("expected 409 with real apply error, got status=%d body=%s", resp.StatusCode, body)
	}
	if s.closing.Load() || s.quitStarted.Load() || s.allowQuit.Load() {
		t.Fatalf("failed apply must not tear down desktop service: closing=%v quitStarted=%v allowQuit=%v",
			s.closing.Load(), s.quitStarted.Load(), s.allowQuit.Load())
	}
	if st := s.Status(); st.State != "running" {
		t.Fatalf("dsh must remain running after failed apply, got %+v", st)
	}
	// Bridge must still answer requests after a failed apply.
	pingResp, pingBody := postBridge(t, ep, http.MethodGet, "/v1/ping")
	if pingResp.StatusCode != http.StatusOK || !strings.Contains(pingBody, `"ok":true`) {
		t.Fatalf("bridge died after failed apply: status=%d body=%s", pingResp.StatusCode, pingBody)
	}

	// Retry after resolving the error must succeed cleanly.
	failApply = false
	resp, body = postBridge(t, ep, http.MethodPost, "/v1/install-update")
	if resp.StatusCode != http.StatusOK || !strings.Contains(body, `"ok":true`) {
		t.Fatalf("retry after failed apply did not succeed: status=%d body=%s", resp.StatusCode, body)
	}
	select {
	case <-quitCalled:
	case <-time.After(10 * time.Second):
		t.Fatal("retry did not finish handoff and quit")
	}
}

func TestInstallUpdateRejectsConcurrentPrepare(t *testing.T) {
	t.Setenv(desktopstate.StateDirEnv, t.TempDir())
	desktopstate.ResetCacheForTest()

	prepareStarted := make(chan struct{})
	releasePrepare := make(chan struct{})
	s := &Service{
		Manager: dsh.New(),
		updater: update.New(),
		updatePrepare: func(context.Context) error {
			close(prepareStarted)
			<-releasePrepare
			return errors.New("network error")
		},
		nativeQuit: func() {},
	}

	firstDone := make(chan error, 1)
	go func() { firstDone <- s.InstallUpdate() }()
	<-prepareStarted

	if err := s.InstallUpdate(); err == nil {
		t.Fatal("expected concurrent InstallUpdate to be rejected while first prepare is in flight")
	}
	close(releasePrepare)
	if err := <-firstDone; err == nil || !strings.Contains(err.Error(), "network error") {
		t.Fatalf("first InstallUpdate error = %v, want network error", err)
	}
	if s.updateInstalling.Load() {
		t.Fatal("updateInstalling lock leaked after failed prepare")
	}
}
