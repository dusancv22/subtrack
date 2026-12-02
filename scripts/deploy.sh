#!/bin/bash

# SubTrack Deployment Script
# Usage: ./scripts/deploy.sh [environment] [platform]
# Example: ./scripts/deploy.sh production vercel

set -e  # Exit on any error

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
ENVIRONMENT="${1:-staging}"
PLATFORM="${2:-auto}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Banner
echo "
╔══════════════════════════════════════╗
║           SubTrack Deployment        ║
║                                      ║
║  Environment: $ENVIRONMENT                   ║
║  Platform: $PLATFORM                      ║
║  Timestamp: $TIMESTAMP               ║
╚══════════════════════════════════════╝
"

# Validate environment parameter
if [[ ! "$ENVIRONMENT" =~ ^(development|staging|production)$ ]]; then
    log_error "Invalid environment: $ENVIRONMENT"
    log_info "Valid environments: development, staging, production"
    exit 1
fi

# Validate platform parameter
if [[ ! "$PLATFORM" =~ ^(auto|vercel|netlify|manual)$ ]]; then
    log_error "Invalid platform: $PLATFORM"
    log_info "Valid platforms: auto, vercel, netlify, manual"
    exit 1
fi

# Change to project root
cd "$PROJECT_ROOT"

# Pre-deployment checks
log_info "Running pre-deployment checks..."

# Check if we're in the right directory
if [[ ! -f "package.json" ]]; then
    log_error "package.json not found. Are you in the project root?"
    exit 1
fi

# Check Node.js version
if ! command -v node &> /dev/null; then
    log_error "Node.js is not installed"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2)
REQUIRED_NODE_VERSION="18.0.0"

if ! npx semver -r ">=$REQUIRED_NODE_VERSION" "$NODE_VERSION" &> /dev/null; then
    log_error "Node.js version $NODE_VERSION is not supported. Requires >= $REQUIRED_NODE_VERSION"
    exit 1
fi

log_success "Node.js version check passed ($NODE_VERSION)"

# Validate environment variables
log_info "Validating environment variables..."
if ! node scripts/validate-env.js "$ENVIRONMENT" --summary; then
    log_error "Environment validation failed"
    exit 1
fi

# Install dependencies
log_info "Installing dependencies..."
npm ci --silent
log_success "Dependencies installed"

# Run tests (skip for manual deployments)
if [[ "$PLATFORM" != "manual" ]]; then
    log_info "Running tests..."
    
    # Type checking
    log_info "Running TypeScript type check..."
    npm run typecheck
    log_success "TypeScript check passed"
    
    # Linting
    log_info "Running ESLint..."
    npm run lint
    log_success "Linting passed"
    
    # Unit tests
    log_info "Running unit tests..."
    npm run test:coverage -- --run
    log_success "Unit tests passed"
    
    # Integration tests
    log_info "Running integration tests..."
    npm run test:integration -- --run
    log_success "Integration tests passed"
    
    # Security audit
    log_info "Running security audit..."
    npm audit --audit-level=high
    log_success "Security audit passed"
fi

# Build application
log_info "Building application for $ENVIRONMENT..."

# Set environment variables for build
export NODE_ENV=production

# Load environment-specific variables
if [[ -f ".env.$ENVIRONMENT" ]]; then
    log_info "Loading environment variables from .env.$ENVIRONMENT"
    set -a  # automatically export all variables
    source ".env.$ENVIRONMENT"
    set +a
elif [[ -f ".env.local" && "$ENVIRONMENT" == "development" ]]; then
    log_info "Loading environment variables from .env.local"
    set -a
    source ".env.local"
    set +a
else
    log_warning "No environment file found for $ENVIRONMENT"
fi

# Build the application
npm run build
log_success "Build completed successfully"

# Build verification
log_info "Verifying build..."

# Check if dist directory exists
if [[ ! -d "dist" ]]; then
    log_error "Build directory 'dist' not found"
    exit 1
fi

# Check if index.html exists
if [[ ! -f "dist/index.html" ]]; then
    log_error "index.html not found in build output"
    exit 1
fi

# Check build size
BUILD_SIZE=$(du -sh dist | cut -f1)
log_info "Build size: $BUILD_SIZE"

