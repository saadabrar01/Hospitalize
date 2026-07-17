@echo off
echo ========================================
echo   Hospitalize Backend Server
echo ========================================
echo.

:: Check if venv exists
if not exist "..\\.venv\\Scripts\\activate.bat" (
    echo [ERROR] Virtual environment not found!
    echo Run: python -m venv .venv
    pause
    exit /b 1
)

:: Get local IP
echo Your Local IP Address:
ipconfig | findstr "IPv4"
echo.
echo Make sure your .env has:
echo EXPO_PUBLIC_API_URL=http://YOUR_IP:8000
echo.
echo ========================================
echo   Starting FastAPI server on port 8000
echo   Press Ctrl+C to stop
echo ========================================
echo.

call "..\\.venv\\Scripts\\activate.bat"
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
