#!/bin/bash

# SubTrack Database Setup Script
# This script sets up the local SubTrack database (schema and demo data)

echo "🚀 Starting SubTrack Database Setup..."

# Check if Docker is running
echo "📋 Checking Docker status..."
if ! docker version > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop and try again."
    exit 1
fi
echo "✅ Docker is running"

# Start Supabase local services
echo "📋 Starting Supabase services..."
if ! supabase start; then
    echo "❌ Failed to start Supabase services"
    exit 1
fi
echo "✅ Supabase services started successfully"

# Reset database to apply all migrations
echo "📋 Applying database migrations..."
if ! supabase db reset; then
    echo "❌ Failed to apply database migrations"
    exit 1
fi
echo "✅ Database migrations applied successfully"

# Check Supabase status
echo "📋 Checking final status..."
supabase status

echo ""
echo "🎉 SubTrack Database Setup Complete!"
echo "📊 Supabase Studio: http://127.0.0.1:54323"
echo "🗄️  Database URL: shown as 'DB URL' by supabase status"
echo "🔑 API URL: http://127.0.0.1:54321"
echo ""
echo "📖 Next steps:"
echo "   1. Open Supabase Studio to explore the database schema"
echo "   2. Copy the API URL and anon key from supabase status into .env"
echo "   3. Run npm run dev and sign in with the demo account (see README)"