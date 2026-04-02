@echo off
setlocal enabledelayedexpansion

echo [ZON AI] Memulai persiapan lingkungan (Environment Setup)...

:: List of possible python commands
set "PYTHON_CMDS=python py python3"

:: Create .venv
set "FOUND_PY="
for %%p in (%PYTHON_CMDS%) do (
    where %%p >nul 2>&1
    if !errorlevel! == 0 (
        echo [ZON AI] Ditemukan %%p, mencoba membuat virtual environment...
        %%p -m venv .venv
        if exist .\.venv\Scripts\python.exe (
            set "FOUND_PY=%%p"
            goto :PY_FOUND
        )
    )
)

:: If not found in path, try common absolute paths
set "ABS_PATHS="C:\Users\%USERNAME%\AppData\Local\Programs\Python\Python311\python.exe" "C:\Users\%USERNAME%\AppData\Local\Programs\Python\Python312\python.exe" "C:\Program Files\Python311\python.exe" "C:\Program Files\Python312\python.exe""
for %%a in (%ABS_PATHS%) do (
    if exist %%a (
        echo [ZON AI] Ditemukan di %%a, mencoba membuat virtual environment...
        %%a -m venv .venv
        if exist .\.venv\Scripts\python.exe (
            set "FOUND_PY=%%a"
            goto :PY_FOUND
        )
    )
)

if not defined FOUND_PY (
    echo [ERROR] Python tidak ditemukan di sistem. Harap instal Python 3.10+ terlebih dahulu.
    pause
    exit /b 1
)

:PY_FOUND
echo [ZON AI] Virtual environment berhasil dibuat. Menginstal dependensi...
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

if !errorlevel! == 0 (
    echo [ZON AI] Instalasi berhasil! ZON AI siap dijalankan.
) else (
    echo [ERROR] Gagal menginstal dependensi.
)

pause
