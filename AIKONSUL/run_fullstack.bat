@echo off
title ZON AI - FULL STACK PLATFORM
setlocal enabledelayedexpansion

echo ====================================================
echo   ZON AI - STARTING SERVER
echo ====================================================
echo.

:: Check for virtual environment
if not exist .\\.venv\\Scripts\\python.exe (
    echo [ZON AI] Virtual environment (.venv) tidak ditemukan!
    echo [ZON AI] Menjalankan setup otomatis...
    call setup_project.bat
)

if not exist .\\.venv\\Scripts\\python.exe (
    echo [ERROR] Gagal menyiapkan environment. Harap periksa setup_project.bat.
    pause
    exit /b 1
)

echo [1/2] Menyiapkan Environment...
set FLASK_APP=server.py
set FLASK_ENV=development

echo [2/2] Menjalankan Server di http://localhost:5000 ...
echo.
echo =========================================================
echo   Buka browser dan kunjungi:
echo   http://localhost:5000/dashboard.html
echo =========================================================
echo.
echo (Tekan CTRL+C untuk menghentikan server)
echo.

:: Buka browser otomatis setelah 2 detik
start "" timeout /t 2 >nul
start "" "http://localhost:5000/dashboard.html"

:: Jalankan server
.\.venv\Scripts\python.exe server.py
pause
