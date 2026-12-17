param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('django', 'vite')]
    [string]$Service,
    [Parameter(Mandatory = $true)]
    [guid]$LaunchId
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = $PSScriptRoot

if ($Service -eq 'django') {
    $Host.UI.RawUI.WindowTitle = 'Portfolio - Django API'
    $backendRoot = Join-Path $repositoryRoot 'backend'
    $python = Join-Path $backendRoot '.venv\Scripts\python.exe'
    $manage = Join-Path $backendRoot 'manage.py'
    Set-Location -LiteralPath $backendRoot
    & $python $manage runserver 127.0.0.1:8000 --noreload
}
else {
    $Host.UI.RawUI.WindowTitle = 'Portfolio - Vite'
    $frontendRoot = Join-Path $repositoryRoot 'frontend'
    $viteCli = Join-Path $frontendRoot 'node_modules\vite\bin\vite.js'
    $node = (Get-Command node.exe -ErrorAction Stop).Source
    Set-Location -LiteralPath $frontendRoot
    & $node $viteCli --host localhost --port 5173 --strictPort
}

if ($LASTEXITCODE -ne 0) {
    Write-Error "$Service server exited with code $LASTEXITCODE."
}
