# =====================================================
# AL AHLY MOMKN UAT — MIGRATE JSON DATABASE TO POSTGRESQL
# Automatically reads data/uat_database.json and generates
# ready-to-run PostgreSQL INSERT script or executes it directly.
# =====================================================

param (
    [string]$DbName = "alahly_momkn_uat",
    [string]$DbUser = "postgres",
    [string]$DbHost = "localhost",
    [int]$DbPort = 5432,
    [switch]$ExecuteNow
)

$scriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
if (-not $scriptDir) { $scriptDir = "C:\Users\mohamed.medhat\Desktop\AlAhlyMomkn-UAT\database" }
$root = Split-Path -Parent $scriptDir
$jsonPath = Join-Path $root "data\uat_database.json"
$outSql = Join-Path $root "data\seed_data_postgres.sql"

if (-not (Test-Path $jsonPath)) {
    Write-Error "JSON database not found at $jsonPath"
    exit 1
}

Write-Host "📦 Reading UAT JSON database from: $jsonPath"
$raw = Get-Content $jsonPath -Raw -Encoding UTF8
$db = $raw | ConvertFrom-Json

function Escape-Sql([string]$str) {
    if ($null -eq $str) { return "NULL" }
    $escaped = $str.Replace("'", "''")
    return "'$escaped'"
}

$sb = [System.Text.StringBuilder]::new()
[void]$sb.AppendLine("-- =====================================================")
[void]$sb.AppendLine("-- AL AHLY MOMKN UAT — AUTOMATED POSTGRESQL DATA DUMP")
[void]$sb.AppendLine("-- Generated at: $(Get-Date -Format 'o')")
[void]$sb.AppendLine("-- =====================================================`n")
[void]$sb.AppendLine("BEGIN;`n")

# 1. ROLES
Write-Host "➡️ Exporting Roles ($(@($db.roles).Count))..."
foreach ($r in $db.roles) {
    $permJson = ($r.permissions | ConvertTo-Json -Compress).Replace("'", "''")
    $id = Escape-Sql $r.id
    $name = Escape-Sql $r.name
    $desc = Escape-Sql $r.desc
    $icon = Escape-Sql $r.icon
    $color = Escape-Sql $r.color
    $sys = if ($r.system) { "true" } else { "false" }

    [void]$sb.AppendLine("INSERT INTO roles (id, name, description, icon, color, is_system, permissions) VALUES ($id, $name, $desc, $icon, $color, $sys, '$permJson'::jsonb) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, permissions = EXCLUDED.permissions;")
}
[void]$sb.AppendLine("")

# 2. USERS
Write-Host "➡️ Exporting Users ($(@($db.users).Count))..."
foreach ($u in $db.users) {
    $id = Escape-Sql $u.id
    $name = Escape-Sql $u.name
    $email = Escape-Sql $u.email
    $pw = Escape-Sql $u.password
    $role = Escape-Sql $u.role
    $dept = Escape-Sql $u.department
    $status = Escape-Sql $u.status
    $avatar = Escape-Sql $u.avatar
    $created = if ($u.createdAt) { Escape-Sql $u.createdAt } else { "NOW()" }
    $lastLogin = if ($u.lastLogin) { Escape-Sql $u.lastLogin } else { "NOW()" }

    [void]$sb.AppendLine("INSERT INTO users (id, name, email, password, role_id, department, status, avatar, created_at, last_login) VALUES ($id, $name, $email, $pw, $role, $dept, $status, $avatar, $created, $lastLogin) ON CONFLICT (id) DO NOTHING;")
}
[void]$sb.AppendLine("")

# 3. TEST CASES
Write-Host "➡️ Exporting Test Cases ($(@($db.testCases).Count))..."
foreach ($t in $db.testCases) {
    $rawSteps = if ($t.steps) { @($t.steps) } else { @() }
    $stepsJson = if ($rawSteps.Count -gt 0) { ($rawSteps | ConvertTo-Json -Compress).Replace("'", "''") } else { "[]" }
    $id = Escape-Sql $t.id
    $title = Escape-Sql $t.title
    $module = Escape-Sql $t.module
    $priority = Escape-Sql $t.priority
    $status = Escape-Sql $t.status
    $assigned = if ($t.assignedTo) { Escape-Sql $t.assignedTo } else { "NULL" }
    $desc = Escape-Sql $t.description
    $pre = Escape-Sql $t.preconditions
    $exp = Escape-Sql $t.expectedResult
    $act = Escape-Sql $t.actualResult
    $env = if ($t.environment) { Escape-Sql $t.environment } else { "'UAT'" }
    $ver = if ($t.version) { Escape-Sql $t.version } else { "'2.4.0'" }
    $createdBy = if ($t.createdBy) { Escape-Sql $t.createdBy } else { "'user-super'" }
    $created = if ($t.createdAt) { Escape-Sql $t.createdAt } else { "NOW()" }
    $updated = if ($t.updatedAt) { Escape-Sql $t.updatedAt } else { "NOW()" }

    [void]$sb.AppendLine("INSERT INTO test_cases (id, title, module, priority, status, assigned_to, description, preconditions, steps, expected_result, actual_result, environment, version, created_by, created_at, updated_at) VALUES ($id, $title, $module, $priority, $status, $assigned, $desc, $pre, '$stepsJson'::jsonb, $exp, $act, $env, $ver, $createdBy, $created, $updated) ON CONFLICT (id) DO NOTHING;")
}
[void]$sb.AppendLine("")

