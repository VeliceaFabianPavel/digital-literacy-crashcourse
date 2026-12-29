# Makes a personal link and a PIN. An older link of the same person stops working.
param(
    [Parameter(Mandatory)][ValidateSet('learner', 'mentor')][string]$Role,
    [Parameter(Mandatory)][string]$Name
)
. "$PSScriptRoot\common.ps1"
Assert-Administrator
Push-Location $App
try { Invoke-Program $Node @('--env-file=.env', '--disable-warning=ExperimentalWarning', 'apps/server/src/invite.ts', $Role, $Name) } finally { Pop-Location }
