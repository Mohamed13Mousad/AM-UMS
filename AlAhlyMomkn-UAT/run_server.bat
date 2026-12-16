@echo off
title Al Ahly Momkn UAT Server
cd /d "%~dp0"
echo Starting Al Ahly Momkn UAT Server on port 8787...
powershell -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
pause