# Security check - look for sensitive data in build
log_info "Running security check on build..."
if grep -r "test_key\|localhost\|example\|placeholder" dist/ --exclude-dir=node_modules 2>/dev/null; then
    log_error "Found potential sensitive data in build output"
    exit 1
fi

log_success "Build verification passed"

# Platform-specific deployment
case "$PLATFORM" in
    "auto")
        # Auto-detect platform based on configuration files
        if [[ -f "vercel.json" && -n "${VERCEL_TOKEN:-}" ]]; then
            PLATFORM="vercel"
        elif [[ -f "netlify.toml" && -n "${NETLIFY_AUTH_TOKEN:-}" ]]; then
            PLATFORM="netlify"
        else
            PLATFORM="manual"
        fi
        log_info "Auto-detected platform: $PLATFORM"
        ;;
esac

case "$PLATFORM" in
    "vercel")
        log_info "Deploying to Vercel..."
        
        # Check if Vercel CLI is installed
        if ! command -v vercel &> /dev/null; then
            log_info "Installing Vercel CLI..."
            npm install -g vercel
        fi
        
        # Deploy to Vercel
        if [[ "$ENVIRONMENT" == "production" ]]; then
            vercel --prod --confirm
        else
            vercel --confirm
        fi
        
        log_success "Deployed to Vercel"
        ;;
        
    "netlify")
        log_info "Deploying to Netlify..."
        
        # Check if Netlify CLI is installed
        if ! command -v netlify &> /dev/null; then
            log_info "Installing Netlify CLI..."
            npm install -g netlify-cli
        fi
        
        # Deploy to Netlify
        if [[ "$ENVIRONMENT" == "production" ]]; then
            netlify deploy --prod --dir=dist
        else
            netlify deploy --dir=dist
        fi
        
        log_success "Deployed to Netlify"
        ;;
        
    "manual")
        log_info "Manual deployment mode - build completed"
        log_info "Build artifacts are in the 'dist' directory"
        log_info "Upload the contents of 'dist' to your hosting provider"
        ;;
esac

# Post-deployment verification (if URL is available)
if [[ -n "${VITE_APP_URL:-}" && "$PLATFORM" != "manual" ]]; then
    log_info "Running post-deployment verification..."
    
    # Wait for deployment to be ready
    sleep 30
    
    # Health check
    if curl -f "${VITE_APP_URL}/health" > /dev/null 2>&1; then
        log_success "Health check passed"
    else
        log_warning "Health check failed or endpoint not available"
    fi
    
    # Performance check
    RESPONSE_TIME=$(curl -o /dev/null -s -w '%{time_total}' "${VITE_APP_URL}" || echo "failed")
    if [[ "$RESPONSE_TIME" != "failed" ]]; then
        log_info "Response time: ${RESPONSE_TIME}s"
        if (( $(echo "$RESPONSE_TIME > 3.0" | bc -l) )); then
            log_warning "Slow response time: ${RESPONSE_TIME}s"
        fi
    fi
fi

# Create deployment log
DEPLOY_LOG="deployments/deploy_${ENVIRONMENT}_${TIMESTAMP}.log"
mkdir -p deployments

cat > "$DEPLOY_LOG" << EOF
Deployment Log
==============
Environment: $ENVIRONMENT
Platform: $PLATFORM
Timestamp: $TIMESTAMP
Node Version: $NODE_VERSION
Build Size: $BUILD_SIZE
Git Commit: $(git rev-parse HEAD 2>/dev/null || echo "unknown")
Git Branch: $(git branch --show-current 2>/dev/null || echo "unknown")
User: $(whoami)
Status: SUCCESS
EOF

log_success "Deployment log saved to: $DEPLOY_LOG"

# Final success message
echo "
╔══════════════════════════════════════╗
║        🚀 DEPLOYMENT SUCCESSFUL!     ║
║                                      ║
║  Environment: $ENVIRONMENT                   ║
║  Platform: $PLATFORM                      ║
║  Build Size: $BUILD_SIZE                     ║
╚══════════════════════════════════════╝
"

if [[ -n "${VITE_APP_URL:-}" ]]; then
    log_success "Application URL: ${VITE_APP_URL}"
fi

log_info "Deployment completed at $(date)"