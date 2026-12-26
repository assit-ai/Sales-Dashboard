@echo off
title Paragon Agro Ltd. - Sales Operations Dashboard
color 0B
cd /d "%~dp0"

echo =====================================================================
echo    PARAGON AGRO LIMITED - SALES OPERATIONS DASHBOARD
echo    Weekly-Report-Aligned MTD + Poloxy ERP Live Auto-Sync
echo =====================================================================
echo.

set "PY_EXE="

if exist "%~dp0runtime\python.exe" set "PY_EXE=%~dp0runtime\python.exe"
if not defined PY_EXE if exist "%~dp0..\Production & Store Plan\runtime\python.exe" set "PY_EXE=%~dp0..\Production & Store Plan\runtime\python.exe"
if not defined PY_EXE (
    for /f "delims=" %%P in ('where python 2^>nul') do (
        if not defined PY_EXE set "PY_EXE=%%P"
    )
)

if not defined PY_EXE (
    echo [ERROR] Python runtime not found!
    echo Please install Python 3 or keep the shared "Production & Store Plan\runtime" folder.
    pause
    exit /b 1
)

echo [OK] Python Runtime : "%PY_EXE%"

set "LOCAL_IP=127.0.0.1"
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.InterfaceAlias -notlike '*vEthernet*' } | Select-Object -First 1 -ExpandProperty IPAddress)" 2^>nul`) do (
    if not "%%I"=="" set "LOCAL_IP=%%I"
)

echo.
echo   PC Browser URL     : http://127.0.0.1:8088
echo   Mobile / Wi-Fi URL : http://%LOCAL_IP%:8088
echo   Poloxy Auto-Sync   : Active (Default MTD + Custom Date Range)
echo =====================================================================
echo.
echo Starting server and opening browser... Keep this window open.
echo.

start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://127.0.0.1:8088"
"%PY_EXE%" -B "%~dp0server_app.py"
if errorlevel 1 (
    echo.
    echo [ERROR] Dashboard server stopped with an error.
)
pause
