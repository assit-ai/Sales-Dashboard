param(
  [ValidateSet(30, 60)]
  [int]$IntervalMinutes = 30
)

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PythonExe = (Get-Command python -ErrorAction Stop).Source
$SyncScript = Join-Path $ScriptDir "poloxy_auto_sync.py"
$TaskName = "Paragon_SalesDashboard_PoloxyAutoSync"

$Action = New-ScheduledTaskAction -Execute $PythonExe -Argument "`"$SyncScript`" --once" -WorkingDirectory $ScriptDir
$Trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes) -RepetitionDuration (New-TimeSpan -Days 3650)
$Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable

Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings -Description "Auto-syncs Paragon Poloxy ERP Delivery Notes every $IntervalMinutes minutes and verifies new Customers, Sales Centers, and Products." -Force

Write-Host "✅ Scheduled Task '$TaskName' registered to run every $IntervalMinutes minutes." -ForegroundColor Green
