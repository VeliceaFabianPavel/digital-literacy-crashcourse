# Shared by the other scripts. It works with the PowerShell that is part of Windows Server.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$App = Split-Path (Split-Path $PSScriptRoot)
$Root = Split-Path $App
$NodeDir = Join-Path $Root 'node'
$Node = Join-Path $NodeDir 'node.exe'
$Data = Join-Path $Root 'data'
$ServiceDir = Join-Path $Root 'service'
$ServiceName = 'LumenCourse'
$ServiceExe = Join-Path $ServiceDir "$ServiceName.exe"

function Assert-Administrator {
    $me = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
    if (-not $me.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        throw 'Open PowerShell with "Run as administrator" and start this script again.'
    }
}

# Runs a program and stops the script when the program reports an error.
function Invoke-Program([string]$File, [string[]]$Arguments) {
    & $File @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$File $Arguments ended with error $LASTEXITCODE" }
}

function Invoke-Npm([string[]]$Arguments) {
    Push-Location $App
    try { Invoke-Program (Join-Path $NodeDir 'npm.cmd') $Arguments } finally { Pop-Location }
}

function Invoke-Build {
    Invoke-Npm @('ci', '--no-audit', '--no-fund')
    Invoke-Npm @('run', 'build')
}

function Get-Port {
    $line = Get-Content (Join-Path $App '.env') | Where-Object { $_ -match '^PORT=(\d+)$' }
    return [int]($line -replace '^PORT=', '')
}

function Start-Course {
    Start-Service $ServiceName
    $address = "http://127.0.0.1:$(Get-Port)/"
    foreach ($try in 1..30) {
        Start-Sleep -Seconds 1
        try {
            if ((Invoke-WebRequest $address -UseBasicParsing -TimeoutSec 5).StatusCode -eq 200) {
                Write-Output "The course answers on $address"
                return
            }
        } catch {
            Write-Verbose "Try $try`: $($_.Exception.Message)"
        }
    }
    throw "The course does not answer on $address. Read the newest file in $ServiceDir."
}
