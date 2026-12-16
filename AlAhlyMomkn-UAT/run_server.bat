@echo off
title AM-UMS Server
cd /d "%~dp0"
echo Starting AM-UMS Server on port 8787...
powershell -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
pause
