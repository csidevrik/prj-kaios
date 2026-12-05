#!/usr/bin/env bash
# Reads WiFi data from the device via adb shell and writes data.json
# Run this before launching the app in WebIDE:
#   bash update.sh

set -euo pipefail

ADB="${HOME}/Android/Sdk/platform-tools/adb"
OUT="$(dirname "$0")/data.json"

echo "Reading device data..."

# ── IP address and MAC ───────────────────────────────────────────────────────
IP=$($ADB shell ip addr show wlan0 2>/dev/null \
  | grep 'inet ' | awk '{print $2}' | cut -d'/' -f1 | tr -d '[:space:]')

IPV6=$($ADB shell ip addr show wlan0 2>/dev/null \
  | grep 'inet6 ' | head -1 | awk '{print $2}' | cut -d'/' -f1 | tr -d '[:space:]')

MAC=$($ADB shell ip addr show wlan0 2>/dev/null \
  | grep 'link/ether' | awk '{print $2}' | tr -d '[:space:]')

# ── Gateway (first entry in ARP table = router) ──────────────────────────────
GATEWAY=$($ADB shell cat /proc/net/arp 2>/dev/null \
  | awk 'NR>1 && $1!="" {print $1}' | head -1 | tr -d '[:space:]')
[ -z "$GATEWAY" ] && GATEWAY="—"

# ── Gateway MAC ──────────────────────────────────────────────────────────────
GATEWAY_MAC=$($ADB shell cat /proc/net/arp 2>/dev/null \
  | awk -v gw="$GATEWAY" '$1==gw {print $4}' | head -1 | tr -d '[:space:]')

# ── Subnet mask from route metric ────────────────────────────────────────────
MASK_HEX=$($ADB shell cat /proc/net/route 2>/dev/null \
  | awk '$1=="wlan0" && $2!="00000000" {print $8}' | head -1 | tr -d '[:space:]')

if [ -n "$MASK_HEX" ] && [ ${#MASK_HEX} -eq 8 ]; then
  M1=$((16#${MASK_HEX:6:2}))
  M2=$((16#${MASK_HEX:4:2}))
  M3=$((16#${MASK_HEX:2:2}))
  M4=$((16#${MASK_HEX:0:2}))
  MASK="${M1}.${M2}.${M3}.${M4}"
else
  MASK="—"
fi

# ── Interface state ──────────────────────────────────────────────────────────
STATE=$($ADB shell ip addr show wlan0 2>/dev/null \
  | grep -o 'state [A-Z]*' | awk '{print $2}' | tr -d '[:space:]')

# ── Timestamp ────────────────────────────────────────────────────────────────
TS=$(date '+%Y-%m-%dT%H:%M:%S')

# ── Write JSON ───────────────────────────────────────────────────────────────
cat > "$OUT" <<EOF
{
  "timestamp": "${TS}",
  "interface": "wlan0",
  "state": "${STATE}",
  "ip": "${IP}",
  "ipv6": "${IPV6}",
  "mask": "${MASK}",
  "gateway": "${GATEWAY}",
  "gateway_mac": "${GATEWAY_MAC:-—}",
  "mac": "${MAC}",
  "ssid": "CONNECTED"
}
EOF

echo "Written to ${OUT}"
cat "$OUT"
