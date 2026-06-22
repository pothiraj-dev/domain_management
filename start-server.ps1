Write-Host "========================================" -ForegroundColor Green
Write-Host "Starting Domain Management Backend Server" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

# Check if we're in the right directory
if (-not (Test-Path "backend\app.js")) {
    Write-Host "ERROR: backend\app.js not found!" -ForegroundColor Red
    Write-Host "Please run this script from the project root directory." -ForegroundColor Red
    Write-Host "Current directory: $(Get-Location)" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "Found backend\app.js - proceeding..." -ForegroundColor Green
Write-Host ""

# Change to backend directory
Set-Location backend
Write-Host "Changed to backend directory: $(Get-Location)" -ForegroundColor Green
Write-Host ""

Write-Host "Starting server on port 5000..." -ForegroundColor Yellow
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Yellow
Write-Host ""

# Start the server
node app.js

Write-Host ""
Write-Host "Server stopped." -ForegroundColor Red
Read-Host "Press Enter to exit" 