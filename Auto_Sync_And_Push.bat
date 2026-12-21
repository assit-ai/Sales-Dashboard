@echo off
setlocal
cd /d "%~dp0"

echo [%DATE% %TIME%] Running Poloxy Delivery Note Sync...
python poloxy_auto_sync.py --once
if %errorlevel% neq 0 (
    echo [ERROR] Poloxy sync failed. Skipping git push.
    exit /b 1
)

git status --porcelain data/poloxy_live_state.json js/poloxyLiveData.js | findstr . >nul
if %errorlevel% equ 0 (
    echo Pushing updated Poloxy live data to GitHub (Vercel will auto-redeploy)...
    git add data/poloxy_live_state.json js/poloxyLiveData.js
    git commit -m "chore(sync): office poloxy auto-sync"
    git push
    echo [OK] Pushed live data to GitHub/Vercel.
) else (
    echo [OK] No new Poloxy changes to push.
)
