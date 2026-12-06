@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Arret de Tahaddi...
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":4000 .*LISTENING"') do taskkill /PID %%p /F >nul 2>&1
docker stop tahaddi-pg >nul 2>&1
echo Tahaddi est arrete. (Les donnees sont conservees.)
timeout /t 3 >nul
