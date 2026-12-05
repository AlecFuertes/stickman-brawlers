@echo off
title Stickman Rivals Launcher
set "URL=https://alecfuertes.github.io/stickman-brawlers/"

:: If running locally on dev PC with localhost:8000 active, use local preview server
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:8000/' -TimeoutSec 1 -UseBasicParsing; exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
    set "URL=http://localhost:8000/"
)

:: Launch Stickman Rivals in a dedicated standalone desktop game window (no browser tabs/address bar)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%URL%" --window-size=1280,800
    exit /b
)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%URL%" --window-size=1280,800
    exit /b
)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%URL%" --window-size=1280,800
    exit /b
)
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
    start "" "%LocalAppData%\Google\Chrome\Application\chrome.exe" --app="%URL%" --window-size=1280,800
    exit /b
)

:: Fallback to default browser
start "" "%URL%"
