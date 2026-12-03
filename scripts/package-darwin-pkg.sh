#!/bin/sh
# Build a macOS Installer .pkg supporting both /Applications (all users)
# and ~/Applications (current user only).
set -eu

if [ $# -lt 2 ] || [ $# -gt 4 ]; then
	echo "usage: $0 <app-bundle> <output.pkg> [version] [goarch]" >&2
	exit 2
fi

host=$(uname -s 2>/dev/null || echo unknown)
if [ "$host" != Darwin ]; then
	echo "package-darwin-pkg: skip PKG on $host"
	exit 0
fi

app=$1
out=$2
version=${3:-}
goarch=${4:-}

if [ ! -d "$app" ]; then
	echo "package-darwin-pkg: missing app bundle: $app" >&2
	exit 1
fi

plist="$app/Contents/Info.plist"
if [ ! -f "$plist" ]; then
	echo "package-darwin-pkg: missing Info.plist: $plist" >&2
	exit 1
fi

if [ -z "$version" ]; then
	version=$(/usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "$plist" 2>/dev/null || echo "0.0.0")
fi

if [ -z "$goarch" ]; then
	case "$out" in
		*-arm64.pkg) goarch=arm64 ;;
		*-amd64.pkg) goarch=amd64 ;;
		*)
			case "$(uname -m)" in
				arm64|aarch64) goarch=arm64 ;;
				*) goarch=amd64 ;;
			esac
			;;
	esac
fi

case "$goarch" in
	arm64) host_arch=arm64 ;;
	amd64|x86_64) host_arch=x86_64 ;;
	*)
		echo "package-darwin-pkg: unsupported goarch: $goarch" >&2
		exit 1
		;;
esac

xml_escape() {
	printf '%s' "$1" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g' -e 's/"/\&quot;/g'
}

bundle_name="Deepseek Harness"
app_name="$bundle_name.app"
bundle_id="com.deepseek.harness.desktop"
escaped_version=$(xml_escape "$version")

staging=$(mktemp -d "${TMPDIR:-/tmp}/dsh-pkg.XXXXXX")
cleanup() {
	rm -rf "$staging"
}
trap cleanup EXIT

payload_root="$staging/root"
mkdir -p "$payload_root"
ditto "$app" "$payload_root/$app_name"

component_plist="$staging/components.plist"
cat > "$component_plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<array>
	<dict>
		<key>BundleHasStrictIdentifier</key>
		<true/>
		<key>BundleIsRelocatable</key>
		<false/>
		<key>BundleIsVersionChecked</key>
		<false/>
		<key>BundleOverwriteAction</key>
		<string>upgrade</string>
		<key>RootRelativeBundlePath</key>
		<string>$app_name</string>
	</dict>
</array>
</plist>
EOF

component_pkg="$staging/component.pkg"
pkgbuild \
	--root "$payload_root" \
	--component-plist "$component_plist" \
	--identifier "$bundle_id" \
	--version "$version" \
	--install-location "/Applications" \
	"$component_pkg" >/dev/null

distribution_xml="$staging/distribution.xml"
cat > "$distribution_xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<installer-gui-script minSpecVersion="2">
    <title>$bundle_name</title>
    <organization>com.deepseek.harness</organization>
    <domains enable_anywhere="false" enable_currentUserHome="true" enable_localSystem="true"/>
    <options customize="never" require-scripts="false" hostArchitectures="$host_arch"/>
    <volume-check>
        <allowed-os-versions>
            <os-version min="11.0"/>
        </allowed-os-versions>
    </volume-check>
    <choices-outline>
        <line choice="default">
            <line choice="$bundle_id"/>
        </line>
    </choices-outline>
    <choice id="default"/>
    <choice id="$bundle_id" visible="false">
        <pkg-ref id="$bundle_id"/>
    </choice>
    <pkg-ref id="$bundle_id" version="$escaped_version" onConclusion="none">component.pkg</pkg-ref>
</installer-gui-script>
EOF

rm -f "$out"
mkdir -p "$(dirname "$out")"

installer_identity=${DSH_DARWIN_INSTALLER_SIGN_IDENTITY:-}
if [ -n "$installer_identity" ] && [ "$installer_identity" != "-" ]; then
	productbuild \
		--distribution "$distribution_xml" \
		--package-path "$staging" \
		--sign "$installer_identity" \
		--timestamp \
		"$out" >/dev/null
else
	productbuild \
		--distribution "$distribution_xml" \
		--package-path "$staging" \
		"$out" >/dev/null
fi

echo "wrote $out"
