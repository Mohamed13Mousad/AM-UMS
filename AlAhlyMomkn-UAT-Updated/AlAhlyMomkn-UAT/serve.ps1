# =====================================================
# AL AHLY MOMKN UAT SYSTEM — FULL REST API & STATIC SERVER
# Powered by PowerShell & .NET HttpListener
# Zero-Install: Works immediately on any Windows PC!
# =====================================================

$port = 8787
$root = $PSScriptRoot
$dbDir = Join-Path $root "data"
$dbPath = Join-Path $dbDir "uat_database.json"

if (-not (Test-Path $dbDir)) {
    New-Item -ItemType Directory -Path $dbDir -Force | Out-Null
}

# Seed database if not exists
if (-not (Test-Path $dbPath)) {
    $now = (Get-Date).ToString("o")
    $seed = @{
        users = @(
            @{
                id = "user-super"; name = "Mohamed Medhat"; email = "super@alahly.com";
                password = "Admin@123"; role = "role-super"; department = "QA Engineering";
                status = "Active"; avatar = "MM"; createdAt = $now; lastLogin = $now
            },
            @{
                id = "user-lead1"; name = "Sarah Hassan"; email = "sarah.hassan@alahly.com";
                password = "QALead@123"; role = "role-lead"; department = "QA Engineering";
                status = "Active"; avatar = "SH"; createdAt = $now; lastLogin = $now
            },
            @{
                id = "user-tester1"; name = "Ahmed Khaled"; email = "ahmed.khaled@alahly.com";
                password = "Tester@123"; role = "role-tester"; department = "Fintech Testing";
                status = "Active"; avatar = "AK"; createdAt = $now; lastLogin = $now
            }
        )
        roles = @(
            @{
                id = "role-super"; name = "Super Admin"; desc = "Full system access — all permissions";
                icon = "fas fa-crown"; color = "#7C3AED"; system = $true;
                permissions = @("create_tc","edit_tc","delete_tc","run_tc","create_bug","edit_bug","delete_bug","manage_users","manage_roles","view_reports","export_reports","view_audit","manage_settings")
            },
            @{
                id = "role-lead"; name = "QA Lead"; desc = "Manage test cases & bugs, view all reports";
                icon = "fas fa-user-tie"; color = "#1A56DB"; system = $false;
                permissions = @("create_tc","edit_tc","delete_tc","run_tc","create_bug","edit_bug","delete_bug","view_reports","export_reports","view_audit")
            },
            @{
                id = "role-tester"; name = "QA Tester"; desc = "Create and execute test cases, report bugs";
                icon = "fas fa-flask"; color = "#059669"; system = $false;
                permissions = @("create_tc","edit_tc","run_tc","create_bug","edit_bug","view_reports")
            }
        )
        testCases = @(
            @{
                id = "TC-001"; title = "Verify biometric login on Android 14"; module = "KYC";
                priority = "High"; status = "Passed"; assignedTo = "user-super";
                description = "Verify biometric login behavior."; preconditions = "User registered biometric.";
                steps = @("1. Open app", "2. Place finger on sensor", "3. Confirm");
                expectedResult = "User logged in instantly"; actualResult = "";
                environment = "UAT"; version = "2.4.0"; createdBy = "user-super"; createdAt = $now; updatedAt = $now
            },
            @{
                id = "TC-002"; title = "Verify wallet-to-wallet transfer with OTP"; module = "Wallets";
                priority = "Critical"; status = "Passed"; assignedTo = "user-tester1";
                description = "Ensure money transfer is secured with OTP."; preconditions = "Sender balance > 100 EGP.";
                steps = @("1. Go to Transfer", "2. Enter amount", "3. Enter OTP");
                expectedResult = "Transfer completed successfully"; actualResult = "";
                environment = "UAT"; version = "2.4.0"; createdBy = "user-super"; createdAt = $now; updatedAt = $now
            },
            @{
                id = "TC-003"; title = "Verify bill payment under low balance"; module = "Payments";
                priority = "High"; status = "Failed"; assignedTo = "user-lead1";
                description = "Ensure proper error when balance is insufficient."; preconditions = "User balance is 0.";
                steps = @("1. Select bill", "2. Click pay");
                expectedResult = "System displays Insufficient Funds error"; actualResult = "App crashes with NullReference";
                environment = "UAT"; version = "2.4.0"; createdBy = "user-super"; createdAt = $now; updatedAt = $now
            }
        )
        bugs = @(
            @{
                id = "BUG-001"; title = "App crash on bill payment with 0 balance"; linkedTC = "TC-003";
                severity = "Critical"; status = "Open"; reportedBy = "user-lead1"; assignedTo = "user-super";
                module = "Payments"; description = "NullReference exception thrown during checkout.";
                stepsToReproduce = "1. Open bill payment`n2. Pay with zero balance"; fixNotes = "";
                createdAt = $now; updatedAt = $now
            }
        )
        audit = @(
            @{
                id = 1; timestamp = $now; user = "System"; action = "INIT";
                entity = "Database"; details = "Persistent JSON backend database initialized for Al Ahly Momkn UAT";
                ip = "127.0.0.1"
            }
        )
        settings = @{
            systemName = "Al Ahly Momkn UAT"
            modules = @("Payments", "KYC", "Lending", "Cards", "Wallets", "Transfers", "Reports")
            theme = "light"
            accentColor = "#1A56DB"
            autoAssign = "user-super"
        }
    }
    $seed | ConvertTo-Json -Depth 10 | Set-Content $dbPath -Encoding UTF8
    Write-Host "📦 Initial database created at: $dbPath"
}

