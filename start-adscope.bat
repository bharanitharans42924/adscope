@echo off
title AdScope Launcher
echo Starting AdScope - Advertising Research ^& Analysis Platform...
echo.

start "AdScope Python NLP (8000)" cmd /k "cd /d %~dp0analysis-service && python app.py"
timeout /t 2 /nobreak >nul

start "AdScope Backend API (5000)" cmd /k "cd /d %~dp0server && npm run dev"
timeout /t 2 /nobreak >nul

start "AdScope Frontend (5173)" cmd /k "cd /d %~dp0client && npm run dev"

echo.
echo All three AdScope services are starting in separate windows:
echo   - Python NLP Engine : http://127.0.0.1:8000/health
echo   - Backend REST API  : http://localhost:5000/api/health
echo   - Frontend Web App  : http://localhost:5173
echo.
pause
