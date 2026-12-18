@echo off
title Al Ahly Momkn UAT — PostgreSQL Setup
echo =====================================================
echo  AL AHLY MOMKN UAT — POSTGRESQL SETUP
echo =====================================================
powershell -ExecutionPolicy Bypass -File "%~dp0start_postgres.ps1"
pause
