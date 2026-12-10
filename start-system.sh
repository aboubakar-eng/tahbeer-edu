#!/bin/bash
cd "$(dirname "$0")" || exit 1

# Disable Ctrl+Z (SIGTSTP) so the server cannot be accidentally frozen in the background
trap '' TSTP

export LANG=C.UTF-8
export LC_ALL=C.UTF-8
export NODE_ENV=production
export NODE_NO_WARNINGS=1

echo "=============================================================="
echo "          TAHBEER QURANIC SYSTEM - SERVER LAUNCHER            "
echo "=============================================================="
echo ""

# 1. Clean up any stuck or suspended processes on ports 3000 & 24678
echo "[1/4] Checking and cleaning ports (3000, 24678)..."
if command -v fuser >/dev/null 2>&1; then
    fuser -k 3000/tcp >/dev/null 2>&1 || true
    fuser -k 24678/tcp >/dev/null 2>&1 || true
fi
if command -v lsof >/dev/null 2>&1; then
    lsof -ti:3000 | xargs -r kill -9 >/dev/null 2>&1 || true
    lsof -ti:24678 | xargs -r kill -9 >/dev/null 2>&1 || true
fi
pkill -9 -f "dist/server.cjs" >/dev/null 2>&1 || true
sleep 1

# 2. Ensure local firewall and Nginx/Avahi services allow LAN access & 100MB payloads (non-blocking)
if command -v sudo >/dev/null 2>&1; then
    sudo -n ufw allow 3000/tcp >/dev/null 2>&1 || true
    sudo -n ufw allow 80/tcp >/dev/null 2>&1 || true
    if [ -f "/etc/nginx/sites-available/tahbeer" ] && ! grep -q "client_max_body_size" "/etc/nginx/sites-available/tahbeer" 2>/dev/null; then
        sudo -n sed -i '/server_name/a \    client_max_body_size 100M;' /etc/nginx/sites-available/tahbeer >/dev/null 2>&1 || true
    fi
    sudo -n systemctl restart nginx >/dev/null 2>&1 || true
    sudo -n systemctl restart avahi-daemon >/dev/null 2>&1 || true
fi

# 3. Check dependencies and production build
if [ ! -d "node_modules" ] || [ ! -d "node_modules/vite-plugin-pwa" ]; then
    echo "[2/4] Installing required Node packages..."
    npm install --include=dev
else
    echo "[2/4] Node packages verified."
fi

if [ ! -f "dist/server.cjs" ] || [ ! -f "dist/index.html" ] || [ "server.ts" -nt "dist/server.cjs" ]; then
    echo "[3/4] Building production files (dist/server.cjs)..."
    npm run build
else
    echo "[3/4] Production build is up to date."
fi

# 4. Display detected LAN IP addresses
echo "[4/4] Detecting local network IP addresses..."
LAN_IPS=$(hostname -I 2>/dev/null || echo "")
if [ -n "$LAN_IPS" ]; then
    echo "--------------------------------------------------------------"
    echo "  AVAILABLE LAN IP ADDRESSES FOR DEVICES ON THIS ROUTER:"
    for ip in $LAN_IPS; do
        # Filter IPv4 addresses only
        if [[ "$ip" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
            echo "    * Direct Port 3000 : http://$ip:3000"
            echo "    * Standard Port 80 : http://$ip"
        fi
    done
    echo "--------------------------------------------------------------"
fi

echo ""
echo "[STARTING] Launching Tahbeer Local Server..."
echo ""

node "dist/server.cjs"