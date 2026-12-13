[CmdletBinding()]
param(
  [int]$Port = 8080,
  [switch]$SmokeTest
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$artifacts = Join-Path $root 'artifacts'
$siteDir = Join-Path (Join-Path $root 'deploy') 'site'
$serverScript = Join-Path (Join-Path $root 'scripts') 'serve.js'
$baseUrl = "http://localhost:$Port"

if (-not (Test-Path $serverScript)) {
  Write-Host "Server script not found: $serverScript"
  exit 1
}

$zip = $null
if (Test-Path $artifacts) {
  $zip = Get-ChildItem -Path $artifacts -Filter *.zip -File |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
}
if (-not $zip) {
  Write-Host "No zip found in $artifacts. Run the build script first."
  exit 1
}

if (Test-Path $siteDir) { Remove-Item -Recurse -Force $siteDir }
New-Item -ItemType Directory -Force -Path $siteDir | Out-Null
Expand-Archive -Path $zip.FullName -DestinationPath $siteDir -Force
Write-Host "Deployed $($zip.Name) to $siteDir"

if (-not $SmokeTest) {
  Write-Host $baseUrl
  & node $serverScript $siteDir $Port
  exit $LASTEXITCODE
}

function Get-Status([string]$Url) {
  try {
    $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 5
    return @{ Status = [int]$r.StatusCode; Content = $r.Content }
  } catch {
    $code = 0
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
    return @{ Status = $code; Content = '' }
  }
}

$proc = $null
$ok = $true
try {
  $proc = Start-Process -FilePath 'node' `
    -ArgumentList @("`"$serverScript`"", "`"$siteDir`"", "$Port") `
    -PassThru -WindowStyle Hidden

  $landing = $null
  $deadline = (Get-Date).AddSeconds(10)
  while ((Get-Date) -lt $deadline) {
    if ($proc.HasExited) { break }
    $landing = Get-Status "$baseUrl/"
    if ($landing.Status -eq 200) { break }
    Start-Sleep -Milliseconds 250
  }

  if (-not $landing -or $landing.Status -ne 200) {
    Write-Host "FAIL: $baseUrl/ did not answer 200 within 10 seconds"
    $ok = $false
  } else {
    Write-Host "PASS: GET / returned 200"
    if ($landing.Content -match '<title>\s*Package Delivery Status Tracker\s*</title>') {
      Write-Host "PASS: title is 'Package Delivery Status Tracker'"
    } else {
      Write-Host "FAIL: title 'Package Delivery Status Tracker' not found"
      $ok = $false
    }
    foreach ($file in '/trackerService.js', '/app.js') {
      $s = (Get-Status "$baseUrl$file").Status
      if ($s -eq 200) {
        Write-Host "PASS: GET $file returned 200"
      } else {
        Write-Host "FAIL: GET $file returned $s"
        $ok = $false
      }
    }
  }
} finally {
  if ($proc -and -not $proc.HasExited) { Stop-Process -Id $proc.Id -Force }
}

if ($ok) { Write-Host 'Smoke test passed.'; exit 0 }
Write-Host 'Smoke test failed.'
exit 1
