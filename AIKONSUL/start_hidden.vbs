Set WshShell = CreateObject("WScript.Shell") 
WshShell.CurrentDirectory = "C:\Users\Hafidz Fauzi\Downloads\AI konsul\AIKONSUL\" 
WshShell.Run "cmd /c .\.venv\Scripts\python.exe server.py", 0, False 
