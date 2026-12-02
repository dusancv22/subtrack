# SubTrack Database Setup Script
# This script sets up the local SubTrack database (schema and demo data)

Write-Host "🚀 Starting SubTrack Database Setup..." -ForegroundColor Green

# Check if Docker is running
Write-Host "📋 Checking Docker status..." -ForegroundColor Yellow
try {
    docker version | Out-Null
    Write-Host "✅ Docker is running" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker is not running. Please start Docker Desktop and try again." -ForegroundColor Red
    exit 1
}

# Start Supabase local services
Write-Host "📋 Starting Supabase services..." -ForegroundColor Yellow
try {
    supabase start
    Write-Host "✅ Supabase services started successfully" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to start Supabase services" -ForegroundColor Red
    Write-Host "Error: $_" -ForegroundColor Red
    exit 1
}

# Reset database to apply all migrations
Write-Host "📋 Applying database migrations..." -ForegroundColor Yellow
try {
    supabase db reset
    Write-Host "✅ Database migrations applied successfully" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to apply database migrations" -ForegroundColor Red
    Write-Host "Error: $_" -ForegroundColor Red
    exit 1
}

# Check Supabase status
Write-Host "📋 Checking final status..." -ForegroundColor Yellow
supabase status

Write-Host ""
Write-Host "🎉 SubTrack Database Setup Complete!" -ForegroundColor Green
Write-Host "📊 Supabase Studio: http://127.0.0.1:54323" -ForegroundColor Cyan
Write-Host "🗄️  Database URL: shown as 'DB URL' by supabase status" -ForegroundColor Cyan
Write-Host "🔑 API URL: http://127.0.0.1:54321" -ForegroundColor Cyan
Write-Host ""
Write-Host "📖 Next steps:" -ForegroundColor Yellow
Write-Host "   1. Open Supabase Studio to explore the database schema"
Write-Host "   2. Copy the API URL and anon key from supabase status into .env"
Write-Host "   3. Run npm run dev and sign in with the demo account (see README)"