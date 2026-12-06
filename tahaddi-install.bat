@echo off
chcp 65001 >nul
title Installation de Tahaddi Academy Kids
cd /d "%~dp0"
echo.
echo   ==========================================
echo      Installation de Tahaddi Academy Kids
echo   ==========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo   Node.js 20 ou plus est requis : https://nodejs.org
  pause
  exit /b 1
)
where docker >nul 2>&1
if errorlevel 1 (
  echo   Docker Desktop est requis : https://www.docker.com/products/docker-desktop
  pause
  exit /b 1
)

rem --- configuration (random JWT secret on first install)
if not exist backend\.env (
  copy backend\.env.example backend\.env >nul
  powershell -NoProfile -Command "$s=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N'); $f=(Resolve-Path 'backend\.env').Path; $c=[IO.File]::ReadAllLines($f) -replace '^JWT_SECRET=.*', ('JWT_SECRET='+$s); [IO.File]::WriteAllLines($f, $c)"
  echo   backend\.env cree. Ajoutez votre cle GEMINI_API_KEY dedans pour activer l'IA.
)
set DB_NAME=tahaddi
for /f "tokens=1,* delims==" %%a in ('findstr /b "DB_NAME=" backend\.env') do set DB_NAME=%%b

echo [1/4] Installation du serveur...
pushd backend
call npm install --no-audit --no-fund || goto fail
call npm run build || goto fail
popd

echo [2/4] Installation du site...
pushd frontend
call npm install --no-audit --no-fund || goto fail
call npm run build || goto fail
popd

echo [3/4] Base de donnees...
docker info >nul 2>&1
if errorlevel 1 (
  if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
  echo   Attente de Docker Desktop...
)
:waitdocker
docker info >nul 2>&1
if errorlevel 1 ( timeout /t 3 /nobreak >nul & goto waitdocker )
docker container inspect tahaddi-pg >nul 2>&1
if errorlevel 1 (
  docker run -d --name tahaddi-pg --restart unless-stopped -e POSTGRES_USER=tahaddi -e POSTGRES_PASSWORD=tahaddi_pass -e POSTGRES_DB=tahaddi -p 127.0.0.1:5434:5432 -v tahaddi-data:/var/lib/postgresql/data postgres:17-alpine >nul
)
:waitdb
docker start tahaddi-pg >nul 2>&1
docker exec tahaddi-pg pg_isready -U tahaddi >nul 2>&1
if errorlevel 1 ( timeout /t 3 /nobreak >nul & goto waitdb )
docker exec tahaddi-pg psql -U tahaddi -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='%DB_NAME%'" | findstr 1 >nul
if errorlevel 1 docker exec tahaddi-pg createdb -U tahaddi %DB_NAME%

echo [4/4] Contenu de demonstration (comptes, cours, packs, tests)...
pushd backend
call npm run seed || goto fail
popd

echo.
echo   Installation terminee ! Double-cliquez tahaddi-start.bat pour ouvrir Tahaddi.
pause
exit /b 0

:fail
popd
echo.
echo   L'installation a echoue (voir le message ci-dessus).
pause
exit /b 1
