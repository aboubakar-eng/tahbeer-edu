@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

title Tahbeer Quranic System - Local Server

set NODE_ENV=production
set NODE_NO_WARNINGS=1

echo ==============================================================
echo           TAHBEER QURANIC SYSTEM - SERVER LAUNCHER
echo ==============================================================
echo.

:: 1. Clean up any stuck process on port 3000
echo [1/3] Checking and freeing port 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: 2. Check node_modules
if not exist "node_modules" (
    echo [2/3] Installing required Node packages for the first time...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install packages. Please check your internet connection.
        pause
        exit /b
    )
) else (
    echo [2/3] Node packages verified.
)

:: 3. Check production build
if not exist "dist\server.cjs" (
    echo [3/3] Building production files...
    call npm run build
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to build the application.
        pause
        exit /b
    )
) else (
    echo [3/3] Production build verified.
)

echo.
echo [STARTING] Launching Tahbeer Local Server...
echo ==============================================================
echo.

node "dist\server.cjs"
pause