# 4. BUGS
Write-Host "➡️ Exporting Bugs ($(@($db.bugs).Count))..."
foreach ($b in $db.bugs) {
    $id = Escape-Sql $b.id
    $title = Escape-Sql $b.title
    $linked = if ($b.linkedTC) { Escape-Sql $b.linkedTC } else { "NULL" }
    $sev = Escape-Sql $b.severity
    $status = Escape-Sql $b.status
    $rep = if ($b.reportedBy) { Escape-Sql $b.reportedBy } else { "'user-super'" }
    $ass = if ($b.assignedTo) { Escape-Sql $b.assignedTo } else { "'user-super'" }
    $mod = if ($b.module) { Escape-Sql $b.module } else { "'General'" }
    $desc = Escape-Sql $b.description
    $steps = Escape-Sql $b.stepsToReproduce
    $notes = Escape-Sql $b.fixNotes
    $created = if ($b.createdAt) { Escape-Sql $b.createdAt } else { "NOW()" }
    $updated = if ($b.updatedAt) { Escape-Sql $b.updatedAt } else { "NOW()" }

    [void]$sb.AppendLine("INSERT INTO bugs (id, title, linked_tc, severity, status, reported_by, assigned_to, module, description, steps_to_reproduce, fix_notes, created_at, updated_at) VALUES ($id, $title, $linked, $sev, $status, $rep, $ass, $mod, $desc, $steps, $notes, $created, $updated) ON CONFLICT (id) DO NOTHING;")
}
[void]$sb.AppendLine("")

# 5. SETTINGS
Write-Host "➡️ Exporting Settings..."
if ($db.settings) {
    $settingJson = ($db.settings | ConvertTo-Json -Compress).Replace("'", "''")
    [void]$sb.AppendLine("INSERT INTO settings (key, value) VALUES ('system', '$settingJson'::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;")
}
[void]$sb.AppendLine("")

# 6. AUDIT
Write-Host "➡️ Exporting Audit Logs ($(@($db.audit).Count))..."
foreach ($a in $db.audit) {
    $time = if ($a.timestamp) { Escape-Sql $a.timestamp } else { "NOW()" }
    $user = if ($a.user) { Escape-Sql $a.user } else { "'System'" }
    $act = Escape-Sql $a.action
    $ent = Escape-Sql $a.entity
    $det = Escape-Sql $a.details
    $ip = if ($a.ip) { Escape-Sql $a.ip } else { "'127.0.0.1'" }

    [void]$sb.AppendLine("INSERT INTO audit_logs (timestamp, user_name, action, entity, details, ip) VALUES ($time, $user, $act, $ent, $det, $ip);")
}

[void]$sb.AppendLine("`nCOMMIT;")

$targetDir = Split-Path $outSql
if (-not (Test-Path $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}

$sb.ToString() | Out-File -FilePath $outSql -Encoding utf8 -Force

Write-Host "`n✅ PostgreSQL dump created successfully at:"
Write-Host "   $outSql" -ForegroundColor Green

if ($ExecuteNow) {
    $psql = Get-Command psql -ErrorAction SilentlyContinue
    if ($psql) {
        Write-Host "🚀 Executing dump directly into PostgreSQL database '$DbName'..."
        & psql -h $DbHost -p $DbPort -U $DbUser -d $DbName -f $outSql
        Write-Host "🎉 PostgreSQL migration completed!" -ForegroundColor Green
    } else {
        Write-Warning "'psql' command line tool was not found in PATH. You can run the generated SQL manually in pgAdmin, DBeaver, or psql:"
        Write-Host "   psql -h $DbHost -U $DbUser -d $DbName -f `"$outSql`"" -ForegroundColor Yellow
    }
}
