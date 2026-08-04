# CRM360 SaaS Platform Launcher Script
# Run this script using: powershell -ExecutionPolicy Bypass -File .\start-crm.ps1

Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "      CRM360 SaaS MERN Platform Launcher      " -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# Ensure paths
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (!$ScriptDir) { $ScriptDir = Get-Location }

Write-Host "Starting CRM360 Backend API on Port 5000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ScriptDir\backend'; Title 'CRM360 Backend Service'; npm start" -WindowStyle Normal

Write-Host "Starting CRM360 Vite Frontend on Port 5173..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ScriptDir\frontend'; Title 'CRM360 React client'; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "Services initialized successfully! 🚀" -ForegroundColor Green
Write-Host "Verify the application by opening: http://localhost:5173" -ForegroundColor Green
Write-Host "==============================================" -ForegroundColor Cyan
