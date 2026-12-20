@echo off
setlocal
cd /d "%~dp0" || exit /b 1
python --version >nul 2>&1
if errorlevel 1 (
    py -3 --version >nul 2>&1
    if errorlevel 1 (
        echo Python 3 was not found. Install Python or add it to PATH.
        pause
        exit /b 1
    )
    py -3 serve.py --open %*
) else (
    python serve.py --open %*
)
if errorlevel 1 pause
