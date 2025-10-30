$ErrorActionPreference = 'Stop'

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

$soundsDir = Join-Path $ProjectRoot 'sounds'
if (-not (Test-Path $soundsDir)) {
    New-Item -ItemType Directory -Path $soundsDir | Out-Null
}

$files = Get-ChildItem -Path $soundsDir -File -Filter *.mp3 | Select-Object -ExpandProperty Name

$manifestPath = Join-Path $soundsDir 'manifest.json'
$manifestJsPath = Join-Path $soundsDir 'manifest.js'

if ($files.Count -eq 0) {
    '[]' | Out-File -FilePath $manifestPath -Encoding utf8
    'window.SOUNDS_MANIFEST = [];' | Out-File -FilePath $manifestJsPath -Encoding utf8
    Write-Host "No .mp3 files found. Wrote empty manifests: $manifestPath and $manifestJsPath"
} else {
    $json = $files | ConvertTo-Json
    $json | Out-File -FilePath $manifestPath -Encoding utf8
    "window.SOUNDS_MANIFEST = $json;" | Out-File -FilePath $manifestJsPath -Encoding utf8
    Write-Host "Wrote manifest with $($files.Count) file(s): $manifestPath and $manifestJsPath"
}

Write-Host "Done. If the page is open, hard refresh (Ctrl+F5)."

