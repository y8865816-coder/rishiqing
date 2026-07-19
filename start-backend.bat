@echo off
cd /d "%~dp0backend"
title Rishiqing Backend
echo ========================================
echo   Rishiqing Backend
echo   http://127.0.0.1:8000
echo   API Docs: http://127.0.0.1:8000/docs
echo ========================================
echo.
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
pause