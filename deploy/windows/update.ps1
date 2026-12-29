# Gets the newest version of the course and builds it. If that fails, the version from before comes back.
. "$PSScriptRoot\common.ps1"
Assert-Administrator
$env:Path = "$NodeDir;$env:Path"
$git = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $git) { throw 'Git is not installed. See "Update without Git" in docs\DEPLOY.md.' }
$changes = & $git -C $App status --porcelain
if ($changes) { throw "Files in $App were changed by hand: $changes" }

& "$PSScriptRoot\backup.ps1"
$before = & $git -C $App rev-parse HEAD
Invoke-Program $git @('-C', $App, 'fetch', 'origin', 'main')
Stop-Service $ServiceName
try {
    Invoke-Program $git @('-C', $App, 'merge', '--ff-only', 'origin/main')
    Invoke-Build
    Start-Course
} catch {
    Write-Warning "The new version does not work: $($_.Exception.Message). The version from before comes back."
    Stop-Service $ServiceName
    Invoke-Program $git @('-C', $App, 'reset', '--hard', $before)
    Invoke-Build
    Start-Course
    throw 'The update did not work. The course runs with the version from before.'
}
