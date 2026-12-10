#!/bin/bash
cd "$(dirname "$0")" || exit 1

# Disable Ctrl+Z (SIGTSTP) so the tunnel cannot be accidentally frozen in the background
trap '' TSTP

export LANG=C.UTF-8
export LC_ALL=C.UTF-8

echo "=============================================================="
echo "          TAHBEER SYSTEM - CLOUDFLARE TUNNEL (LINUX)          "
echo "                    https://tahbeerapp.com                    "
echo "=============================================================="
echo ""

# 1. Close any existing cloudflared processes to prevent conflicts (Error 524 / duplicate connectors)
echo "[1/3] Cleaning up any existing tunnel processes..."
pkill -9 -x cloudflared >/dev/null 2>&1 || true
killall -9 cloudflared >/dev/null 2>&1 || true
sleep 1

# 2. Locate or auto-download cloudflared binary for Linux if not installed
CLOUDFLARED_BIN=""
if command -v cloudflared >/dev/null 2>&1; then
    CLOUDFLARED_BIN="cloudflared"
elif [ -x "./cloudflared" ]; then
    CLOUDFLARED_BIN="./cloudflared"
else
    echo "[2/3] cloudflared not found. Downloading official Linux binary..."
    ARCH=$(uname -m)
    CF_ARCH="amd64"
    if [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
        CF_ARCH="arm64"
    elif [ "$ARCH" = "armv7l" ] || [ "$ARCH" = "armhf" ]; then
        CF_ARCH="arm"
    fi
    CF_URL="https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${CF_ARCH}"
    if command -v curl >/dev/null 2>&1; then
        curl -fsSL "$CF_URL" -o ./cloudflared
    elif command -v wget >/dev/null 2>&1; then
        wget -q "$CF_URL" -O ./cloudflared
    fi
    if [ -f "./cloudflared" ]; then
        chmod +x ./cloudflared
        CLOUDFLARED_BIN="./cloudflared"
        echo "[2/3] cloudflared downloaded successfully."
    else
        echo "[ERROR] Could not find or download cloudflared. Please check your internet connection."
        read -r -p "Press Enter to exit..."
        exit 1
    fi
fi

echo "[2/3] Using binary: $CLOUDFLARED_BIN"

# 3. Start the tunnel using HTTP/2 protocol
echo "[3/3] Connecting to Cloudflare servers (HTTP/2)..."
echo "      Public Domain : https://tahbeerapp.com"
echo "      Protection    : Ctrl+Z freeze is disabled. Press Ctrl+C to stop."
echo "      (Keep this window open while you want the website online)"
echo "=============================================================="
echo ""

"$CLOUDFLARED_BIN" tunnel --protocol http2 run --token eyJhIjoiNzNlNDNmZTk3MjBlODZkM2ViZmEwMDQ4YThjYTY2YzEiLCJ0IjoiMTVkNTk4N2QtMDEyNS00YTFjLTgyODEtNjQ2OWU5ZmEzZjZjIiwicyI6InpabHgyUkNnMk9MaGEvaXpYd2pzaTcyeEZndjRlK2hzV3ppeU9KWE5Ea2c9In0=

echo ""
echo "[WARNING] Tunnel connection stopped!"
read -r -p "Press Enter to close..."
