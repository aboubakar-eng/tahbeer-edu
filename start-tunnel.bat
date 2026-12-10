@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

title Tahbeer Cloudflare Tunnel (tahbeerapp.com)

echo ========================================================
echo          Tahbeer System - Cloudflare Tunnel
echo               https://tahbeerapp.com
echo ========================================================
echo.

:: 1. Close any existing cloudflared processes to prevent conflicts (Error 524)
echo [1/2] Cleaning up any existing tunnel processes...
taskkill /f /im cloudflared.exe >nul 2>&1

:: 2. Start the tunnel using HTTP/2 protocol
echo [2/2] Connecting to Cloudflare servers (HTTP/2)...
echo (Keep this window open while you want the website online)
echo ========================================================
echo.

cloudflared tunnel --protocol http2 run --token eyJhIjoiNzNlNDNmZTk3MjBlODZkM2ViZmEwMDQ4YThjYTY2YzEiLCJ0IjoiMTVkNTk4N2QtMDEyNS00YTFjLTgyODEtNjQ2OWU5ZmEzZjZjIiwicyI6InpabHgyUkNnMk9MaGEvaXpYd2pzaTcyeEZndjRlK2hzV3ppeU9KWE5Ea2c9In0=

echo.
echo [WARNING] Tunnel connection stopped!
pause