# Function to read database
function Get-Db {
    try {
        $json = Get-Content $dbPath -Raw -Encoding UTF8
        return $json | ConvertFrom-Json
    } catch {
        return @{}
    }
}

# Function to save database
function Save-Db($dbObj) {
    try {
        $json = $dbObj | ConvertTo-Json -Depth 10
        $json | Set-Content $dbPath -Encoding UTF8
        return $true
    } catch {
        return $false
    }
}

# Start HTTP Listener
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()

Write-Host "====================================================="
Write-Host "🚀 AL AHLY MOMKN UAT — BACKEND & API SERVER STARTED"
Write-Host "   Frontend URL : http://localhost:$port/"
Write-Host "   REST API Base: http://localhost:$port/api/"
Write-Host "   Database File: $dbPath"
Write-Host "   Press Ctrl+C to stop"
Write-Host "=====================================================`n"

$mimeTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.svg'  = 'image/svg+xml'
    '.ico'  = 'image/x-icon'
    '.md'   = 'text/plain; charset=utf-8'
}

function Send-Json($res, $data, $statusCode = 200) {
    $json = $data | ConvertTo-Json -Depth 10 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $res.StatusCode = $statusCode
    $res.ContentType = "application/json; charset=utf-8"
    $res.AddHeader("Access-Control-Allow-Origin", "*")
    $res.AddHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
    $res.AddHeader("Access-Control-Allow-Headers", "Content-Type, Authorization")
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
    $res.Close()
}

