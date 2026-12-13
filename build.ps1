#Requires -Version 5.1
$ErrorActionPreference = 'Stop'

function Fail([string]$Message) {
    Write-Host "BUILD FAILED: $Message" -ForegroundColor Red
    exit 1
}

try {
    $root      = $PSScriptRoot
    $src       = Join-Path $root 'src'
    $dist      = Join-Path $root 'dist'
    $artifacts = Join-Path $root 'artifacts'
    $required  = @('index.html', 'app.js', 'trackerService.js', 'styles.css')

    Set-Location $root

    # 1. Unit tests
    Write-Host '== Running unit tests =='
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $testOutput = & node --test "tests/**/*.test.js" 2>&1 | ForEach-Object { "$_" }
    $testExit = $LASTEXITCODE
    $ErrorActionPreference = $prevPref
    $testOutput | ForEach-Object { Write-Host $_ }
    if ($testExit -ne 0) { Fail "unit tests failed (node exit code $testExit)" }

    $counts = @{}
    foreach ($name in 'tests', 'pass', 'fail', 'skipped') {
        $m = [regex]::Match(($testOutput -join "`n"), "(?m)^\D*\b$name (\d+)\s*$")
        if (-not $m.Success) { Fail "could not parse '$name' count from test output" }
        $counts[$name] = [int]$m.Groups[1].Value
    }
    if ($counts['fail'] -ne 0) { Fail "$($counts['fail']) unit test(s) failed" }

    # 2. dist/
    Write-Host '== Building dist/ =='
    if (Test-Path $dist) { Remove-Item $dist -Recurse -Force }
    New-Item -ItemType Directory -Path $dist | Out-Null
    Copy-Item -Path (Join-Path $src '*') -Destination $dist -Recurse

    $actual = @(Get-ChildItem $dist -Recurse -Force | ForEach-Object { $_.FullName.Substring($dist.Length + 1) })
    $missing = @($required | Where-Object { $actual -notcontains $_ })
    $extra   = @($actual | Where-Object { $required -notcontains $_ })
    if ($missing.Count -gt 0) { Fail "missing from dist: $($missing -join ', ')" }
    if ($extra.Count -gt 0)   { Fail "unexpected files in dist: $($extra -join ', ')" }

    # 3. Git metadata
    $hash = (& git rev-parse --short HEAD).Trim()
    if ($LASTEXITCODE -ne 0 -or -not $hash) { Fail 'could not read git commit hash' }
    $branch = (& git rev-parse --abbrev-ref HEAD).Trim()
    if ($LASTEXITCODE -ne 0 -or -not $branch) { Fail 'could not read git branch' }

    # 4. Zip
    Write-Host '== Creating artifact =='
    if (-not (Test-Path $artifacts)) { New-Item -ItemType Directory -Path $artifacts | Out-Null }
    $zipName = "package-delivery-status-$hash.zip"
    $zipPath = Join-Path $artifacts $zipName
    if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
    Compress-Archive -Path (Join-Path $dist '*') -DestinationPath $zipPath
    if (-not (Test-Path $zipPath)) { Fail 'zip was not created' }

    $zipSize = (Get-Item $zipPath).Length
    $zipHash = (Get-FileHash -Algorithm SHA256 -Path $zipPath).Hash

    # 5. BUILD-INFO.txt
    $info = @(
        "Commit: $hash"
        "Branch: $branch"
        "Date: $((Get-Date).ToString('yyyy-MM-ddTHH:mm:sszzz'))"
        "Unit tests: Total=$($counts['tests']), Passed=$($counts['pass']), Failed=$($counts['fail']), Skipped=$($counts['skipped'])"
        "Zip: $zipName"
        "Zip size (bytes): $zipSize"
        "Zip SHA256: $zipHash"
    )
    Set-Content -Path (Join-Path $artifacts 'BUILD-INFO.txt') -Value $info -Encoding UTF8

    Write-Host ''
    Write-Host "Build succeeded. Artifact: $zipPath" -ForegroundColor Green
    exit 0
}
catch {
    Fail $_.Exception.Message
}
