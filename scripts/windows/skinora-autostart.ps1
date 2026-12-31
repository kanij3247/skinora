<#
  Skinora auto-start — run hidden by Windows Task Scheduler when you sign in, and again every 5 minutes.

  1. If both servers are already running it does nothing (and writes nothing to the log).
  2. Waits for the MongoDB Windows service (up to 3 minutes after sign-in).
  3. Starts the backend  (npm run dev:server, port 5000) and the frontend (npm run dev:client, port 5173)
     together, if they are not already running. Starting both at once means one interrupted run can
     never leave the frontend unstarted; the next check (within 5 minutes) starts whatever is missing.

  Servers run hidden in the background. Their output goes to:
    logs\autostart.log   what this script did (start here when troubleshooting)
    logs\backend.log     backend messages
    logs\frontend.log    frontend messages

  It never changes code, data or settings, and never runs the seed command.
  Manage it with:  scripts\windows\skinora-autostart-setup.ps1
#>
param(
  [int]$MongoWaitSeconds = 180,
  [int]$ServerWaitSeconds = 90
)

$ErrorActionPreference = 'Stop'
$Root    = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$LogDir  = Join-Path $Root 'logs'
$MainLog = Join-Path $LogDir 'autostart.log'
$BackendLog  = Join-Path $LogDir 'backend.log'
$FrontendLog = Join-Path $LogDir 'frontend.log'

function Write-Log([string]$Message) {
  '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message | Add-Content -Path $MainLog -Encoding UTF8
}
function Limit-LogSize([string]$Path) {
  if ((Test-Path $Path) -and (Get-Item $Path).Length -gt 5MB) { Move-Item $Path "$Path.old" -Force }
}
function Test-PortListening([int]$Port) {
  [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}
function Wait-PortListening([int]$Port, [int]$Seconds) {
  for ($i = 0; $i -lt $Seconds; $i++) {
    if (Test-PortListening $Port) { return $true }
    Start-Sleep -Seconds 1
  }
  return $false
}
function Find-Npm {
  $cmd = Get-Command npm.cmd -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  foreach ($p in "$env:ProgramFiles\nodejs\npm.cmd", "$env:APPDATA\npm\npm.cmd") { if (Test-Path $p) { return $p } }
  return $null
}
# A Skinora server process that exists but does not listen (still starting, or stopped by a code error
# and waiting for a file change). Starting a second copy then would only cause a port conflict.
function Test-ServerProcess([string]$Pattern) {
  [bool](Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -match $Pattern })
}
$Servers = @(
  @{ Name = 'Backend';  Port = 5000; Script = 'dev:server'; Log = $BackendLog;  Pattern = '--watch-path=src src/index\.js' },
  @{ Name = 'Frontend'; Port = 5173; Script = 'dev:client'; Log = $FrontendLog; Pattern = 'vite\.js"? --port 5173|vite --port 5173' }
)

function Start-HiddenServer([string]$Npm, [string]$Script, [string]$LogFile) {
  Limit-LogSize $LogFile
  Add-Content -Path $LogFile -Encoding UTF8 -Value ("`r`n===== {0}  npm run {1} =====" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Script)
  # cmd keeps running for as long as the server does; output is appended to the log file
  $cmdLine = '/d /s /c ""{0}" run {1} >> "{2}" 2>&1"' -f $Npm, $Script, $LogFile
  Start-Process -FilePath $env:ComSpec -ArgumentList $cmdLine -WorkingDirectory $Root -WindowStyle Hidden | Out-Null
}

function Invoke-AutoStart {
  # The regular checks stay silent while everything runs.
  $missing = @($Servers | Where-Object { -not (Test-PortListening $_.Port) })
  if ($missing.Count -eq 0) { return 0 }

  New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
  Limit-LogSize $MainLog
  Write-Log ('---------------- Skinora auto-start (not running: {0}) ----------------' -f (($missing | ForEach-Object Name) -join ', '))

  # --- 1. MongoDB ---
  $svc = Get-Service -Name MongoDB -ErrorAction SilentlyContinue
  if (-not $svc) {
    Write-Log 'ERROR: The MongoDB Windows service is not installed. Servers were NOT started.'
    return 1
  }
  $mongoOk = $false
  for ($i = 0; $i -lt $MongoWaitSeconds; $i += 2) {
    $svc.Refresh()
    if ($svc.Status -eq 'Running' -and (Test-PortListening 27017)) { $mongoOk = $true; break }
    Start-Sleep -Seconds 2
  }
  if (-not $mongoOk) {
    Write-Log ("ERROR: MongoDB is not running after {0} seconds (service status: {1}). Servers were NOT started. Start the 'MongoDB Server' service, then run the task again." -f $MongoWaitSeconds, $svc.Status)
    return 1
  }
  Write-Log 'OK    MongoDB is running'

  # --- prerequisites ---
  $npm = Find-Npm
  if (-not $npm) { Write-Log 'ERROR: npm (Node.js) was not found. Servers were NOT started.'; return 1 }
  foreach ($need in 'server\node_modules', 'client\node_modules', 'server\.env') {
    if (-not (Test-Path (Join-Path $Root $need))) { Write-Log "ERROR: $need is missing. Servers were NOT started (see README.md)."; return 1 }
  }

  # --- 2. Start every missing server first, then wait for them ---
  $started = @()
  foreach ($s in $missing) {
    if (Test-ServerProcess $s.Pattern) {
      Write-Log ("WAIT  {0} process exists but is not on port {1} yet (still starting, or stopped by an error - see logs\{2})" -f $s.Name, $s.Port, (Split-Path $s.Log -Leaf))
      continue
    }
    Start-HiddenServer -Npm $npm -Script $s.Script -LogFile $s.Log
    Write-Log ("START {0} (npm run {1})" -f $s.Name, $s.Script)
    $started += $s
  }

  $code = 0
  foreach ($s in $started) {
    if (Wait-PortListening $s.Port $ServerWaitSeconds) { Write-Log ("OK    {0} running on http://localhost:{1}" -f $s.Name, $s.Port) }
    else { Write-Log ("ERROR: {0} did not start within {1} seconds - see logs\{2}" -f $s.Name, $ServerWaitSeconds, (Split-Path $s.Log -Leaf)); $code = 1 }
  }
  if ($code -eq 0) { Write-Log 'DONE  Open http://localhost:5173 in your browser' }
  return $code
}

# Only one copy of this script may run at a time (prevents duplicate servers)
$mutex = New-Object System.Threading.Mutex($false, 'Local\SkinoraAutoStart')
if (-not $mutex.WaitOne(0)) { exit 0 }
$code = 1
try {
  $code = Invoke-AutoStart
} catch {
  try { Write-Log ("ERROR: " + $_.Exception.Message) } catch {}
} finally {
  $mutex.ReleaseMutex()
  $mutex.Dispose()
}
exit $code
