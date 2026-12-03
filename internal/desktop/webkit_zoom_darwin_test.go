//go:build wails && darwin

package desktop

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

// Exercise the actual Objective-C hook without opening a window. The fake window
// has no WebView, but exposes the same KVC duration property as Wails.
func TestNativeZoomPreservesAnimationDuration(t *testing.T) {
	clang, err := exec.LookPath("clang")
	if err != nil {
		t.Skip("clang unavailable")
	}
	source, err := os.ReadFile(repoFile(t, "internal", "desktop", "webkit_fps_darwin.go"))
	if err != nil {
		t.Fatal(err)
	}
	start := strings.Index(string(source), "#import <Cocoa/Cocoa.h>")
	end := strings.Index(string(source), "*/")
	if start < 0 || end <= start {
		t.Fatal("missing native WebView hooks")
	}
	harness := string(source[start:end]) + `
#include <stdio.h>

@interface DSHZoomTimingProbe : NSObject
@property NSTimeInterval zoomAnimationDuration;
@property NSUInteger driverCalls;
- (NSView *)contentView;
@end
@implementation DSHZoomTimingProbe
- (NSView *)contentView { return nil; }
@end

static void dshProbeStartDriver(id self, SEL cmd) {
	DSHZoomTimingProbe *probe = (DSHZoomTimingProbe *)self;
	probe.driverCalls++;
}

int main(void) {
	@autoreleasepool {
		DSHZoomTimingProbe *probe = [DSHZoomTimingProbe new];
		dshOrigStartZoomAnimationDriverIMP = (IMP)dshProbeStartDriver;
		// Include a normal duration, a longer system duration and one below the
		// former 0.18s cap. Repeated zoom/restore must preserve every value.
		double durations[] = {0.30, 0.50, 0.12, 0.30};
		for (NSUInteger i = 0; i < sizeof(durations) / sizeof(durations[0]); i++) {
			probe.zoomAnimationDuration = durations[i];
			dshSwizzledStartZoomAnimationDriver(probe, @selector(startZoomAnimationDriver));
			if (probe.zoomAnimationDuration != durations[i] || probe.driverCalls != i + 1) {
				fprintf(stderr, "zoom duration %.3f became %.3f; driver calls %lu\n",
				        durations[i], probe.zoomAnimationDuration, (unsigned long)probe.driverCalls);
				return 1;
			}
		}
	}
	return 0;
}
`
	binary := filepath.Join(t.TempDir(), "zoom-timing")
	cmd := exec.Command(clang, "-x", "objective-c", "-framework", "Cocoa", "-framework", "WebKit", "-o", binary, "-")
	cmd.Stdin = strings.NewReader(harness)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("compile native zoom timing probe: %v\n%s", err, out)
	}
	if out, err := exec.Command(binary).CombinedOutput(); err != nil {
		t.Fatalf("native zoom timing: %v\n%s", err, out)
	}
}

func TestNativeWebViewTeardownAndFootprintTracking(t *testing.T) {
	clang, err := exec.LookPath("clang")
	if err != nil {
		t.Skip("clang unavailable")
	}
	source, err := os.ReadFile(repoFile(t, "internal", "desktop", "webkit_fps_darwin.go"))
	if err != nil {
		t.Fatal(err)
	}
	start := strings.Index(string(source), "#import <Cocoa/Cocoa.h>")
	end := strings.Index(string(source), "*/")
	if start < 0 || end <= start {
		t.Fatal("missing native WebView hooks")
	}
	harness := string(source[start:end]) + `
#include <stdio.h>

int main(void) {
	@autoreleasepool {
		pid_t selfPid = getpid();
		atomic_store_explicit(&dshTrackedWebContentPid, selfPid, memory_order_relaxed);
		unsigned long long fp = dshMaxWebContentPhysFootprint(NULL);
		if (fp == 0) {
			fprintf(stderr, "expected non-zero phys_footprint for tracked pid %d\n", (int)selfPid);
			return 1;
		}
	}
	return 0;
}
`
	binary := filepath.Join(t.TempDir(), "webview-teardown-probe")
	cmd := exec.Command(clang, "-x", "objective-c", "-framework", "Cocoa", "-framework", "WebKit", "-o", binary, "-")
	cmd.Stdin = strings.NewReader(harness)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("compile native webview probe: %v\n%s", err, out)
	}
	if out, err := exec.Command(binary).CombinedOutput(); err != nil {
		t.Fatalf("native webview probe: %v\n%s", err, out)
	}
}

