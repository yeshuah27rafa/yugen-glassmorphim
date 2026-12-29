$ErrorActionPreference = "Stop"
$databaseRoot = Join-Path $PSScriptRoot ".local-mongodb"
$dataPath = Join-Path $databaseRoot "data"
$logPath = Join-Path $databaseRoot "mongod.log"
$mongoExecutable = "C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe"
$shellExecutable = "C:\Users\yeshu\AppData\Local\Programs\mongosh\mongosh.exe"

if (-not (Test-Path -LiteralPath $mongoExecutable)) { throw "No se encontró MongoDB 8.3 en la instalación local." }
if (-not (Test-Path -LiteralPath $shellExecutable)) { throw "No se encontró mongosh en la instalación local." }
New-Item -ItemType Directory -Force -Path $dataPath | Out-Null
$listener = Get-NetTCPConnection -LocalPort 27018 -State Listen -ErrorAction SilentlyContinue
if (-not $listener) {
  Start-Process -FilePath $mongoExecutable -WindowStyle Hidden -PassThru -ArgumentList @(
    "--replSet", "yugenRenewalRs", "--dbpath", $dataPath, "--port", "27018",
    "--bind_ip", "127.0.0.1", "--logpath", $logPath, "--logappend"
  ) | Out-Null
}

$ready = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
  try {
    & $shellExecutable --quiet "mongodb://127.0.0.1:27018/admin" --eval "db.adminCommand({ ping: 1 }).ok" 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
  } catch { }
  Start-Sleep -Seconds 1
}
if (-not $ready) { throw "MongoDB aislado no respondió en el puerto 27018. Revisa $logPath." }

$state = & $shellExecutable --quiet "mongodb://127.0.0.1:27018/admin" --eval "const h=db.hello(); print(h.setName || '')" 2>$null
if (-not $state) {
  & $shellExecutable --quiet "mongodb://127.0.0.1:27018/admin" --eval "rs.initiate({_id:'yugenRenewalRs',members:[{_id:0,host:'127.0.0.1:27018'}]})" | Out-Null
  Start-Sleep -Seconds 2
}
Write-Output "MongoDB aislado de Yūgen Renovación está listo en 127.0.0.1:27018."
