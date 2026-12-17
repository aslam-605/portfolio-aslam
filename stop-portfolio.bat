@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0stop-portfolio.ps1"
if errorlevel 1 (
    echo.
    echo Portfolio shutdown did not complete. Review the error above.
    pause
    exit /b 1
)
exit /b 0
