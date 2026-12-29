<#
Takes reference pictures of real Windows 11 windows for the /dev/parity page.

Run it in Windows Sandbox or in a fresh local account, so that no personal
data is in the pictures. Before you start:
  1. Settings > System > Display: set Scale to 100%.
  2. Settings > Personalization > Colors: set "Choose your mode" to Light.
  3. Close every window except this one, and do not touch the PC while it runs.

  powershell -ExecutionPolicy Bypass -File tools\capture-reference.ps1

Pictures go to reference\windows. That folder is not in git.
#>
param(
  [string]$Out = (Join-Path $PSScriptRoot '..\reference\windows'),
  [int]$Width = 1000,
  [int]$Height = 640
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class Win {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int hh, bool repaint);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int attr, out RECT r, int size);
}
'@
[void][Win]::SetProcessDPIAware()

$cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
$build = '{0}-{1}.{2}' -f $cv.DisplayVersion, $cv.CurrentBuildNumber, $cv.UBR
$theme = Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize'
if ($theme.AppsUseLightTheme -ne 1) { throw 'Light mode is off. Turn it on in Settings > Personalization > Colors, then run this again.' }
$dpi = (Get-ItemProperty 'HKCU:\Control Panel\Desktop\WindowMetrics').AppliedDPI
if ($dpi -and $dpi -ne 96) { throw "Scale is $([int]($dpi / 96 * 100))%. Set it to 100% in Settings > System > Display, sign out and in, then run this again." }

New-Item -ItemType Directory -Force -Path $Out | Out-Null
$console = [Win]::GetForegroundWindow()
$taken = @()

function Save-Area([int]$x, [int]$y, [int]$w, [int]$h, [string]$name) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen($x, $y, 0, 0, (New-Object System.Drawing.Size $w, $h))
  $file = Join-Path $Out "$name.png"
  $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  $script:taken += [ordered]@{ name = $name; file = "$name.png"; width = $w; height = $h }
  Write-Host "  saved $name.png ($w x $h)"
}

function Wait-NewWindow([IntPtr]$before) {
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Milliseconds 200
    $now = [Win]::GetForegroundWindow()
    if ($now -ne [IntPtr]::Zero -and $now -ne $before) { return $now }
  }
  return [IntPtr]::Zero
}

function Save-Window([string]$name, [string]$file, [string]$arguments, [switch]$KeepSize) {
  Write-Host $name
  $before = [Win]::GetForegroundWindow()
  if ($arguments) { Start-Process $file -ArgumentList $arguments } else { Start-Process $file }
  $h = Wait-NewWindow $before
  if ($h -eq [IntPtr]::Zero) { Write-Warning "$name did not open. Skipped."; return }
  if (-not $KeepSize) { [void][Win]::MoveWindow($h, 60, 40, $Width, $Height, $true) }
  Start-Sleep -Milliseconds 1800
  $r = New-Object Win+RECT
  # 9 = DWMWA_EXTENDED_FRAME_BOUNDS: the visible window without its shadow
  [void][Win]::DwmGetWindowAttribute($h, 9, [ref]$r, 16)
  Save-Area $r.Left $r.Top ($r.Right - $r.Left) ($r.Bottom - $r.Top) $name
  [void][Win]::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
  Start-Sleep -Milliseconds 700
  [void][Win]::SetForegroundWindow($console)
  Start-Sleep -Milliseconds 300
}

function Send-WinKey([byte]$key) {
  [Win]::keybd_event(0x5B, 0, 0, [UIntPtr]::Zero)
  if ($key) { [Win]::keybd_event($key, 0, 0, [UIntPtr]::Zero); [Win]::keybd_event($key, 0, 2, [UIntPtr]::Zero) }
  [Win]::keybd_event(0x5B, 0, 2, [UIntPtr]::Zero)
}

function Save-Screen([string]$name, [byte]$key) {
  Write-Host $name
  Send-WinKey $key
  Start-Sleep -Milliseconds 1800
  $s = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  Save-Area $s.Left $s.Top $s.Width $s.Height $name
  [System.Windows.Forms.SendKeys]::SendWait('{ESC}')
  Start-Sleep -Milliseconds 600
}

# A neutral folder with a few files, so File Explorer has something to show.
$demo = Join-Path $env:TEMP 'Lumen reference'
New-Item -ItemType Directory -Force -Path (Join-Path $demo 'Invoices') | Out-Null
Set-Content (Join-Path $demo 'Price list 2027.txt') 'Bread flour 16 kg'
Set-Content (Join-Path $demo 'Delivery notes.txt') 'Leave at the side door.'

[void][Win]::ShowWindow($console, 6)
Start-Sleep -Milliseconds 600
Save-Screen 'desktop' 0x44          # Win+D
Save-Screen 'start' 0               # Win
Save-Screen 'search' 0x53           # Win+S
Save-Screen 'quick-settings' 0x41   # Win+A
Save-Screen 'notifications' 0x4E    # Win+N

Save-Window 'explorer-home' 'explorer.exe' 'shell:::{f874310e-b6b7-47dc-bc84-b9e6b38f5903}'
Save-Window 'explorer-folder' 'explorer.exe' "`"$demo`""
Save-Window 'explorer-this-pc' 'explorer.exe' 'shell:MyComputerFolder'
Save-Window 'explorer-recycle-bin' 'explorer.exe' 'shell:RecycleBinFolder'
Save-Window 'notepad' 'notepad.exe'

$pages = [ordered]@{
  'settings-home' = 'ms-settings:'
  'settings-update' = 'ms-settings:windowsupdate'
  'settings-printers' = 'ms-settings:printers'
  'settings-bluetooth' = 'ms-settings:bluetooth'
  'settings-network' = 'ms-settings:network-status'
  'settings-display' = 'ms-settings:display'
  'settings-storage' = 'ms-settings:storagesense'
  'settings-power' = 'ms-settings:powersleep'
  'settings-apps' = 'ms-settings:appsfeatures'
  'settings-startup' = 'ms-settings:startupapps'
  'settings-signin' = 'ms-settings:signinoptions'
  'settings-privacy' = 'ms-settings:privacy'
  'settings-microphone' = 'ms-settings:privacy-microphone'
  'settings-accessibility' = 'ms-settings:easeofaccess'
  'settings-text-size' = 'ms-settings:easeofaccess-display'
}
foreach ($p in $pages.GetEnumerator()) { Save-Window $p.Key $p.Value }

Save-Window 'task-manager' 'taskmgr.exe'
Save-Window 'windows-security' 'windowsdefender:'
Save-Window 'snipping-tool' 'SnippingTool.exe' -KeepSize

Remove-Item -Recurse -Force $demo
[ordered]@{ build = $build; taken = (Get-Date -Format 'yyyy-MM-dd'); windows = $taken } |
  ConvertTo-Json -Depth 4 | Set-Content -Encoding UTF8 (Join-Path $Out 'index.json')
[void][Win]::ShowWindow($console, 9)
Write-Host "Done. Windows $build, $($taken.Count) pictures in $((Resolve-Path $Out).Path)"
Write-Host 'Look through them once before you copy them anywhere: nothing personal should be visible.'
