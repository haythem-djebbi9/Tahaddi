# Test server: same build, separate database (tahaddi_test) on port 4100,
# so automated tests never touch the data the client sees.
$env:PORT = '4100'
$env:DB_NAME = 'tahaddi_test'
Set-Location (Join-Path $PSScriptRoot '..\backend')
node dist/main.js
