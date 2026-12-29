# Installs the course as a Windows service with its own account, folder and port.
# Everything stays in the folder above "app". Nothing else on the machine is changed, and no port is opened.
param(
    [Parameter(Mandatory)][ValidatePattern('^https://[^/]+$')][string]$PublicUrl,
    [ValidateRange(1024, 65535)][int]$Port = 8790
)
. "$PSScriptRoot\common.ps1"
Assert-Administrator

$NodeVersion = 'v24.24.0'
$NodeHash = '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'
$WrapperUrl = 'https://github.com/winsw/winsw/releases/download/v2.12.0/WinSW.NET461.exe'
$WrapperHash = 'b5066b7bbdfba1293e5d15cda3caaea88fbeab35bd5b38c41c913d492aadfc4f'

if (Get-Service $ServiceName -ErrorAction SilentlyContinue) { throw "The service $ServiceName exists already. Use update.ps1." }
if ($Root.TrimEnd('\') -match '^[A-Za-z]:$') { throw 'Put the course into a folder of its own, such as C:\LumenCourse\app. This script changes who may open the folder above "app".' }
$others = Get-ChildItem $Root -Force | Where-Object { $_.Name -notin 'app', 'node', 'data', 'service' }
if ($others) { throw "$Root holds other things: $($others.Name -join ', '). Put the course into a folder of its own." }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "Another program uses port $Port. Choose another one with -Port." }

function Get-CheckedFile([string]$Url, [string]$Hash, [string]$File) {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest $Url -OutFile $File -UseBasicParsing
    if ((Get-FileHash $File -Algorithm SHA256).Hash -ne $Hash) {
        Remove-Item $File
        throw "The file from $Url is not the expected one. It was deleted."
    }
}

New-Item -ItemType Directory -Force $Data, $ServiceDir | Out-Null

Write-Output '1 of 5: Node.js, only for this folder'
if (-not (Test-Path $Node)) {
    $zip = Join-Path $Root 'node.zip'
    $name = "node-$NodeVersion-win-x64"
    Get-CheckedFile "https://nodejs.org/dist/$NodeVersion/$name.zip" $NodeHash $zip
    Expand-Archive $zip $Root
    Rename-Item (Join-Path $Root $name) 'node'
    Remove-Item $zip
}
# npm.cmd looks for "node" in the PATH. This changes the PATH of this window only.
$env:Path = "$NodeDir;$env:Path"

Write-Output '2 of 5: Settings'
$settings = @("PORT=$Port", 'HOST=127.0.0.1', "PUBLIC_URL=$PublicUrl", "DATA_DIR=$($Data -replace '\\', '/')")
[IO.File]::WriteAllLines((Join-Path $App '.env'), $settings)

Write-Output '3 of 5: Building the course'
Invoke-Build

Write-Output '4 of 5: Service and account'
Get-CheckedFile $WrapperUrl $WrapperHash $ServiceExe
$xml = @"
<service>
  <id>$ServiceName</id>
  <name>Lumen course</name>
  <description>The digital literacy course on port $Port. Only programs on this machine can reach it.</description>
  <executable>$Node</executable>
  <arguments>--env-file=.env --disable-warning=ExperimentalWarning apps/server/src/main.ts</arguments>
  <workingdirectory>$App</workingdirectory>
  <startmode>Automatic</startmode>
  <priority>BelowNormal</priority>
  <stoptimeout>15 sec</stoptimeout>
  <onfailure action="restart" delay="10 sec" />
  <log mode="roll-by-size"><sizeThreshold>1024</sizeThreshold><keepFiles>5</keepFiles></log>
</service>
"@
[IO.File]::WriteAllText((Join-Path $ServiceDir "$ServiceName.xml"), $xml)
Invoke-Program $ServiceExe @('install')
# A virtual account: Windows makes it for this one service. It has no password, and nobody can sign in with it.
$account = "NT SERVICE\$ServiceName"
Invoke-Program 'sc.exe' @('config', $ServiceName, 'obj=', $account)

# Only administrators may change the program. The service may read it, and write only into "data" and "service".
$administrators = '*S-1-5-32-544:(OI)(CI)F'
$system = '*S-1-5-18:(OI)(CI)F'
Invoke-Program 'icacls.exe' @($Root, '/inheritance:r', '/grant:r', $administrators, $system, "${account}:(OI)(CI)RX", '/Q')
foreach ($folder in $Data, $ServiceDir) {
    Invoke-Program 'icacls.exe' @($folder, '/grant', "${account}:(OI)(CI)M", '/Q')
}

Write-Output '5 of 5: Start'
Start-Course
Write-Output 'Next: .\deploy\windows\invite.ps1 -Role learner -Name "..."   and then the tunnel (docs\DEPLOY.md).'
