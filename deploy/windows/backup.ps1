# Copies the database now. The server does this by itself every night at 03:00.
param([string]$Folder)
. "$PSScriptRoot\common.ps1"
Assert-Administrator
$arguments = @('--env-file=.env', '--disable-warning=ExperimentalWarning', 'apps/server/src/backup.ts')
if ($Folder) { $arguments += $Folder }
Push-Location $App
try { Invoke-Program $Node $arguments } finally { Pop-Location }
