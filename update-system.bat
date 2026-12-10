@echo off
cd /d "%~dp0"
title Tahbeer Quran Management System - Update
echo ===================================================
echo     Checking for latest updates and features...
echo ===================================================
echo.

:: 1. Check if Git is installed
where git >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Git is not installed on this computer!
    echo Please install Git to receive updates.
    echo.
    pause
    exit /b
)

:: 2. Pull updates from GitHub
echo [1/3] Pulling latest code updates from GitHub...
git pull origin main
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Failed to pull updates. Please check your internet connection.
    pause
    exit /b
)

:: 3. Install new dependencies if any
echo.
echo [2/3] Checking and installing dependencies (npm install)...
call npm install --include=dev
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install packages.
    pause
    exit /b
)

:: 4. Build project
echo.
echo [3/3] Rebuilding application files (npm run build)...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Build process failed.
    pause
    exit /b
)

echo.
echo ===================================================
echo     System updated successfully to the latest version!
echo ===================================================
echo You can now run the system using start-system.bat
echo.
pause