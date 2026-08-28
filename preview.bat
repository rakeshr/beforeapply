@echo off
setlocal
set "PORT=4173"
cd /d "%~dp0"
echo Starting Change Review Workspace at http://127.0.0.1:%PORT%/
start "Change Review Workspace" "http://127.0.0.1:%PORT%/"
python -m http.server %PORT% --bind 127.0.0.1
endlocal
