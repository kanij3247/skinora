<#
  Manage Skinora's automatic start at Windows sign-in (Windows Task Scheduler).

  Run from the project folder in PowerShell:
    powershell -ExecutionPolicy Bypass -File scripts\windows\skinora-autostart-setup.ps1 -Action Status
  Actions:
    Enable   Create (or update) the "Skinora Auto-Start" task for your Windows user
             (runs at sign-in, then every 5 minutes to restart any server that is not running)
    Disable  Remove the task (does not stop servers that are already running)
    Status   Show the task, MongoDB, the two servers and the latest log lines
    Start    Run the task now (starts any server that is not running)
    Stop     Stop the Skinora backend and frontend (however they were started)

  No administrator rights are needed. Nothing in the project, database or .env is changed.
#>
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('Enable', 'Disable', 'Status', 'Start', 'Stop')]
  [string]$Action
)

$ErrorActionPreference = 'Stop'
$TaskName  = 'Skinora Auto-Start'
$Root      = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$AutoStart = Join-Path $PSScriptRoot 'skinora-autostart.ps1'
$MainLog   = Join-Path $Root 'logs\autostart.log'
$User      = "$env:USERDOMAIN\$env:USERNAME"

function Get-SkinoraTask { Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue }
function Get-Listener([int]$Port) { Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 }

switch ($Action) {

  'Enable' {
    # conhost --headless runs PowerShell without any window, so the 5-minute checks never flash on screen.
    $psArgs  = '-NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}"' -f $AutoStart
    $conhost = Join-Path $env:SystemRoot 'System32\conhost.exe'
    $taskAction = New-ScheduledTaskAction -Execute $conhost -Argument "--headless powershell.exe $psArgs" -WorkingDirectory $Root
    $trigger    = New-ScheduledTaskTrigger -AtLogOn -User $User
    $trigger.Delay = 'PT30S'   # give Windows and MongoDB 30 seconds after sign-in
    # A second trigger checks every 5 minutes (from now on, without end) while you are signed in, so an interrupted
    # start or a stopped server is fixed by itself. When both servers run, the check does nothing.
    $watch = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
    $trigger = @($trigger, $watch)
    $principal  = New-ScheduledTaskPrincipal -UserId $User -LogonType Interactive -RunLevel Limited
    $settings   = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
                    -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
    Register-ScheduledTask -TaskName $TaskName -Action $taskAction -Trigger $trigger -Principal $principal -Settings $settings `
      -Description 'Starts the Skinora backend (port 5000) and frontend (port 5173) in the background after MongoDB is running, at sign-in and again every 5 minutes if one is not running. Created by scripts\windows\skinora-autostart-setup.ps1.' `
      -Force | Out-Null
    Write-Host "Enabled: '$TaskName' will start Skinora about 30 seconds after $User signs in to Windows,"
    Write-Host 'and checks every 5 minutes that both servers are still running.'
  }

  'Disable' {
    if (Get-SkinoraTask) {
      Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
      Write-Host "Disabled: '$TaskName' was removed. Skinora will no longer start at sign-in."
      Write-Host 'Servers that are running now keep running until you stop them (use -Action Stop) or restart.'
    } else {
      Write-Host "'$TaskName' is not set up - nothing to disable."
    }
  }

  'Start' {
    if (-not (Get-SkinoraTask)) { throw "'$TaskName' is not set up. Run with -Action Enable first." }
    Start-ScheduledTask -TaskName $TaskName
    Write-Host "Started '$TaskName'. Give it up to a minute, then open http://localhost:5173 (check with -Action Status)."
  }

  'Stop' {
    # Find the processes listening on 5000/5173 and stop their whole Skinora process tree
    # (only node/cmd processes whose command line belongs to Skinora's dev scripts).
    $pattern = 'run dev:server|run dev:client|--prefix (server|client) run dev|--watch-path=src src/index\.js|vite\\bin\\vite\.js|vite --port 5173'
    $all = @{}; Get-CimInstance Win32_Process | ForEach-Object { $all[[int]$_.ProcessId] = $_ }
    $stopped = 0
    foreach ($port in 5000, 5173) {
      $l = Get-Listener $port
      if (-not $l) { Write-Host "Port $port`: nothing running"; continue }
      $top = $all[[int]$l.OwningProcess]
      if (-not $top -or $top.Name -ne 'node.exe') { Write-Host "Port $port is used by another program ($($top.Name)) - not touching it."; continue }
      while ($true) {
        $parent = $all[[int]$top.ParentProcessId]
        if ($parent -and $parent.Name -in 'node.exe', 'cmd.exe' -and $parent.CommandLine -match $pattern) { $top = $parent } else { break }
      }
      & taskkill.exe /PID $top.ProcessId /T /F | Out-Null
      Write-Host "Port $port`: stopped Skinora process tree (PID $($top.ProcessId))"
      $stopped++
    }
    if ($stopped) { Write-Host 'Skinora servers stopped. Start again with start-skinora.bat or -Action Start.' }
  }

  'Status' {
    $t = Get-SkinoraTask
    if ($t) {
      $info = $t | Get-ScheduledTaskInfo
      $res  = if ($info.LastTaskResult -eq 0) { '0 (success)' } elseif ($info.LastTaskResult -eq 267011) { 'never run yet' } else { $info.LastTaskResult }
      Write-Host ("Auto-start task : ENABLED ({0})  last run: {1}  result: {2}" -f $t.State, $info.LastRunTime, $res)
    } else {
      Write-Host 'Auto-start task : NOT SET UP (use -Action Enable)'
    }
    $svc = Get-Service MongoDB -ErrorAction SilentlyContinue
    Write-Host ('MongoDB service : {0}' -f $(if ($svc) { "$($svc.Status) (start type $($svc.StartType))" } else { 'NOT INSTALLED' }))
    foreach ($p in @(@{Port = 5000; Name = 'Backend '}, @{Port = 5173; Name = 'Frontend'})) {
      $l = Get-Listener $p.Port
      Write-Host ('{0}        : {1}' -f $p.Name, $(if ($l) { "running on http://localhost:$($p.Port)" } else { 'not running' }))
    }
    if (Test-Path $MainLog) {
      Write-Host "`nLast lines of logs\autostart.log:"
      Get-Content $MainLog -Tail 8 | ForEach-Object { Write-Host "  $_" }
    }
  }
}
