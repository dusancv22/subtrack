#!/bin/sh

# Docker health check script for SubTrack
# Checks if the application is responding correctly

set -e

# Health check URL
HEALTH_URL="http://localhost:80/health"
APP_URL="http://localhost:80/"

# Check if nginx is running
if ! pgrep nginx > /dev/null; then
    echo "❌ Nginx is not running"
    exit 1
fi

# Check health endpoint
if ! curl -f -s "$HEALTH_URL" > /dev/null; then
    echo "❌ Health endpoint is not responding"
    exit 1
fi

# Check main application
if ! curl -f -s "$APP_URL" > /dev/null; then
    echo "❌ Main application is not responding"
    exit 1
fi

# Check response time
RESPONSE_TIME=$(curl -o /dev/null -s -w '%{time_total}' "$APP_URL")

# Convert to milliseconds for easier comparison
RESPONSE_TIME_MS=$(echo "$RESPONSE_TIME * 1000" | bc -l 2>/dev/null || echo "0")
RESPONSE_TIME_MS=${RESPONSE_TIME_MS%.*} # Remove decimal part

if [ "$RESPONSE_TIME_MS" -gt 3000 ]; then
    echo "⚠️ Slow response time: ${RESPONSE_TIME}s"
fi

echo "✅ Health check passed (${RESPONSE_TIME}s)"
exit 0