$ErrorActionPreference = 'Stop'

$localEnvironmentNames = @('DJANGO_ENV', 'DJANGO_DEBUG', 'DATABASE_URL', 'MYSQL_DATABASE')
$previousLocalEnvironment = @{}
foreach ($name in $localEnvironmentNames) {
    $previousLocalEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
$env:DJANGO_ENV = 'local'
$env:DJANGO_DEBUG = 'true'
$env:DATABASE_URL = ''
$env:MYSQL_DATABASE = ''

$repositoryRoot = (Resolve-Path -LiteralPath $PSScriptRoot).Path.TrimEnd('\')
$backendRoot = Join-Path $repositoryRoot 'backend'
$frontendRoot = Join-Path $repositoryRoot 'frontend'
$venvRoot = Join-Path $backendRoot '.venv'
$venvPython = Join-Path $venvRoot 'Scripts\python.exe'
$activateScript = Join-Path $venvRoot 'Scripts\Activate.ps1'
$requirementsPath = Join-Path $backendRoot 'requirements.txt'
$runtimeRoot = Join-Path $repositoryRoot '.portfolio-runtime'
$statePath = Join-Path $runtimeRoot 'launcher-state.json'
$runnerPath = Join-Path $repositoryRoot 'portfolio-server-window.ps1'
$managePath = Join-Path $backendRoot 'manage.py'
$viteCli = Join-Path $frontendRoot 'node_modules\vite\bin\vite.js'
$state = [pscustomobject]@{
    repositoryRoot = $repositoryRoot
    django = $null
    vite = $null
}

function Get-ListenerProcessId {
    param([int]$Port)

    $listener = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue |
        Select-Object -First 1
    if ($listener) {
        return [int]$listener.OwningProcess
    }
    return $null
}

function Get-ProcessDetails {
    param([int]$Id)

    if ($Id -le 0) {
        return $null
    }
    return Get-CimInstance Win32_Process -Filter "ProcessId = $Id" -ErrorAction SilentlyContinue
}

function Test-ContainsText {
    param([string]$Text, [string]$Value)

    return -not [string]::IsNullOrEmpty($Text) -and
        $Text.IndexOf($Value, [StringComparison]::OrdinalIgnoreCase) -ge 0
}

function Test-OwnedEntry {
    param([object]$Entry, [ValidateSet('django', 'vite')][string]$Service)

    if (-not $Entry -or -not $Entry.windowPid -or -not $Entry.serverPid) {
        return $false
    }

    $window = Get-ProcessDetails -Id ([int]$Entry.windowPid)
    $server = Get-ProcessDetails -Id ([int]$Entry.serverPid)
    if (-not $window -or -not $server -or $server.ParentProcessId -ne $window.ProcessId) {
        return $false
    }

    $windowCommand = [string]$window.CommandLine
    if ($window.Name -ine 'powershell.exe' -or
        -not (Test-ContainsText $windowCommand $runnerPath) -or
        -not (Test-ContainsText $windowCommand "-Service $Service") -or
        -not (Test-ContainsText $windowCommand "-LaunchId $($Entry.launchId)")) {
        return $false
    }

    $serverCommand = [string]$server.CommandLine
    if ($Service -eq 'django') {
        $expectedPython = [IO.Path]::GetFullPath($venvPython)
        return $server.ExecutablePath -ieq $expectedPython -and
            (Test-ContainsText $serverCommand $managePath) -and
            (Test-ContainsText $serverCommand 'runserver 127.0.0.1:8000') -and
            (Test-ContainsText $serverCommand '--noreload')
    }

    return $server.ExecutablePath -ieq [string]$Entry.executablePath -and
        (Test-ContainsText $serverCommand $viteCli) -and
        (Test-ContainsText $serverCommand '--host localhost') -and
        (Test-ContainsText $serverCommand '--port 5173') -and
        (Test-ContainsText $serverCommand '--strictPort')
}

function Save-LauncherState {
    New-Item -ItemType Directory -Path $runtimeRoot -Force | Out-Null
    $state | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $statePath -Encoding UTF8
}

function Start-ServerWindow {
    param(
        [ValidateSet('django', 'vite')][string]$Service,
        [string]$ExecutablePath
    )

    $powershellPath = Join-Path $PSHOME 'powershell.exe'
    $launchId = [guid]::NewGuid().ToString()
    $arguments = '-NoExit -NoLogo -NoProfile -ExecutionPolicy Bypass -File "{0}" -Service {1} -LaunchId {2}' -f $runnerPath, $Service, $launchId
    $window = Start-Process -FilePath $powershellPath -ArgumentList $arguments -PassThru
    $entry = [pscustomobject]@{
        windowPid = [int]$window.Id
        serverPid = $null
        executablePath = $ExecutablePath
        launchId = $launchId
    }
    $state.$Service = $entry
    Save-LauncherState

    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        $children = @(Get-CimInstance Win32_Process -Filter "ParentProcessId = $($window.Id)" -ErrorAction SilentlyContinue)
        foreach ($child in $children) {
            $command = [string]$child.CommandLine
            if ($Service -eq 'django' -and
                $child.ExecutablePath -ieq [IO.Path]::GetFullPath($venvPython) -and
                (Test-ContainsText $command $managePath) -and
                (Test-ContainsText $command 'runserver 127.0.0.1:8000')) {
                $entry.serverPid = [int]$child.ProcessId
                break
            }
            if ($Service -eq 'vite' -and
                $child.ExecutablePath -ieq $ExecutablePath -and
                (Test-ContainsText $command $viteCli) -and
                (Test-ContainsText $command '--port 5173')) {
                $entry.serverPid = [int]$child.ProcessId
                break
            }
        }
        if ($entry.serverPid) {
            Save-LauncherState
            break
        }
        if (-not (Get-ProcessDetails -Id ([int]$window.Id))) {
            throw "$Service PowerShell window closed before its server started."
        }
        Start-Sleep -Milliseconds 500
    }

    if (-not $entry.serverPid) {
        throw "Could not identify the $Service process started in its PowerShell window. The window was left open for inspection."
    }

    $port = if ($Service -eq 'django') { 8000 } else { 5173 }
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $owner = Get-ListenerProcessId -Port $port
        if ($owner -eq $entry.serverPid) {
            Write-Host "$Service is listening on port $port (PID $owner)."
            return
        }
        if ($owner) {
            throw "$Service could not bind to port $port; another process (PID $owner) is listening."
        }
        if (-not (Get-ProcessDetails -Id ([int]$entry.serverPid))) {
            throw "$Service exited before port $port became available. Check its PowerShell window for details."
        }
        Start-Sleep -Seconds 1
    }
    throw "$Service did not start listening on port $port. Check its PowerShell window for details."
}

