$ErrorActionPreference = 'Stop'

$repositoryRoot = (Resolve-Path -LiteralPath $PSScriptRoot).Path.TrimEnd('\')
$runtimeRoot = Join-Path $repositoryRoot '.portfolio-runtime'
$statePath = Join-Path $runtimeRoot 'launcher-state.json'
$runnerPath = Join-Path $repositoryRoot 'portfolio-server-window.ps1'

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

function Stop-OwnedService {
    param([object]$Entry, [ValidateSet('django', 'vite')][string]$Service)

    if (-not $Entry) {
        return $true
    }

    $window = Get-ProcessDetails -Id ([int]$Entry.windowPid)
    $server = Get-ProcessDetails -Id ([int]$Entry.serverPid)
    $windowOwned = $window -and
        $window.Name -ieq 'powershell.exe' -and
        (Test-ContainsText ([string]$window.CommandLine) $runnerPath) -and
        (Test-ContainsText ([string]$window.CommandLine) "-Service $Service") -and
        (Test-ContainsText ([string]$window.CommandLine) "-LaunchId $($Entry.launchId)")

    if (-not $server) {
        if ($windowOwned) {
            Stop-Process -Id ([int]$window.ProcessId) -Force -ErrorAction Stop
            Write-Host "Closed the launcher-owned $Service PowerShell window."
        }
        else {
            Write-Host "No launcher-owned $Service server is running."
        }
        return $true
    }

    if (-not $windowOwned -or $server.ParentProcessId -ne $window.ProcessId) {
        Write-Warning "PID $($Entry.serverPid) no longer matches the recorded $Service launcher processes. It was left running."
        return $false
    }

    $serverCommand = [string]$server.CommandLine
    if ($Service -eq 'django') {
        $expectedPython = Join-Path $repositoryRoot 'backend\.venv\Scripts\python.exe'
        $managePath = Join-Path $repositoryRoot 'backend\manage.py'
        $serverOwned = $server.ExecutablePath -ieq $expectedPython -and
            (Test-ContainsText $serverCommand $managePath) -and
            (Test-ContainsText $serverCommand 'runserver 127.0.0.1:8000') -and
            (Test-ContainsText $serverCommand '--noreload')
    }
    else {
        $viteCli = Join-Path $repositoryRoot 'frontend\node_modules\vite\bin\vite.js'
        $serverOwned = $server.ExecutablePath -ieq [string]$Entry.executablePath -and
            (Test-ContainsText $serverCommand $viteCli) -and
            (Test-ContainsText $serverCommand '--host localhost') -and
            (Test-ContainsText $serverCommand '--port 5173') -and
            (Test-ContainsText $serverCommand '--strictPort')
    }

    if (-not $serverOwned) {
        Write-Warning "PID $($Entry.serverPid) does not match the recorded $Service server command. It was left running."
        return $false
    }

    Stop-Process -Id ([int]$server.ProcessId) -Force -ErrorAction Stop
    $windowAfterStop = Get-ProcessDetails -Id ([int]$window.ProcessId)
    if ($windowAfterStop -and
        $windowAfterStop.Name -ieq 'powershell.exe' -and
        (Test-ContainsText ([string]$windowAfterStop.CommandLine) $runnerPath) -and
        (Test-ContainsText ([string]$windowAfterStop.CommandLine) "-Service $Service") -and
        (Test-ContainsText ([string]$windowAfterStop.CommandLine) "-LaunchId $($Entry.launchId)")) {
        Stop-Process -Id ([int]$windowAfterStop.ProcessId) -Force -ErrorAction Stop
    }
    Write-Host "Stopped the launcher-owned $Service server (PID $($server.ProcessId))."
    return $true
}

try {
    if (-not (Test-Path -LiteralPath $statePath -PathType Leaf)) {
        Write-Host 'No launcher-owned server processes are recorded. No processes were stopped.'
        exit 0
    }

    $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
    if ($state.repositoryRoot -ine $repositoryRoot) {
        throw "Launcher state at $statePath belongs to a different repository path."
    }

    $djangoStopped = Stop-OwnedService -Entry $state.django -Service django
    $viteStopped = Stop-OwnedService -Entry $state.vite -Service vite
    if ($djangoStopped) { $state.django = $null }
    if ($viteStopped) { $state.vite = $null }

    if (-not $state.django -and -not $state.vite) {
        Remove-Item -LiteralPath $statePath -Force
        if (Test-Path -LiteralPath $runtimeRoot -PathType Container) {
            Remove-Item -LiteralPath $runtimeRoot -Force
        }
    }
    else {
        $state | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $statePath -Encoding UTF8
        Write-Warning "Some process ownership checks failed. Remaining launcher state is preserved at $statePath."
    }
}
catch {
    Write-Error $_
    exit 1
}
