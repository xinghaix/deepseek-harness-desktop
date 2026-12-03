package dsh

import (
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

const (
	compileCachePruneDelay    = 15 * time.Second
	compileCacheMaxFiles      = 1500
	compileCacheKeepFiles     = 1000
	compileCacheProtectRecent = 24 * time.Hour
	compileCacheSubdirMaxAge  = 30 * 24 * time.Hour
)

var compileCachePruneMu sync.Mutex

// pruneStaleNodeCompileCache 在冷启动完成后的空闲期异步裁剪膨胀的 Node 编译缓存目录，
// 避免历史版本目录或子进程泄漏产生的上万个旧缓存文件持续拖慢目录查找。
func pruneStaleNodeCompileCache(cacheRoot string) {
	if strings.TrimSpace(cacheRoot) == "" {
		return
	}
	timer := time.NewTimer(compileCachePruneDelay)
	defer timer.Stop()
	<-timer.C
	pruneStaleNodeCompileCacheNow(cacheRoot, time.Now(), compileCacheMaxFiles, compileCacheKeepFiles)
}

type compileCacheEntry struct {
	path    string
	modTime time.Time
}

func pruneStaleNodeCompileCacheNow(cacheRoot string, now time.Time, maxFiles, keepFiles int) {
	if strings.TrimSpace(cacheRoot) == "" || maxFiles <= 0 || keepFiles < 0 || keepFiles > maxFiles {
		return
	}
	if !compileCachePruneMu.TryLock() {
		return
	}
	defer compileCachePruneMu.Unlock()

	rootInfo, err := os.Lstat(cacheRoot)
	if err != nil || !rootInfo.IsDir() || rootInfo.Mode()&os.ModeSymlink != 0 {
		return
	}
	subdirs, err := os.ReadDir(cacheRoot)
	if err != nil {
		return
	}
	protectCutoff := now.Add(-compileCacheProtectRecent)
	staleDirCutoff := now.Add(-compileCacheSubdirMaxAge)

	for _, sub := range subdirs {
		if !sub.IsDir() || sub.Type()&os.ModeSymlink != 0 {
			continue
		}
		subPath := filepath.Join(cacheRoot, sub.Name())
		entries, err := os.ReadDir(subPath)
		if err != nil {
			continue
		}
		if len(entries) == 0 {
			if info, statErr := sub.Info(); statErr == nil && info.ModTime().Before(staleDirCutoff) {
				_ = os.Remove(subPath)
			}
			continue
		}
		if len(entries) <= maxFiles {
			// 小目录仅检查是否全部文件均已超过 30 天未动（旧 Node 版本遗留目录）
			if info, statErr := sub.Info(); statErr == nil && info.ModTime().Before(staleDirCutoff) {
				allStale := true
				for _, e := range entries {
					ei, infoErr := e.Info()
					if infoErr != nil || !ei.ModTime().Before(staleDirCutoff) {
						allStale = false
						break
					}
				}
				if allStale {
					_ = os.RemoveAll(subPath)
				}
			}
			continue
		}

		totalRegular := 0
		var removable []compileCacheEntry
		for _, e := range entries {
			if e.IsDir() || e.Type()&os.ModeSymlink != 0 {
				continue
			}
			info, infoErr := e.Info()
			if infoErr != nil || !info.Mode().IsRegular() {
				continue
			}
			totalRegular++
			if info.ModTime().Before(protectCutoff) {
				removable = append(removable, compileCacheEntry{
					path:    filepath.Join(subPath, e.Name()),
					modTime: info.ModTime(),
				})
			}
		}
		if totalRegular <= maxFiles || len(removable) == 0 {
			continue
		}
		sort.Slice(removable, func(i, j int) bool {
			return removable[i].modTime.Before(removable[j].modTime)
		})
		toRemove := totalRegular - keepFiles
		if toRemove > len(removable) {
			toRemove = len(removable)
		}
		for i := 0; i < toRemove; i++ {
			_ = os.Remove(removable[i].path)
		}
	}
}
