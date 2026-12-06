@echo off
chcp 65001 >nul
title Tahaddi Academy Kids
cd /d "%~dp0"
echo.
echo   ==========================================
echo      Tahaddi Academy Kids - demarrage
echo   ==========================================
echo.

rem --- already running? just open the site
netstat -ano | findstr /r /c:":4000 .*LISTENING" >nul
if not errorlevel 1 (
  echo   Tahaddi tourne deja : ouverture du site...
  start "" http://localhost:4000
  timeout /t 3 >nul
  exit /b 0
)

rem --- 1) Docker
docker info >nul 2>&1
if errorlevel 1 (
  echo [1/3] Demarrage de Docker Desktop ^(1 a 2 minutes^)...
  if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
)
set /a tries=0
:waitdocker
docker info >nul 2>&1
if not errorlevel 1 goto dockerok
set /a tries+=1
if %tries% gtr 60 (
  echo   Docker ne repond pas. Lancez Docker Desktop puis relancez tahaddi-start.bat.
  pause
  exit /b 1
)
timeout /t 3 /nobreak >nul
goto waitdocker
:dockerok

rem --- 2) Database container (created on first run)
echo [2/3] Base de donnees...
docker container inspect tahaddi-pg >nul 2>&1
if errorlevel 1 (
  docker run -d --name tahaddi-pg --restart unless-stopped -e POSTGRES_USER=tahaddi -e POSTGRES_PASSWORD=tahaddi_pass -e POSTGRES_DB=tahaddi -p 127.0.0.1:5434:5432 -v tahaddi-data:/var/lib/postgresql/data postgres:17-alpine >nul
)
set /a tries=0
:startdb
docker start tahaddi-pg >nul 2>&1
docker exec tahaddi-pg pg_isready -U tahaddi >nul 2>&1
if not errorlevel 1 goto dbok
set /a tries+=1
if %tries% gtr 40 (
  echo   La base de donnees ne demarre pas. Verifiez Docker Desktop.
  pause
  exit /b 1
)
timeout /t 3 /nobreak >nul
goto startdb
:dbok

rem --- 3) Build once if needed, then run
if not exist backend\dist\main.js (
  echo   Construction du serveur...
  pushd backend & call npm run build & popd
)
if not exist frontend\dist\index.html (
  echo   Construction du site...
  pushd frontend & call npm run build & popd
)

echo [3/3] Lancement du serveur...
echo.
echo   Site      : http://localhost:4000
echo   Fermez cette fenetre (ou lancez tahaddi-stop.bat) pour arreter Tahaddi.
echo.
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 90;$i++){try{Invoke-WebRequest -UseBasicParsing http://localhost:4000/api/regions -TimeoutSec 2 | Out-Null; Start-Process 'http://localhost:4000'; break}catch{Start-Sleep 2}}"
cd backend
node dist\main.js
echo.
echo   Le serveur s'est arrete.
pause
