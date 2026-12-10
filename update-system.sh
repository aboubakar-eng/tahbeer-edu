#!/bin/bash
clear
echo "====================================================="
echo "   Tahbeer Quran Management System - Update          "
echo "====================================================="
echo ""

cd "$(dirname "$0")" || exit 1

# 1. Check Git
if ! command -v git &> /dev/null; then
    echo "[ERROR] git command not found!"
    echo "Please install Git to receive updates."
    exit 1
fi

# 2. Pull updates
echo "[1/3] Pulling latest updates from GitHub..."
git pull origin main
if [ $? -ne 0 ]; then
    echo "[ERROR] Failed to pull updates. Please check your internet connection."
    exit 1
fi

# 3. Install dependencies
echo ""
echo "[2/3] Checking and installing dependencies (npm install)..."
npm install --include=dev

# إعطاء صلاحيات التشغيل لأي حزم جديدة نزلت
chmod -R +x node_modules/.bin 2>/dev/null

# 4. Build
echo ""
echo "[3/3] Rebuilding application files (npm run build)..."
npm run build

if [ $? -ne 0 ]; then
    echo ""
    echo "[ERROR] Build failed! Please check the errors above."
    exit 1
fi

echo ""
echo "====================================================="
echo "     System updated successfully to latest version!  "
echo "====================================================="
echo "You can now start the system using start-system.sh"
echo ""
read -p "Press Enter to exit..."