# Brings a copy of the database back. The database of now is kept in the folder "data".
param([Parameter(Mandatory)][ValidateScript({ Test-Path $_ -PathType Leaf })][string]$Copy)
. "$PSScriptRoot\common.ps1"
Assert-Administrator
$file = (Resolve-Path $Copy).Path
Stop-Service $ServiceName
Push-Location $App
try {
    Invoke-Program $Node @('--env-file=.env', '--disable-warning=ExperimentalWarning', 'apps/server/src/restore.ts', $file)
} finally {
    Pop-Location
    Start-Course
}
