# Prépare l'archive à envoyer sur le VPS : deploy\out\tahaddi-deploy.tar.gz
#
#   powershell -ExecutionPolicy Bypass -File deploy\package.ps1            # code seulement (mise à jour)
#   powershell -ExecutionPolicy Bypass -File deploy\package.ps1 -WithData  # + base et fichiers actuels (1re installation)
#
# Le code vient du dernier commit git (jamais backend\.env). Avec -WithData, la base indiquée par DB_NAME
# dans backend\.env (tahaddi_clean) et backend\uploads sont ajoutés dans deploy/data/ de l'archive :
# deploy/install.sh les importe sur le serveur au lieu du contenu de démonstration.
param([switch]$WithData)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$dirty = git status --porcelain
if ($dirty) { Write-Warning "Des modifications ne sont pas commitées : elles ne seront PAS dans l'archive." }

$out = Join-Path $root 'deploy\out'
$stage = Join-Path $out 'stage'
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Force $stage | Out-Null

# 1) code of the last commit
$codeTar = Join-Path $out 'code.tar'
git archive --format=tar -o $codeTar HEAD
tar -xf $codeTar -C $stage
Remove-Item $codeTar

# 2) current data (optional)
if ($WithData) {
  $db = 'tahaddi'
  $line = Get-Content (Join-Path $root 'backend\.env') | Where-Object { $_ -match '^DB_NAME=' } | Select-Object -Last 1
  if ($line) { $db = $line.Split('=', 2)[1].Trim() }
  $data = Join-Path $stage 'deploy\data'
  New-Item -ItemType Directory -Force $data | Out-Null
  Write-Host "Export de la base '$db'..."
  docker exec tahaddi-pg pg_dump -U tahaddi -d $db --no-owner -f /tmp/tahaddi-export.sql
  if ($LASTEXITCODE -ne 0) { throw "pg_dump a échoué : le conteneur tahaddi-pg est-il démarré ? (tahaddi-start.bat)" }
  docker cp tahaddi-pg:/tmp/tahaddi-export.sql (Join-Path $data 'tahaddi.sql') | Out-Null
  docker exec tahaddi-pg rm -f /tmp/tahaddi-export.sql
  Write-Host "Export des fichiers envoyés (backend\uploads)..."
  tar -czf (Join-Path $data 'uploads.tar.gz') --exclude .gitkeep -C (Join-Path $root 'backend') uploads
}

# 3) one archive
$archive = Join-Path $out 'tahaddi-deploy.tar.gz'
if (Test-Path $archive) { Remove-Item $archive }
tar -czf $archive -C $stage .
Remove-Item -Recurse -Force $stage

$size = '{0:N1} Mo' -f ((Get-Item $archive).Length / 1MB)
$commit = git log -1 --format='%h %s'
Write-Host ""
Write-Host "OK : $archive ($size)" -ForegroundColor Green
Write-Host "     version : $commit$(if ($WithData) { "  + données de '$db'" })"
Write-Host ""
Write-Host "Envoyez-la sur le serveur :"
Write-Host "  scp `"$archive`" root@IP_DU_VPS:/root/"
