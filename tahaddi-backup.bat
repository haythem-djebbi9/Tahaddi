@echo off
chcp 65001 >nul
cd /d "%~dp0"
set DB_NAME=tahaddi
for /f "tokens=1,* delims==" %%a in ('findstr /b "DB_NAME=" backend\.env') do set DB_NAME=%%b
if not exist backups mkdir backups
for /f %%t in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HHmm"') do set STAMP=%%t

echo Sauvegarde de la base "%DB_NAME%"...
docker exec tahaddi-pg pg_dump -U tahaddi -d %DB_NAME% --no-owner > "backups\tahaddi-%STAMP%.sql"
if errorlevel 1 (
  echo   Echec : la base de donnees est-elle demarree ? ^(lancez tahaddi-start.bat^)
  pause
  exit /b 1
)
echo Sauvegarde des fichiers envoyes ^(videos, PDF, images^)...
powershell -NoProfile -Command "if (Test-Path 'backend\uploads\*') { Compress-Archive -Path 'backend\uploads\*' -DestinationPath 'backups\uploads-%STAMP%.zip' -Force }"
echo.
echo   OK : backups\tahaddi-%STAMP%.sql
echo        backups\uploads-%STAMP%.zip
echo   Copiez le dossier "backups" sur une cle USB ou un disque externe.
pause
