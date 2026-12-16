# =====================================================
# AL AHLY MOMKN UAT — BACKGROUND WATCHDOG & AUTO-RECOVERY
# Monitors port 8787 and automatically revives server if stopped
# =====================================================

$port = 8787
$serverScript = "C:\Users\mohamed.medhat\Desktop\AlAhlyMomkn-UAT\serve.ps1"

function Test-PortIsOpen([int]$p) {
    try {
        $tcp = New-Object System.Net.Sockets.TcpClient
        $iar = $tcp.BeginConnect("127.0.0.1", $p, $null, $null)
        $ok = $iar.AsyncWaitHandle.WaitOne(400)
        if ($ok) { $tcp.EndConnect($iar) }
        $tcp.Close()
        return $ok
    } catch {
        return $false
    }
}

while ($true) {
    if (-not (Test-PortIsOpen $port)) {
        # Check if serve.ps1 process exists
        $procs = Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like "*serve.ps1*" }
        if (-not $procs) {
            Start-Process powershell.exe -ArgumentList "-NonInteractive", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", "`"$serverScript`"" -WindowStyle Hidden
            Start-Sleep -Seconds 3
        }
    }
    Start-Sleep -Seconds 5
}
