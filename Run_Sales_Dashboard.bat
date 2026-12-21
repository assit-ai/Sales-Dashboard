@echo off
setlocal EnableDelayedExpansion
title Paragon Sales Operations Dashboard (Local + Mobile Wi-Fi + Poloxy Auto-Sync)
color 0B
echo =====================================================================
echo    PARAGON AGRO LIMITED - SALES OPERATIONS DASHBOARD
echo    Standalone Web Portal + Mobile PWA + Poloxy 30m/60m Auto-Sync
echo =====================================================================
echo.

:: Prefer portable Python runtime (local or shared from Production & Store Plan), else system Python
set "PY_EXE="
if exist "%~dp0runtime\python.exe" (
    set "PY_EXE=%~dp0runtime\python.exe"
    echo [OK] Using Local Portable Python Runtime.
) else if exist "%~dp0..\Production & Store Plan\runtime\python.exe" (
    set "PY_EXE=%~dp0..\Production & Store Plan\runtime\python.exe"
    echo [OK] Using Paragon Shared Portable Python Runtime (Flask ready).
) else (
    where python >nul 2>nul
    if !errorlevel! equ 0 (
        set "PY_EXE=python"
        echo [OK] Using System Python.
    )
)

if "%PY_EXE%"=="" (
    echo [ERROR] Python not found!
    pause
    exit /b 1
)

:: Detect Local IPv4 Address for Mobile Access on same Wi-Fi/LAN
set "LOCAL_IP="
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /R /C:"IPv4 Address"') do (
    for /f "tokens=1" %%b in ("%%a") do (
        if not "%%b"=="127.0.0.1" (
            if "!LOCAL_IP!"=="" set "LOCAL_IP=%%b"
        )
    )
)

echo.
echo   PC Browser URL     : http://localhost:8088
if not "%LOCAL_IP%"=="" (
    echo   Mobile / Wi-Fi URL : http://%LOCAL_IP%:8088
) else (
    echo   Mobile / Wi-Fi URL : http://^<THIS-PC-IP^>:8088
)
echo   Poloxy Auto-Sync   : Every 30 minutes (change to 60m in top header)
echo =====================================================================
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8088"

cd /d "%~dp0"
"%PY_EXE%" server_app.py
pause
