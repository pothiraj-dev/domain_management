@echo off
echo ========================================
echo Starting Domain Management Backend Server
echo ========================================
echo.

REM Check if we're in the right directory
if not exist "backend\app.js" (
    echo ERROR: backend\app.js not found!
    echo Please run this script from the project root directory.
    echo Current directory: %CD%
    pause
    exit /b 1
)

echo Found backend\app.js - proceeding...
echo.

cd backend
echo Changed to backend directory: %CD%
echo.

echo Starting server on port 5000...
echo Press Ctrl+C to stop the server
echo.
node app.js

echo.
echo Server stopped.
pause 