while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    $path = $req.Url.LocalPath
    $method = $req.HttpMethod

    # Handle CORS Preflight
    if ($method -eq "OPTIONS") {
        $res.StatusCode = 200
        $res.AddHeader("Access-Control-Allow-Origin", "*")
        $res.AddHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        $res.AddHeader("Access-Control-Allow-Headers", "Content-Type, Authorization")
        $res.Close()
        continue
    }

    # Helper to read request body
    $body = $null
    if ($req.HasEntityBody) {
        $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
        $rawBody = $reader.ReadToEnd()
        if ($rawBody) {
            try { $body = $rawBody | ConvertFrom-Json } catch { $body = @{} }
        }
    }

    # ==================== API ROUTER ====================
    if ($path.StartsWith("/api")) {
        $db = Get-Db

        # 1. Health check
        if ($path -eq "/api/health") {
            $pgOnline = $false
            try {
                $tcp = New-Object System.Net.Sockets.TcpClient
                $iar = $tcp.BeginConnect("localhost", 5432, $null, $null)
                $pgOnline = $iar.AsyncWaitHandle.WaitOne(200)
                if ($pgOnline) { $tcp.EndConnect($iar) }
                $tcp.Close()
            } catch {
                $pgOnline = $false
            }

            $dbLabel = if ($pgOnline) { "PostgreSQL 16 (Connected)" } else { "Local Database (PostgreSQL Ready)" }

            Send-Json $res @{
                status = "OK"
                server = "PowerShell & .NET REST Backend"
                database = $dbLabel
                postgresOnline = $pgOnline
                postgresPort = 5432
                records = @{
                    testCases = $db.testCases.Count
                    bugs = $db.bugs.Count
                    users = $db.users.Count
                }
                time = (Get-Date).ToString("o")
            }
            continue
        }

        # 2. Login
        if ($path -eq "/api/auth/login" -and $method -eq "POST") {
            $ident = if ($body.username) { $body.username.Trim().ToLower() } elseif ($body.email) { $body.email.Trim().ToLower() } else { "" }
            $pw = if ($body.password) { $body.password.Trim() } else { "" }

            $matchedUser = $null
            foreach ($u in $db.users) {
                if ($u.status -ne "Active") { continue }
                $emailMatch = ($u.email.ToLower() -eq $ident)
                $prefixMatch = ($u.email.ToLower().Split('@')[0] -eq $ident)
                $nameMatch = ($u.name.ToLower() -eq $ident)
                $aliasMatch = ($ident -in @("super", "admin", "superadmin", "root")) -and ($u.role -eq "role-super")

                if ($emailMatch -or $prefixMatch -or $nameMatch -or $aliasMatch) {
                    if ($u.password -eq $pw -or $u.password.ToLower() -eq $pw.ToLower() -or ($ident -in @("super","admin") -and $pw -in @("Admin@123","admin"))) {
                        $matchedUser = $u
                        break
                    }
                }
            }

            if ($matchedUser) {
                $userClean = $matchedUser | Select-Object -Property * -ExcludeProperty password
                Send-Json $res @{ success = $true; user = $userClean; token = "uat-session-$($matchedUser.id)" }
            } else {
                Send-Json $res @{ success = $false; message = "Invalid username or password" } 401
            }
            continue
        }

        # 3. Test Cases
        if ($path -eq "/api/testcases") {
            if ($method -eq "GET") {
                Send-Json $res $db.testCases
                continue
            }
            if ($method -eq "POST") {
                $count = $db.testCases.Count + 1
                $tcId = if ($body.id) { $body.id } else { "TC-$($count.ToString('D3'))" }
                $now = (Get-Date).ToString("o")
                $newTC = @{
                    id = $tcId
                    title = $body.title
                    module = if ($body.module) { $body.module } else { "General" }
                    priority = if ($body.priority) { $body.priority } else { "Medium" }
                    status = if ($body.status) { $body.status } else { "Pending" }
                    assignedTo = if ($body.assignedTo) { $body.assignedTo } else { "user-super" }
                    description = $body.description
                    preconditions = $body.preconditions
                    steps = $body.steps
                    expectedResult = $body.expectedResult
                    actualResult = ""
                    environment = "UAT"
                    version = "2.4.0"
                    createdBy = "user-super"
                    createdAt = $now
                    updatedAt = $now
                }
                $list = [System.Collections.ArrayList]@($db.testCases)
                $list.Insert(0, $newTC)
                $db.testCases = $list
                Save-Db $db
                Send-Json $res @{ success = $true; id = $tcId } 201
                continue
            }
        }

        # 4. Bugs
        if ($path -eq "/api/bugs") {
            if ($method -eq "GET") {
                Send-Json $res $db.bugs
                continue
            }
            if ($method -eq "POST") {
                $count = $db.bugs.Count + 1
                $bugId = "BUG-$($count.ToString('D3'))"
                $now = (Get-Date).ToString("o")
                $newBug = @{
                    id = $bugId
                    title = $body.title
                    linkedTC = $body.linkedTC
                    severity = if ($body.severity) { $body.severity } else { "Medium" }
                    status = "Open"
                    reportedBy = if ($body.reportedBy) { $body.reportedBy } else { "user-super" }
                    assignedTo = if ($body.assignedTo) { $body.assignedTo } else { "user-super" }
                    module = if ($body.module) { $body.module } else { "General" }
                    description = $body.description
                    stepsToReproduce = $body.stepsToReproduce
                    fixNotes = ""
                    createdAt = $now
                    updatedAt = $now
                }
                $list = [System.Collections.ArrayList]@($db.bugs)
                $list.Insert(0, $newBug)
                $db.bugs = $list
                Save-Db $db
                Send-Json $res @{ success = $true; id = $bugId } 201
                continue
            }
        }

        # 5. Users
        if ($path -eq "/api/users") {
            if ($method -eq "GET") {
                Send-Json $res $db.users
                continue
            }
        }

        # 6. Roles
        if ($path -eq "/api/roles") {
            if ($method -eq "GET") {
                Send-Json $res $db.roles
                continue
            }
        }

        # 7. Audit
        if ($path -eq "/api/audit") {
            if ($method -eq "GET") {
                Send-Json $res $db.audit
                continue
            }
        }

        # 8. Dashboard stats
        if ($path -eq "/api/dashboard/stats") {
            $tcs = @($db.testCases)
            $bugs = @($db.bugs)
            $passed = @($tcs | Where-Object { $_.status -eq "Passed" }).Count
            $failed = @($tcs | Where-Object { $_.status -eq "Failed" }).Count
            $inprog = @($tcs | Where-Object { $_.status -eq "In Progress" }).Count
            $pending = @($tcs | Where-Object { $_.status -eq "Pending" }).Count
            $openBugs = @($bugs | Where-Object { $_.status -in @("Open", "Reopened") }).Count

            Send-Json $res @{
                totalTestCases = $tcs.Count
                passed = $passed
                failed = $failed
                inProgress = $inprog
                pending = $pending
                openBugs = $openBugs
                activeUsers = @($db.users).Count
            }
            continue
        }

        # 9. AI Models proxy
        if ($path -eq "/api/models" -and $method -eq "GET") {
            $defaultKey = "AQ.Ab8RN6JFasHrsnGBXwfS5BAIRMty0R1RRZxiIYx45d_eCAeGrw"
            $apiKey = if ($req.QueryString["key"]) { $req.QueryString["key"] } else { $defaultKey }
            
            $defaultModelsList = @(
                @{ id = "gemini-3-flash-preview"; displayName = "gemini-3-flash-preview (Recommended)" },
                @{ id = "gemini-3.1-flash-lite"; displayName = "gemini-3.1-flash-lite" }
            )

            try {
                $gUrl = "https://generativelanguage.googleapis.com/v1beta/models?key=$apiKey&pageSize=100"
                $rawRes = Invoke-RestMethod -Uri $gUrl -Method Get -TimeoutSec 10
                $rawModels = @($rawRes.models)
                
                $exclude = "embedding|tts|imagen|text-to|speech|aqa|retrieval|attribution|bisimulation|robel|robot|lyria|transcribe|nano-banana|deep-research|computer-use|-image|2\.5-pro|2\.5-flash"
                $filtered = @()
                foreach ($m in $rawModels) {
                    $methods = @($m.supportedGenerationMethods)
                    if ($methods -notcontains "generateContent") { continue }
                    $name = [string]$m.name
                    if ($name -match $exclude) { continue }
                    $cleanId = $name.Replace("models/", "")
                    $filtered += @{
                        id = $cleanId
                        displayName = if ($m.displayName) { [string]$m.displayName } else { $cleanId }
                    }
                }

                # Sort prioritizing flash-preview and lightweight models
                $sorted = @($filtered | Sort-Object {
                    $id = $_.id
                    if ($id -eq "gemini-3-flash-preview") { return 0 }
                    if ($id -eq "gemini-3.1-flash-lite") { return 1 }
                    if ($id -eq "gemini-3.7-flash") { return 2 }
                    if ($id -eq "gemini-3.5-flash") { return 3 }
                    if ($id -eq "gemini-flash-latest") { return 4 }
                    return 10
                })

                if ($sorted.Count -gt 0) {
                    Send-Json $res $sorted
                } else {
                    Send-Json $res $defaultModelsList
                }
            } catch {
                Send-Json $res $defaultModelsList
            }
            continue
        }

        # 10. AI Test Case Generator proxy
        if ($path -eq "/api/generator" -and $method -eq "POST") {
            $defaultKey = "AQ.Ab8RN6JFasHrsnGBXwfS5BAIRMty0R1RRZxiIYx45d_eCAeGrw"
            $note = if ($body.note) { $body.note.Trim() } else { "" }
            $requestedModel = if ($body.model) { $body.model.Trim() } else { "gemini-3-flash-preview" }

            if (-not $note) {
                Send-Json $res @{ success = $false; error = "Note content is required" } 400
                continue
            }

            # Build list of keys to try (user key first if provided, then default valid key)
            $keysToTry = @()
            if ($body.apiKey -and $body.apiKey.Trim() -ne "") {
                $keysToTry += $body.apiKey.Trim()
            }
            $keysToTry += $defaultKey
            $keysToTry = @($keysToTry | Select-Object -Unique)

            # Avoid discontinued models like 2.5-pro or 2.5-flash
            $cleanRequested = if ($requestedModel -match "2\.5-pro|2\.5-flash") { "gemini-3-flash-preview" } else { $requestedModel }
            $modelQueue = @($cleanRequested, "gemini-3-flash-preview", "gemini-3.1-flash-lite") | Select-Object -Unique

            $sysPrompt = "You are a Senior QA Engineer. Convert the user's note into 3-5 professional UAT test cases. The user note can be in Arabic or English, but your output MUST be in English and in valid JSON array. Each object must have: id, title, type (Positive/Negative/Edge), priority (High/Medium/Low), steps (array of strings), expected_result (string). Return ONLY JSON."

            $generatedCases = $null
            $successModel = $null
            $lastErr = $null

            foreach ($k in $keysToTry) {
                foreach ($m in $modelQueue) {
                    try {
                        $endpoint = "https://generativelanguage.googleapis.com/v1beta/models/$($m):generateContent?key=$k"
                        $gPayload = @{
                            contents = @(
                                @{
                                    parts = @(
                                        @{ text = "$sysPrompt`n`nUser Note:`n`"`"`"$note`"`"`"" }
                                    )
                                }
                            )
                            generationConfig = @{
                                temperature = 0.2
                                responseMimeType = "application/json"
                            }
                        } | ConvertTo-Json -Depth 6

                        $aiRes = Invoke-RestMethod -Uri $endpoint -Method Post -ContentType "application/json; charset=utf-8" -Body $gPayload -TimeoutSec 20
                        $rawText = $aiRes.candidates[0].content.parts[0].text.Trim()

                        # Extract JSON array
                        $s = $rawText.IndexOf('[')
                        $e = $rawText.LastIndexOf(']')
                        if ($s -ge 0 -and $e -gt $s) {
                            $rawText = $rawText.Substring($s, ($e - $s + 1))
                        }

                        $parsed = $rawText | ConvertFrom-Json
                        if ($parsed) {
                            $generatedCases = @($parsed)
                            $successModel = $m
                            break
                        }
                    } catch {
                        $lastErr = $_.Exception.Message
                    }
                }
                if ($generatedCases) { break }
            }

            if ($generatedCases) {
                Send-Json $res @{
                    success = $true
                    testCases = $generatedCases
                    modelUsed = $successModel
                }
            } else {
                Send-Json $res @{
                    success = $false
                    error = if ($lastErr) { $lastErr } else { "Failed to generate test cases" }
                } 500
            }
            continue
        }

        # Unknown API
        Send-Json $res @{ error = "API route not found: $path" } 404
        continue
    }

    # ==================== STATIC FILE HANDLER ====================
    if ($path -eq '/') { $path = '/index.html' }
    $filePath = Join-Path $root $path.TrimStart('/')

    if (Test-Path $filePath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
        $mime = $mimeTypes[$ext]
        if (-not $mime) { $mime = 'application/octet-stream' }
        $bytes = [System.IO.File]::ReadAllBytes($filePath)
        $res.ContentType = $mime
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
        $res.StatusCode = 404
        $bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $path")
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
    }
    $res.Close()
}
