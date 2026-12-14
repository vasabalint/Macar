@echo off
title Macar - Full-Stack Restaurant Operations & Analytics Platform
echo ========================================================
echo   MACAR - Full-Stack Platform (Express + SQLite + React)
echo   Team 11 - ADA University SITE - Fall 2026
echo ========================================================
echo.

:: Ensure node is in PATH if using Windows WinGet LTS
set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Packages\OpenJS.NodeJS.LTS_Microsoft.Winget.Source_8wekyb3d8bbwe\node-v24.20.0-win-x64;%PATH%"

echo Starting Backend Express + SQLite API on http://localhost:3000 ...
start "Macar Backend (:3000)" cmd /k "cd /d ""%~dp0backend"" && npm.cmd run dev"

timeout /t 2 /nobreak >nul

echo Starting Frontend Vite Server on http://localhost:5173 ...
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:5173"

cd /d "%~dp0frontend"
npm.cmd run dev

pause
