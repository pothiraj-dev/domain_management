@echo off
echo Starting Domain Management Backend Server...
echo.
cd backend
echo Current directory: %CD%
echo.
echo Starting server on port 5000...
node app.js
pause 