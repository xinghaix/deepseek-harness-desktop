"""Exercise real packaging without external plugins or native build tools."""
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]


class BuildPackagingTest(unittest.TestCase):
    def test_packaging_without_external_plugins(self):
        for target in ("darwin", "linux", "windows"):
            for arch in ("amd64", "arm64"):
                with self.subTest(target=target, arch=arch), tempfile.TemporaryDirectory() as tmp:
                    root = Path(tmp)
                    (root / "scripts").mkdir()
                    (root / "assets/update").mkdir(parents=True)
                    (root / "assets/darwin").mkdir(parents=True)
                    for name in ("build.sh", "stamp-plist-version.py"):
                        shutil.copyfile(ROOT / "scripts" / name, root / "scripts" / name)
                    shutil.copyfile(ROOT / "assets/update/release-public-key.hex",
                                    root / "assets/update/release-public-key.hex")
                    for name in ("Info.plist", "icons.icns"):
                        shutil.copyfile(ROOT / "assets/darwin" / name, root / "assets/darwin" / name)
                    (root / "scripts/app-version.sh").write_text('echo "0.0.0-test"\n')
                    # Stub only compilation, signing and disk-image creation. Keep
                    # real mkdir/cp/chmod/plist stamping so missing inputs fail.
                    compiler = root / "go"
                    compiler.write_text(
                        '#!/bin/sh\nset -eu\n'
                        'while [ "$#" -gt 0 ]; do\n'
                        '  if [ "$1" = "-o" ]; then printf stub > "$2"; exit 0; fi\n'
                        '  shift\ndone\nexit 1\n'
                    )
                    compiler.chmod(0o755)
                    (root / "scripts/sign.sh").write_text('test -e "$1"\n')
                    (root / "scripts/package-darwin-pkg.sh").write_text(
                        'set -eu\ntest -d "$1"\nprintf stub > "$2"\n'
                    )
                    env = dict(os.environ, PATH=str(root) + os.pathsep + os.environ["PATH"],
                               GOOS=target, GOARCH=arch, DIST=str(root / "dist"))
                    env.pop("DSH_UPDATE_MANIFEST_PUBLIC_KEY", None)
                    result = subprocess.run(["sh", str(root / "scripts/build.sh")],
                                            env=env, capture_output=True, text=True)
                    self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
                    dist = root / "dist"
                    executable = "deepseek-harness-desktop" + (".exe" if target == "windows" else "")
                    self.assertTrue((dist / executable).is_file())
                    if target == "darwin":
                        contents = dist / "Deepseek Harness.app/Contents"
                        self.assertTrue((contents / "MacOS/Deepseek Harness").is_file())
                        self.assertTrue((contents / "Resources/icons.icns").is_file())
                        self.assertFalse((contents / "Resources/plugins").exists())
                        plist = (contents / "Info.plist").read_text()
                        self.assertIn("NSMicrophoneUsageDescription", plist)
                        self.assertTrue((dist / f"deepseek-harness-desktop-darwin-{arch}.pkg").is_file())
                        self.assertFalse((dist / f"deepseek-harness-desktop-darwin-{arch}.dmg").exists())

    @unittest.skipUnless(platform.system() == "Darwin", "macOS pkgbuild/productbuild required")
    def test_darwin_pkg_supports_system_and_user_applications(self):
        self.assertFalse((ROOT / "scripts/package-darwin-dmg.sh").exists())
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            bundle = root / "Deepseek Harness.app"
            (bundle / "Contents/MacOS").mkdir(parents=True)
            (bundle / "Contents/Resources").mkdir(parents=True)
            shutil.copyfile(ROOT / "assets/darwin/Info.plist", bundle / "Contents/Info.plist")
            shutil.copyfile(ROOT / "assets/darwin/icons.icns", bundle / "Contents/Resources/icons.icns")
            exe = bundle / "Contents/MacOS/Deepseek Harness"
            exe.write_text("#!/bin/sh\nexit 0\n")
            exe.chmod(0o755)
            out_pkg = root / "deepseek-harness-desktop-darwin-arm64.pkg"
            result = subprocess.run(
                ["sh", str(ROOT / "scripts/package-darwin-pkg.sh"), str(bundle), str(out_pkg), "0.2.3-test", "arm64"],
                capture_output=True,
                text=True,
            )
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertTrue(out_pkg.is_file())

            expanded = root / "expanded"
            expand = subprocess.run(
                ["pkgutil", "--expand", str(out_pkg), str(expanded)],
                capture_output=True,
                text=True,
            )
            self.assertEqual(expand.returncode, 0, expand.stdout + expand.stderr)

            dist_xml = ET.fromstring((expanded / "Distribution").read_text())
            domains = dist_xml.find("domains")
            self.assertIsNotNone(domains)
            self.assertEqual(domains.attrib.get("enable_localSystem"), "true")
            self.assertEqual(domains.attrib.get("enable_currentUserHome"), "true")
            self.assertEqual(domains.attrib.get("enable_anywhere"), "false")
            options = dist_xml.find("options")
            self.assertIsNotNone(options)
            self.assertEqual(options.attrib.get("hostArchitectures"), "arm64")

            pkg_info = ET.fromstring((expanded / "component.pkg/PackageInfo").read_text())
            self.assertEqual(pkg_info.attrib.get("relocatable"), "false")
            self.assertEqual(pkg_info.attrib.get("install-location"), "/Applications")
            self.assertEqual(pkg_info.attrib.get("identifier"), "com.deepseek.harness.desktop")

            dominfo = subprocess.run(
                ["installer", "-pkg", str(out_pkg), "-dominfo"],
                capture_output=True,
                text=True,
            )
            self.assertEqual(dominfo.returncode, 0, dominfo.stdout + dominfo.stderr)
            domains_out = set(dominfo.stdout.splitlines())
            self.assertIn("LocalSystem", domains_out)
            self.assertIn("CurrentUserHomeDirectory", domains_out)


if __name__ == "__main__":
    unittest.main()
