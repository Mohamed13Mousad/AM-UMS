@echo off
title AM-UMS
cd /d "%~dp0"

echo ========================================================
echo       Starting AM-UMS
echo ========================================================
echo.

where python >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo [*] Starting with Python...
    python run_app.py
    goto end
)

where py >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo [*] Starting with Py launcher...
    py run_app.py
    goto end
)

echo [!] Python is not detected in PATH.
echo [*] Falling back to PowerShell local server...
powershell -ExecutionPolicy Bypass -File "%~dp0serve.ps1"

:end
pause
