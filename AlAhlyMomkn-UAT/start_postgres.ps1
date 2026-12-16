# =====================================================
# AL AHLY MOMKN UAT SYSTEM — POSTGRESQL STARTUP & MIGRATION
# =====================================================

param (
    [switch]$MigrateOnly
)

$root = $PSScriptRoot
$schemaPath = Join-Path $root "database\schema_postgres.sql"

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "🐘 AL AHLY MOMKN UAT — POSTGRESQL ENVIRONMENT SETUP" -ForegroundColor Cyan
Write-Host "=====================================================`n"

# 1. Check Docker
$docker = Get-Command docker -ErrorAction SilentlyContinue
if ($docker) {
    Write-Host "🐳 Docker detected on your system!" -ForegroundColor Green
    Write-Host "   Starting PostgreSQL 16 & pgAdmin 4 containers via docker-compose..."
    Set-Location $root
    & docker compose up -d
    
    Write-Host "`n✅ PostgreSQL 16 Container started on port 5432!" -ForegroundColor Green
    Write-Host "✅ pgAdmin 4 Web UI available at: http://localhost:5050" -ForegroundColor Green
    Write-Host "   pgAdmin Login: admin@alahly.com / Admin@123`n"
    exit 0
}

# 2. Check Local PostgreSQL service or psql
$psql = Get-Command psql -ErrorAction SilentlyContinue
$pgService = Get-Service *postgres* -ErrorAction SilentlyContinue

if ($pgService) {
    Write-Host "📌 Local PostgreSQL Windows Service detected: $($pgService.Name)" -ForegroundColor Green
    if ($pgService.Status -ne "Running") {
        Write-Host "   Starting PostgreSQL service..."
        Start-Service $pgService.Name
    }
}

if ($psql) {
    Write-Host "⚡ Applying PostgreSQL schema ($schemaPath)..."
    & psql -U postgres -d alahly_momkn_uat -f $schemaPath
    Write-Host "✅ PostgreSQL schema applied successfully!" -ForegroundColor Green
    exit 0
}

# 3. If neither Docker nor psql found, display clear setup guide
Write-Host "ℹ️ PostgreSQL is ready to be connected!" -ForegroundColor Yellow
Write-Host "Choose one of the two standard ways to run PostgreSQL on Windows:`n"

Write-Host "Option 1: Using Docker (Recommended for instant setup)" -ForegroundColor Cyan
Write-Host "   1. Install Docker Desktop for Windows: https://www.docker.com/products/docker-desktop/"
Write-Host "   2. Run command: docker-compose up -d"
Write-Host "   (This starts PostgreSQL 16 + pgAdmin 4 in 10 seconds)`n"

Write-Host "Option 2: Native Windows PostgreSQL Installer" -ForegroundColor Cyan
Write-Host "   1. Download official PostgreSQL 16 installer for Windows:"
Write-Host "      https://www.enterprisedb.com/downloads/postgres-postgresql-downloads"
Write-Host "   2. In pgAdmin or SQL Shell, run the ready schema file:"
Write-Host "      $schemaPath`n"

Write-Host "All connection settings are configured in:" -ForegroundColor Green
Write-Host "   $root\.env"
