package dsh

import (
	"fmt"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestPruneStaleNodeCompileCacheNow(t *testing.T) {
	root := t.TempDir()
	now := time.Now()

	// Active version subdir with 12 files: 4 recent (<24h), 8 old (>24h).
	// With maxFiles=8, keepFiles=5: should delete 7 oldest old files (leaving 4 recent + 1 newest old = 5).
	activeDir := filepath.Join(root, "v26.8.2-arm64-active")
	if err := os.MkdirAll(activeDir, 0o700); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 8; i++ {
		p := filepath.Join(activeDir, fmt.Sprintf("old-%02d", i))
		if err := os.WriteFile(p, []byte("old"), 0o600); err != nil {
			t.Fatal(err)
		}
		ts := now.Add(-time.Duration(10-i) * 24 * time.Hour)
		if err := os.Chtimes(p, ts, ts); err != nil {
			t.Fatal(err)
		}
	}
	for i := 0; i < 4; i++ {
		p := filepath.Join(activeDir, fmt.Sprintf("recent-%02d", i))
		if err := os.WriteFile(p, []byte("new"), 0o600); err != nil {
			t.Fatal(err)
		}
		ts := now.Add(-time.Duration(i+1) * time.Hour)
		if err := os.Chtimes(p, ts, ts); err != nil {
			t.Fatal(err)
		}
	}

	// Ancient version subdir untouched for 45 days should be removed entirely.
	ancientDir := filepath.Join(root, "v22.0.0-arm64-old")
	if err := os.MkdirAll(ancientDir, 0o700); err != nil {
		t.Fatal(err)
	}
	ancientFile := filepath.Join(ancientDir, "deadbeef")
	if err := os.WriteFile(ancientFile, []byte("x"), 0o600); err != nil {
		t.Fatal(err)
	}
	ancientTime := now.Add(-45 * 24 * time.Hour)
	_ = os.Chtimes(ancientFile, ancientTime, ancientTime)
	_ = os.Chtimes(ancientDir, ancientTime, ancientTime)

	pruneStaleNodeCompileCacheNow(root, now, 8, 5)

	remaining, err := os.ReadDir(activeDir)
	if err != nil {
		t.Fatal(err)
	}
	if len(remaining) != 5 {
		t.Fatalf("remaining files = %d, want 5", len(remaining))
	}
	for i := 0; i < 4; i++ {
		if _, err := os.Stat(filepath.Join(activeDir, fmt.Sprintf("recent-%02d", i))); err != nil {
			t.Fatalf("recent file %d must be protected: %v", i, err)
		}
	}
	if _, err := os.Stat(filepath.Join(activeDir, "old-07")); err != nil {
		t.Fatalf("newest old file old-07 should be retained: %v", err)
	}
	if _, err := os.Stat(ancientDir); !os.IsNotExist(err) {
		t.Fatalf("ancient version dir should have been pruned, err=%v", err)
	}
}

func TestWriteOverlayFileIfChangedPreservesMtime(t *testing.T) {
	dir := t.TempDir()
	patch1, err := writeWebviewBootOverlay(dir)
	if err != nil {
		t.Fatal(err)
	}
	indexPath := filepath.Join(dir, webviewBootDirName, "index.js")
	past := time.Now().Add(-2 * time.Hour).Truncate(time.Second)
	if err := os.Chtimes(indexPath, past, past); err != nil {
		t.Fatal(err)
	}
	patch2, err := writeWebviewBootOverlay(dir)
	if err != nil || patch2 != patch1 {
		t.Fatalf("second write failed: patch=%q err=%v", patch2, err)
	}
	info, err := os.Stat(indexPath)
	if err != nil {
		t.Fatal(err)
	}
	if !info.ModTime().Equal(past) {
		t.Fatalf("unchanged overlay mtime was bumped: got %v, want %v", info.ModTime(), past)
	}
}
