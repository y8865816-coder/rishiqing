@echo off
cd /d "%~dp0frontend"
title Rishiqing Frontend
echo ========================================
echo   Rishiqing Frontend
echo   http://localhost:5173
echo ========================================
echo.
call npm run dev
pause
