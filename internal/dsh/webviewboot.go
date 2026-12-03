package dsh

import (
	"bytes"
	"deepseek-harness-desktop/internal/i18n"
	"embed"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
)

const webviewBootDirName = "webview-boot"

//go:embed webviewboot/cordis.patch.yml webviewboot/index.js webviewboot/package.json
var webviewBootFiles embed.FS

// writeOverlayFileIfChanged 仅在目标文件不存在或内容不一致时才覆写，
// 避免每次冷启动都刷新 overlay 文件的 mtime，破坏 Node 编译缓存与客户端模块哈希复用。
func writeOverlayFileIfChanged(path string, data []byte, perm os.FileMode) error {
	if existing, err := os.ReadFile(path); err == nil && bytes.Equal(existing, data) {
		if runtime.GOOS != "windows" {
			if info, statErr := os.Stat(path); statErr == nil && info.Mode().Perm() != perm {
				if err := os.Chmod(path, perm); err != nil {
					return err
				}
			}
		}
		return nil
	}
	return os.WriteFile(path, data, perm)
}

func writeWebviewBootOverlay(desktopDir string) (string, error) {
	dir := filepath.Join(desktopDir, webviewBootDirName)
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return "", fmt.Errorf("%s: %w", i18n.TActive("err.webviewboot_mkdir"), err)
	}
	for _, name := range []string{"cordis.patch.yml", "index.js", "package.json"} {
		data, err := webviewBootFiles.ReadFile("webviewboot/" + name)
		if err != nil {
			return "", fmt.Errorf("%s: %w", i18n.TActive("err.webviewboot_read", name), err)
		}
		path := filepath.Join(dir, name)
		if err := writeOverlayFileIfChanged(path, data, 0o600); err != nil {
			return "", fmt.Errorf("%s: %w", i18n.TActive("err.webviewboot_write", name), err)
		}
	}
	return filepath.Join(dir, "cordis.patch.yml"), nil
}

func webCLIArgs(patches []string, port int) []string {
	args := []string{"web"}
	for _, patch := range patches {
		if patch == "" {
			continue
		}
		args = append(args, "--patch", patch)
	}
	return append(args, "--host", "127.0.0.1", "--port", strconv.Itoa(port), "--no-open")
}

func isWebSubcommand(args []string) bool {
	skipValue := false
	for _, arg := range args {
		if skipValue {
			skipValue = false
			continue
		}
		if arg == "--patch" {
			skipValue = true
			continue
		}
		if arg == "web" {
			return true
		}
	}
	return false
}