try {
    foreach ($requiredPath in @($requirementsPath, $managePath, (Join-Path $frontendRoot 'package.json'))) {
        if (-not (Test-Path -LiteralPath $requiredPath -PathType Leaf)) {
            throw "Required project file not found: $requiredPath"
        }
    }

    if (Test-Path -LiteralPath $statePath -PathType Leaf) {
        $savedState = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
        if ($savedState.repositoryRoot -ine $repositoryRoot) {
            throw "Launcher state at $statePath belongs to a different repository path."
        }
        $state.django = $savedState.django
        $state.vite = $savedState.vite
    }

    if (-not (Test-Path -LiteralPath $venvRoot -PathType Container)) {
        $pythonLauncher = Get-Command py.exe -ErrorAction SilentlyContinue
        if ($pythonLauncher) {
            & $pythonLauncher.Source -3 -m venv $venvRoot
        }
        else {
            $pythonLauncher = Get-Command python.exe -ErrorAction SilentlyContinue
            if (-not $pythonLauncher) {
                throw 'Python was not found. Install Python 3.10 or newer and enable it on PATH.'
            }
            & $pythonLauncher.Source -m venv $venvRoot
        }
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $venvPython -PathType Leaf)) {
            throw 'Could not create backend\.venv. Check that Python is installed and retry.'
        }
    }
    if (-not (Test-Path -LiteralPath $venvPython -PathType Leaf) -or
        -not (Test-Path -LiteralPath $activateScript -PathType Leaf)) {
        throw 'backend\.venv exists but is incomplete. Repair or recreate that virtual environment, then retry.'
    }

    . $activateScript
    if (-not $env:VIRTUAL_ENV) {
        throw 'Could not activate backend\.venv.'
    }
    Write-Host "Activated Python environment: $env:VIRTUAL_ENV"

    $dependencyCheck = "import sys; from importlib import metadata; from pip._vendor.packaging.requirements import Requirement; from pip._vendor.packaging.utils import canonicalize_name; installed = {canonicalize_name(dist.metadata['Name']): dist.version for dist in metadata.distributions() if dist.metadata.get('Name')}; requirements = [Requirement(raw.strip()) for raw in open(sys.argv[1], encoding='utf-8') if raw.strip() and not raw.lstrip().startswith('#')]; requirements = [req for req in requirements if not req.marker or req.marker.evaluate()]; missing = [req.name for req in requirements if canonicalize_name(req.name) not in installed or (req.specifier and not req.specifier.contains(installed[canonicalize_name(req.name)], prereleases=True))]; print('MISSING: ' + ', '.join(missing) if missing else 'OK'); sys.exit(1 if missing else 0)"
    $dependencyStatus = & $venvPython -c $dependencyCheck $requirementsPath
    $dependencyExitCode = $LASTEXITCODE
    if ($dependencyExitCode -eq 1 -and (($dependencyStatus -join "`n") -match 'MISSING:')) {
        Write-Host 'Installing missing or incompatible Python requirements...'
        & $venvPython -m pip install -r $requirementsPath
        if ($LASTEXITCODE -ne 0) {
            throw 'Python dependency installation failed.'
        }
        $dependencyStatus = & $venvPython -c $dependencyCheck $requirementsPath
        if ($LASTEXITCODE -ne 0 -or (($dependencyStatus -join "`n") -notmatch '^OK$')) {
            throw 'Python requirements are still missing or incompatible after installation.'
        }
    }
    elseif ($dependencyExitCode -ne 0) {
        throw 'Could not verify Python requirements. Check the backend virtual environment.'
    }
    else {
        Write-Host 'Python requirements are already satisfied.'
    }

    Write-Host 'Applying Django migrations...'
    & $venvPython $managePath migrate --noinput
    if ($LASTEXITCODE -ne 0) {
        throw 'Django migrations failed.'
    }

    $seedCheck = "from portfolio.models import Project, Skill, TimelineEntry, SiteProfile, SiteTheme, SectionSettings; models = (Project, Skill, TimelineEntry, SiteProfile, SiteTheme, SectionSettings); print('SEED_REQUIRED' if not any(model.objects.exists() for model in models) else 'SEED_PRESERVE')"
    $seedStatus = & $venvPython $managePath shell -c $seedCheck
    if ($LASTEXITCODE -ne 0) {
        throw 'Could not determine whether the portfolio database needs initial seed data.'
    }
    if (($seedStatus -join "`n") -match 'SEED_REQUIRED') {
        Write-Host 'Portfolio CMS is empty; adding initial seed data...'
        & $venvPython $managePath seed_portfolio
        if ($LASTEXITCODE -ne 0) {
            throw 'The initial portfolio seed failed.'
        }
    }
    elseif (($seedStatus -join "`n") -match 'SEED_PRESERVE') {
        Write-Host 'Existing CMS content found; skipping seed to preserve your edits.'
    }
    else {
        throw 'The seed check returned an unexpected result; no seed data was written.'
    }

    if (-not (Test-Path -LiteralPath (Join-Path $frontendRoot 'node_modules') -PathType Container)) {
        $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
        if (-not $npm) {
            throw 'npm was not found. Install Node.js (which includes npm) and retry.'
        }
        Write-Host 'Installing frontend packages...'
        Push-Location $frontendRoot
        try {
            & $npm.Source install
            if ($LASTEXITCODE -ne 0) {
                throw 'Frontend dependency installation failed.'
            }
        }
        finally {
            Pop-Location
        }
    }
    else {
        Write-Host 'Frontend dependencies are already installed.'
    }

    if (-not (Test-Path -LiteralPath $viteCli -PathType Leaf)) {
        throw 'Vite was not found in frontend\node_modules. Run npm install in frontend and retry.'
    }
    $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
    if (-not $nodeCommand) {
        throw 'Node.js was not found on PATH.'
    }
    $nodePath = [IO.Path]::GetFullPath($nodeCommand.Source)

    $djangoListener = Get-ListenerProcessId -Port 8000
    if ($djangoListener) {
        if ($state.django -and
            [int]$state.django.serverPid -eq $djangoListener -and
            (Test-OwnedEntry -Entry $state.django -Service django)) {
            Write-Host 'Django is already running from this launcher on port 8000.'
        }
        else {
            $state.django = $null
            Write-Warning "Port 8000 is occupied by PID $djangoListener. Leaving it untouched and not starting a duplicate Django server."
        }
    }
    elseif ($state.django -and (Test-OwnedEntry -Entry $state.django -Service django)) {
        Write-Warning 'A launcher-owned Django process exists but is not listening yet; not starting a duplicate.'
    }
    else {
        $state.django = $null
        Start-ServerWindow -Service django -ExecutablePath $venvPython
    }
    Save-LauncherState

    $viteListener = Get-ListenerProcessId -Port 5173
    if ($viteListener) {
        if ($state.vite -and
            [int]$state.vite.serverPid -eq $viteListener -and
            (Test-OwnedEntry -Entry $state.vite -Service vite)) {
            Write-Host 'Vite is already running from this launcher on port 5173.'
        }
        else {
            $state.vite = $null
            Write-Warning "Port 5173 is occupied by PID $viteListener. Leaving it untouched and not starting a duplicate Vite server."
        }
    }
    elseif ($state.vite -and (Test-OwnedEntry -Entry $state.vite -Service vite)) {
        Write-Warning 'A launcher-owned Vite process exists but is not listening yet; not starting a duplicate.'
    }
    else {
        $state.vite = $null
        Start-ServerWindow -Service vite -ExecutablePath $nodePath
    }
    Save-LauncherState

    $frontendListener = Get-ListenerProcessId -Port 5173
    if ($frontendListener) {
        Write-Host 'Opening http://localhost:5173 in your default browser...'
        Start-Process 'http://localhost:5173'
    }
    else {
        throw 'The frontend is not listening on port 5173, so the browser was not opened.'
    }
}
catch {
    Write-Error $_
    exit 1
}
finally {
    foreach ($name in $localEnvironmentNames) {
        $previousValue = $previousLocalEnvironment[$name]
        if ($null -eq $previousValue) {
            Remove-Item -Path ("Env:\{0}" -f $name) -ErrorAction SilentlyContinue
        }
        else {
            Set-Item -Path ("Env:\{0}" -f $name) -Value $previousValue
        }
    }
}
