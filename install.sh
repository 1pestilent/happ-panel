#!/bin/sh
set -eu

# Pinned package versions. Override with environment variables if needed.
VLESSIA_VERSION="${VLESSIA_VERSION:-2.0.0}"
VLESSIA_RELEASE="${VLESSIA_RELEASE:-1}"
VLESSIA_TAG="${VLESSIA_TAG:-v$VLESSIA_VERSION}"
HAPP_VERSION="${HAPP_VERSION:-v1.0.0}"
HAPP_OPENWRT="${HAPP_OPENWRT:-25.12.6}"
REHOMEPROXY_TAG="${REHOMEPROXY_TAG:-2026.06.29-r1}"
SBX_TAG="${SBX_TAG:-v1.14.9-extended-2.7.5}"
SBX_VERSION="${SBX_VERSION:-1.14.9-extended-2.7.5}"
DRY_RUN="${DRY_RUN:-0}"

usage() {
	cat <<'EOF'
Usage: install.sh [--dry-run]

Installs Vlessia with its dependencies on OpenWrt 25.12.x.
Requires root and internet access.

Environment overrides:
  VLESSIA_VERSION, VLESSIA_RELEASE, VLESSIA_TAG
  HAPP_VERSION, HAPP_OPENWRT
  REHOMEPROXY_TAG
  SBX_TAG, SBX_VERSION
  VLESSIA_APK=/path/to/vlessia.apk
EOF
}

die() {
	echo "ERROR: $*" >&2
	exit 1
}

for arg in "$@"; do
	case "$arg" in
		--dry-run) DRY_RUN=1 ;;
		-h|--help) usage; exit 0 ;;
		*) die "Unknown argument: $arg" ;;
	esac
done

[ "$(id -u)" = "0" ] || die "Run as root."
command -v apk >/dev/null 2>&1 || die "OpenWrt 25.12+ with apk is required."
[ -f /etc/openwrt_release ] || die "Cannot detect OpenWrt version."

# shellcheck disable=SC1091
. /etc/openwrt_release
REL="${DISTRIB_RELEASE:-}"
case "$REL" in
	25.12.*) ;;
	*) die "Unsupported OpenWrt version '$REL'. Need 25.12.x." ;;
esac

ARCH="${DISTRIB_ARCH:-}"
if [ -z "$ARCH" ]; then
	ARCH="$(apk --print-arch 2>/dev/null || true)"
fi
[ -n "$ARCH" ] || die "Cannot detect package architecture."
if [ "$REL" != "25.12.6" ]; then
	echo "WARNING: packages are pinned for OpenWrt 25.12.6; current release is $REL."
fi
echo "OpenWrt $REL, architecture $ARCH"

echo "Updating package index..."
apk update
echo "Installing download prerequisites..."
apk add ca-bundle curl >/dev/null

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

fetch() {
	url="$1"
	out="$2"
	echo "Downloading ${out##*/}..."
	curl -fsSL --connect-timeout 20 --max-time 600 --retry 2 -o "$out" "$url" \
		|| die "Failed to download $url"
}

HAPP_URL="https://github.com/zavitax/happ-openwrt/releases/download/${HAPP_VERSION}/happ-openwrt-${HAPP_VERSION}-openwrt-${HAPP_OPENWRT}-${ARCH}.tar.gz"
REHOMEPROXY_URL="https://github.com/1andrevich/homeproxy-hiddify/releases/download/${REHOMEPROXY_TAG}/luci-app-re-homeproxy_${REHOMEPROXY_TAG}_all.apk"
SBX_URL="https://github.com/shtorm-7/sing-box-extended/releases/download/${SBX_TAG}/sing-box-extended_${SBX_VERSION}_openwrt_${ARCH}.apk"
VLESSIA_URL="https://github.com/1pestilent/vlessia/releases/download/${VLESSIA_TAG}/vlessia-${VLESSIA_VERSION}-r${VLESSIA_RELEASE}.apk"

fetch "$HAPP_URL" "$TMP/happ.tar.gz"
mkdir -p "$TMP/happ"
tar -xzf "$TMP/happ.tar.gz" -C "$TMP/happ"
if [ -f "$TMP/happ/SHA256SUMS.txt" ]; then
	(cd "$TMP/happ" && sha256sum -c SHA256SUMS.txt) || die "HAPP bundle checksum mismatch."
fi

fetch "$REHOMEPROXY_URL" "$TMP/rehomeproxy.apk"
fetch "$SBX_URL" "$TMP/sing-box-extended.apk"
if [ -n "${VLESSIA_APK:-}" ]; then
	[ -f "$VLESSIA_APK" ] || die "VLESSIA_APK not found: $VLESSIA_APK"
	cp "$VLESSIA_APK" "$TMP/vlessia.apk"
else
	fetch "$VLESSIA_URL" "$TMP/vlessia.apk"
fi

set -- "$TMP"/happ/*.apk "$TMP/rehomeproxy.apk" "$TMP/sing-box-extended.apk" "$TMP/vlessia.apk"

if [ "$DRY_RUN" = "1" ]; then
	echo "Dry run: checking package resolution..."
	apk add --simulate --allow-untrusted "$@"
	echo "Dry run: packages downloaded, verified and resolvable; installation skipped."
	exit 0
fi

echo "Installing Vlessia and dependencies..."
apk add --allow-untrusted "$@"

if [ -x /usr/share/happ-proxy/install-hpwnr ]; then
	echo "Installing hpwnr..."
	/usr/share/happ-proxy/install-hpwnr || die "Failed to install hpwnr."
else
	echo "WARNING: /usr/share/happ-proxy/install-hpwnr not found; install hpwnr manually."
fi

if [ -x /etc/init.d/happ-proxy ]; then
	/etc/init.d/happ-proxy enable >/dev/null 2>&1 || true
	/etc/init.d/happ-proxy restart >/dev/null 2>&1 || true
fi

[ -x /root/vlessia-apply.sh ] || die "/root/vlessia-apply.sh not found."
echo "Applying Vlessia configuration..."
/root/vlessia-apply.sh

LAN_IP="$(uci -q get network.lan.ipaddr 2>/dev/null || true)"
LAN_IP="${LAN_IP%%/*}"
[ -n "$LAN_IP" ] || LAN_IP="192.168.2.1"

echo
echo "Vlessia installed."
echo "Panel: http://${LAN_IP}/vlessia/"
echo "LuCI:  http://${LAN_IP}/"
