@echo off
title GLOBAL FINTECH - Backend Server
echo ==========================================
echo       GLOBAL FINTECH BACKEND
echo ==========================================
echo.
set "BACKEND_DIR=%~dp0backend"
if not exist "%BACKEND_DIR%\package.json" (
    set "BACKEND_DIR=%~dp0assets\backend"
)
if not exist "%BACKEND_DIR%\package.json" (
    echo ERROR: Cannot find backend package.json.
    echo Please check the backend folder location.
    pause
    exit /b 1
)
cd /d "%BACKEND_DIR%"
echo Backend folder found successfully.
echo.
echo Starting GLOBAL FINTECH...
echo.
call npm.cmd start
echo.
echo Backend process has stopped.
pause