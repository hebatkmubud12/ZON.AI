@echo off
title Install Auto-Start Zon AI
echo ====================================================
echo   MENGAKTIFKAN ZON AI AGAR MENYALA OTOMATIS
echo ====================================================
echo.

:: Menentukan path current directory
set "VBS_FILE=%~dp0start_hidden.vbs"
set "STARTUP_FOLDER=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"

:: Membuat script VBS untuk menjalankan server secara background (tanpa jendela CMD)
echo Set WshShell = CreateObject("WScript.Shell") > "%VBS_FILE%"
echo WshShell.CurrentDirectory = "%~dp0" >> "%VBS_FILE%"
echo WshShell.Run "cmd /c .\.venv\Scripts\python.exe server.py", 0, False >> "%VBS_FILE%"


:: Membuat shortcut di folder Startup Windows agar jalan otomatis saat laptop dinyalakan
echo Set WshShell = CreateObject("WScript.Shell") > "%~dp0create_shortcut.vbs"
echo Set oShellLink = WshShell.CreateShortcut("%STARTUP_FOLDER%\ZonAIServer.lnk") >> "%~dp0create_shortcut.vbs"
echo oShellLink.TargetPath = "%VBS_FILE%" >> "%~dp0create_shortcut.vbs"
echo oShellLink.WorkingDirectory = "%~dp0" >> "%~dp0create_shortcut.vbs"
echo oShellLink.Description = "Auto Start Zon AI Server" >> "%~dp0create_shortcut.vbs"
echo oShellLink.Save >> "%~dp0create_shortcut.vbs"

:: Mengeksekusi pembuatan shortcut
cscript //nologo "%~dp0create_shortcut.vbs"
del "%~dp0create_shortcut.vbs"

echo.
echo [BERHASIL] Zon AI sekarang akan jalan otomatis di latar (background) 
echo setiap kali laptop/PC ini dihidupkan!
echo.
echo (Catatan: Server memiliki fitur Auto-Update. Jika Anda mengedit kode/maintenance,
echo server Python otomatis me-reload kode baru tanpa perlu di-restart manual).
echo.
pause
