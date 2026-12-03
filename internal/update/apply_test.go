package update

import (
	"errors"
	"os"
	"path/filepath"
	"testing"

	"deepseek-harness-desktop/internal/desktopstate"
)

func TestRestorePathKeepsBackupIfTargetRenameFailsToComplete(t *testing.T) {
	dir := t.TempDir()
	target := filepath.Join(dir, "installed")
	backup := target + ".old"
	if err := os.WriteFile(target, []byte("new"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(backup, []byte("old"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := restorePath(target, backup, true); err != nil {
		t.Fatal(err)
	}
	got, err := os.ReadFile(target)
	if err != nil {
		t.Fatal(err)
	}
	if string(got) != "old" {
		t.Fatalf("restored content %q", got)
	}
	if _, err := os.Stat(backup); !os.IsNotExist(err) {
		t.Fatalf("backup remains after restore: %v", err)
	}
}

func TestReplaceFileRestoresBackupWhenApplyFails(t *testing.T) {
	dir := t.TempDir()
	dest := filepath.Join(dir, "installed")
	if err := os.WriteFile(dest, []byte("old"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := replaceFile(dest, filepath.Join(dir, "missing")); err == nil {
		t.Fatal("replaceFile unexpectedly succeeded")
	}
	got, err := os.ReadFile(dest)
	if err != nil {
		t.Fatal(err)
	}
	if string(got) != "old" {
		t.Fatalf("destination was not restored: %q", got)
	}
	if _, err := os.Stat(dest + ".old"); !os.IsNotExist(err) {
		t.Fatalf("backup remains after failed replace: %v", err)
	}
}

func TestAbortUncommittedTransactionClearsApplyingWhenTargetIntact(t *testing.T) {
	stateDir := t.TempDir()
	t.Setenv(desktopstate.StateDirEnv, stateDir)
	desktopstate.ResetCacheForTest()

	target := filepath.Join(t.TempDir(), "desktop")
	backup := target + ".old"
	if err := os.WriteFile(target, []byte("current"), 0o700); err != nil {
		t.Fatal(err)
	}
	tx, err := BeginTransaction(target, backup, "desktop.bin")
	if err != nil {
		t.Fatal(err)
	}
	if err := abortUncommittedTransaction(tx.ID); err != nil {
		t.Fatalf("abortUncommittedTransaction: %v", err)
	}
	if _, err := LoadTransaction(); !errors.Is(err, ErrNoTransaction) {
		t.Fatalf("expected cleared transaction, got: %v", err)
	}
	// A subsequent update must not be blocked by an orphaned applying record.
	if _, err := BeginTransaction(target, backup, "desktop.bin"); err != nil {
		t.Fatalf("subsequent BeginTransaction failed: %v", err)
	}
}

func TestAbortUncommittedTransactionRollsBackWhenBackupExists(t *testing.T) {
	stateDir := t.TempDir()
	t.Setenv(desktopstate.StateDirEnv, stateDir)
	desktopstate.ResetCacheForTest()

	target := filepath.Join(t.TempDir(), "desktop")
	backup := target + ".old"
	if err := os.WriteFile(target, []byte("partial"), 0o700); err != nil {
		t.Fatal(err)
	}
	tx, err := BeginTransaction(target, backup, "desktop.bin")
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(backup, []byte("original"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := abortUncommittedTransaction(tx.ID); err != nil {
		t.Fatalf("abortUncommittedTransaction with backup: %v", err)
	}
	got, err := os.ReadFile(target)
	if err != nil {
		t.Fatal(err)
	}
	if string(got) != "original" {
		t.Fatalf("restored content = %q, want original", got)
	}
	stored, err := LoadTransaction()
	if err != nil {
		t.Fatal(err)
	}
	if stored.Phase != TransactionRolledBack {
		t.Fatalf("transaction phase = %q, want %q", stored.Phase, TransactionRolledBack)
	}
}

func TestRollbackTransactionForIdentityRestoresReplacedTarget(t *testing.T) {
	stateDir := t.TempDir()
	t.Setenv(desktopstate.StateDirEnv, stateDir)
	desktopstate.ResetCacheForTest()

	dir := t.TempDir()
	target := filepath.Join(dir, "desktop")
	backup := target + ".old"
	if err := os.WriteFile(target, []byte("old"), 0o700); err != nil {
		t.Fatal(err)
	}
	identity := updateIdentity{Executable: target, Target: target, Backup: backup}
	if _, err := beginTransaction(identity.Target, identity.Backup, identity.Executable, "desktop.bin"); err != nil {
		t.Fatal(err)
	}
	if err := os.Rename(target, backup); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(target, []byte("new"), 0o700); err != nil {
		t.Fatal(err)
	}
	if _, err := UpdateTransactionPhase(TransactionReplaced); err != nil {
		t.Fatal(err)
	}
	if err := rollbackTransactionForIdentity(identity); err != nil {
		t.Fatalf("rollbackTransactionForIdentity: %v", err)
	}
	got, err := os.ReadFile(target)
	if err != nil {
		t.Fatal(err)
	}
	if string(got) != "old" {
		t.Fatalf("restored target = %q, want old", got)
	}
}