// 验证 dshTeardownWindowWebView / dshApplyWindowBackground / dshRefreshTrackedWebContentPid
// 均不会把未 retain 的裸 void* nsWindow 投递到 dispatch_async，避免窗口随后被 Wails
// [NSWindow close] 释放后在主队列触发 objc_msgSend Use-After-Free 闪退。
func TestNativeWindowHelpersNeverAsyncDispatchRawWindowPointer(t *testing.T) {
	source, err := os.ReadFile(repoFile(t, "internal", "desktop", "webkit_fps_darwin.go"))
	if err != nil {
		t.Fatal(err)
	}
	src := string(source)
	// 确保 C 侧涉及 nsWindow 的三个函数都不再使用 dispatch_async
	for _, fnName := range []string{
		"void dshApplyWindowBackground(",
		"void dshTeardownWindowWebView(",
		"void dshRefreshTrackedWebContentPid(",
		"unsigned long long dshMaxWebContentPhysFootprint(",
	} {
		idx := strings.Index(src, fnName)
		if idx < 0 {
			t.Fatalf("missing expected native function %q", fnName)
		}
		tail := src[idx:]
		end := strings.Index(tail, "\n}\n")
		if end < 0 {
			t.Fatalf("unterminated native function %q", fnName)
		}
		body := tail[:end]
		if strings.Contains(body, "dispatch_async") {
			t.Fatalf("%s must not use dispatch_async with an unretained void *nsWindow pointer", fnName)
		}
	}

	clang, err := exec.LookPath("clang")
	if err != nil {
		t.Skip("clang unavailable")
	}
	start := strings.Index(src, "#import <Cocoa/Cocoa.h>")
	end := strings.Index(src, "*/")
	if start < 0 || end <= start {
		t.Fatal("missing native WebView hooks")
	}
	harness := src[start:end] + `
#include <pthread.h>
#include <stdio.h>

static _Atomic(int) gProbeDeallocated = 0;
static _Atomic(int) gProbeContentViewCalls = 0;
static _Atomic(int) gProbeSawDeallocated = 0;

@interface DSHTeardownLifetimeProbe : NSObject
- (NSView *)contentView;
@end

@implementation DSHTeardownLifetimeProbe
- (NSView *)contentView {
	if (atomic_load(&gProbeDeallocated) != 0) {
		atomic_store(&gProbeSawDeallocated, 1);
	}
	atomic_fetch_add(&gProbeContentViewCalls, 1);
	return nil;
}
- (void)dealloc {
	atomic_store(&gProbeDeallocated, 1);
	[super dealloc];
}
@end

static void *workerThread(void *arg) {
	DSHTeardownLifetimeProbe *probe = (DSHTeardownLifetimeProbe *)arg;
	dshTeardownWindowWebView((void *)probe);
	// 模拟紧随其后的 [NSWindow close] 立即释放对象：如果 teardown 是异步的，
	// release 之后主队列块才会访问对象并命中 gProbeSawDeallocated 或直接 SIGSEGV。
	[probe release];
	dispatch_async(dispatch_get_main_queue(), ^{
		CFRunLoopStop(CFRunLoopGetMain());
	});
	return NULL;
}

int main(void) {
	@autoreleasepool {
		DSHTeardownLifetimeProbe *probe = [DSHTeardownLifetimeProbe new];
		pthread_t tid;
		if (pthread_create(&tid, NULL, workerThread, (void *)probe) != 0) {
			fprintf(stderr, "pthread_create failed\n");
			return 1;
		}
		CFRunLoopRun();
		pthread_join(tid, NULL);
		if (atomic_load(&gProbeContentViewCalls) != 1) {
			fprintf(stderr, "expected 1 synchronous contentView call, got %d\n", atomic_load(&gProbeContentViewCalls));
			return 1;
		}
		if (atomic_load(&gProbeSawDeallocated) != 0) {
			fprintf(stderr, "teardown accessed object after dealloc\n");
			return 1;
		}
	}
	return 0;
}
`
	binary := filepath.Join(t.TempDir(), "webview-teardown-sync-probe")
	cmd := exec.Command(clang, "-x", "objective-c", "-framework", "Cocoa", "-framework", "WebKit", "-o", binary, "-")
	cmd.Stdin = strings.NewReader(harness)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("compile native teardown sync probe: %v\n%s", err, out)
	}
	if out, err := exec.Command(binary).CombinedOutput(); err != nil {
		t.Fatalf("native teardown sync probe failed: %v\n%s", err, out)
	}
}
