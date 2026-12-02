# SubTrack Deployment Guide

This guide covers deploying SubTrack to production with Supabase, security configuration and monitoring.

> **Note:** parts of this guide were written while the app still used Clerk for sign-in. SubTrack now uses Supabase Auth only, so skip any Clerk step or `VITE_CLERK_*` / `CLERK_*` variable below. The only required variables are `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (see [`.env.example`](../../.env.example) and [ENVIRONMENT_SETUP.md](../development/ENVIRONMENT_SETUP.md)).

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Configuration](#environment-configuration)
3. [Platform-Specific Deployment](#platform-specific-deployment)
4. [Security Configuration](#security-configuration)
5. [Monitoring and Health Checks](#monitoring-and-health-checks)
6. [CI/CD Pipeline](#cicd-pipeline)
7. [Troubleshooting](#troubleshooting)
8. [Best Practices](#best-practices)

## Prerequisites

### Required Accounts and Services

- **GitHub Account**: For code repository and CI/CD
- **Supabase Account**: For authentication, database and backend services (production project)
- **Deployment Platform**: Choose one:
  - Vercel (recommended for simplicity)
  - Netlify (alternative static hosting)
  - Custom hosting (Docker/VPS)

### Local Development Requirements

- Node.js 18+ 
- npm 9+
- Git
- Bash (for deployment scripts)

## Environment Configuration

### 1. Production Environment Variables

Copy `.env.example` to create your production environment file:

```bash
cp .env.example .env.production
```

**Required Production Variables:**

```env
# Supabase Configuration (PRODUCTION)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_production_anon_key_here

# Checked by npm run validate:env:production
VITE_APP_URL=https://your-domain.com
```

**Optional Production Variables:**

```env
# Security
VITE_CSP_ENABLED=true
VITE_ERROR_REPORTING_ENABLED=true

# Analytics (optional)
VITE_GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX
VITE_SENTRY_DSN=https://your-sentry-dsn.ingest.sentry.io/project-id
```

### 2. Staging Environment Variables

For staging deployments, copy `.env.example` and point it at your staging Supabase project:

```bash
cp .env.example .env.staging
```

### 3. Environment Validation

Before deployment, validate your environment configuration:

```bash
# Validate production environment
npm run validate:env:production

# Validate staging environment  
npm run validate:env:staging

# General validation
npm run validate:env
```

## Platform-Specific Deployment

### Vercel Deployment

#### Prerequisites
- Vercel account
- Vercel CLI (optional, for local deployment)

#### Setup Steps

1. **Connect Repository to Vercel**
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click "New Project"
   - Import your GitHub repository
   - Vercel will auto-detect Vite configuration

2. **Configure Environment Variables**
   
   In Vercel Dashboard → Project Settings → Environment Variables:

   ```env
   VITE_CLERK_PUBLISHABLE_KEY=pk_live_your_production_key
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your_production_anon_key
   VITE_APP_URL=https://your-domain.vercel.app
   NODE_ENV=production
   ```

3. **Deployment Configuration**
   
   The included `vercel.json` provides:
   - SPA routing support
   - Security headers
   - Optimized caching
   - Build configuration

4. **Custom Domain (Optional)**
   - Go to Project Settings → Domains
   - Add your custom domain
   - Update `VITE_APP_URL` environment variable

#### Automated Deployment

The project includes GitHub Actions for automatic Vercel deployment:

```yaml
# Triggered on push to main branch
- Push to main → Deploy to production
- Push to develop → Deploy to staging
```

#### Manual Deployment via CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy to production
npm run deploy:vercel

# Or use deployment script
./scripts/deploy.sh production vercel
```

### Netlify Deployment

#### Prerequisites
- Netlify account
- Netlify CLI (optional)

#### Setup Steps

1. **Connect Repository to Netlify**
   - Go to [Netlify Dashboard](https://app.netlify.com)
   - Click "New site from Git"
   - Connect your GitHub repository

2. **Build Configuration**
   
   Netlify will use the included `netlify.toml`:
   
   ```toml
   [build]
     publish = "dist"
     command = "npm run build"
   ```

3. **Environment Variables**
   
   In Netlify Dashboard → Site Settings → Environment Variables:

   ```env
   VITE_CLERK_PUBLISHABLE_KEY=pk_live_your_production_key
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your_production_anon_key
   VITE_APP_URL=https://your-site.netlify.app
   NODE_ENV=production
   ```

4. **Deploy Settings**
   - Production branch: `main`
   - Build command: `npm run build`
   - Publish directory: `dist`

#### Manual Deployment via CLI

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy to production
npm run deploy:netlify

# Or use deployment script
./scripts/deploy.sh production netlify
```

### Docker Deployment

For custom hosting or container orchestration:

#### Build Docker Image

```bash
# Build production image
docker build -t subtrack:latest \
  --build-arg VITE_CLERK_PUBLISHABLE_KEY=pk_live_your_key \
  --build-arg VITE_SUPABASE_URL=https://your-project.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=your_anon_key \
  --build-arg VITE_APP_URL=https://your-domain.com \
  .

# Run container
docker run -p 80:80 subtrack:latest
```

#### Docker Compose Deployment

```bash
# Create .env file with your variables
cp .env.example .env

# Deploy with Docker Compose
docker-compose up -d

# With reverse proxy (Traefik)
docker-compose --profile proxy up -d
```

## Security Configuration

### 1. Clerk Production Setup

#### Create Production Instance
1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Create new application for production
3. Configure domains and allowed origins
4. Set up JWT templates if needed
5. Configure social authentication providers

#### Important Security Settings
- Use `pk_live_*` keys for production
- Configure allowed origins properly
- Set up proper redirect URLs
- Enable MFA if required
- Configure webhook endpoints

### 2. Supabase Production Setup

#### Create Production Project
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Create new project for production
3. Run database migrations
4. Configure Row Level Security (RLS)
5. Set up proper CORS settings

#### Security Checklist
- Enable RLS on all tables
- Use production database credentials
- Configure API limits and quotas
- Set up database backups
- Monitor unusual activity

### 3. Content Security Policy

The application includes CSP headers for enhanced security:

```javascript
// Configured in vite.config.ts and deployment configs
Content-Security-Policy: 
  default-src 'self'; 
  script-src 'self' 'unsafe-inline' https://clerk.com; 
  connect-src 'self' https://*.supabase.co https://clerk.com;
```

### 4. HTTPS Configuration

- **Always use HTTPS in production**
- Configure SSL certificates
- Enable HSTS headers
- Redirect HTTP to HTTPS

## Monitoring and Health Checks

### 1. Application Health Checks

Built-in health check endpoint at `/health`:

```bash
# Check application health
curl https://your-domain.com/health

# Response format
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "checks": [
    {"name": "application", "status": "pass"},
    {"name": "database", "status": "pass"}
  ]
}
```

### 2. Monitoring Scripts

```bash
# Run health check locally
npm run health

# Get detailed health information
npm run health:json
```

### 3. Error Reporting

Configure error reporting for production:

```env
# Sentry integration (optional)
VITE_SENTRY_DSN=https://your-sentry-dsn.ingest.sentry.io/project-id
VITE_ERROR_REPORTING_ENABLED=true
```

### 4. Performance Monitoring

- Monitor Core Web Vitals
- Set up uptime monitoring
- Track API response times
- Monitor database performance

## CI/CD Pipeline

### GitHub Actions Workflow

The project includes automated CI/CD:

#### Continuous Integration (`/.github/workflows/ci.yml`)
- **Triggers**: Pull requests, pushes to main/develop
- **Steps**:
  - Type checking
  - Linting
  - Unit tests
  - Integration tests
  - Security audit
  - Build verification

#### Continuous Deployment (`/.github/workflows/deploy.yml`)
- **Staging**: Auto-deploy develop branch
- **Production**: Auto-deploy main branch or tags
- **Manual**: Workflow dispatch option

#### Required GitHub Secrets

Set these in your repository settings:

```env
# For Vercel deployment
VERCEL_TOKEN=your_vercel_token
VERCEL_ORG_ID=your_org_id
VERCEL_PROJECT_ID=your_project_id

# For Netlify deployment
NETLIFY_AUTH_TOKEN=your_netlify_token
NETLIFY_PROD_SITE_ID=your_production_site_id
NETLIFY_STAGING_SITE_ID=your_staging_site_id

# Environment variables for each environment
PROD_CLERK_PUBLISHABLE_KEY=pk_live_your_production_key
PROD_SUPABASE_URL=https://your-prod-project.supabase.co
PROD_SUPABASE_ANON_KEY=your_production_anon_key

STAGING_CLERK_PUBLISHABLE_KEY=pk_test_your_staging_key
STAGING_SUPABASE_URL=https://your-staging-project.supabase.co
STAGING_SUPABASE_ANON_KEY=your_staging_anon_key
```

## Troubleshooting

### Common Issues

#### 1. Environment Variable Issues
```bash
# Symptom: Build fails with missing variables
# Solution: Validate environment configuration
npm run validate:env:production

# Check what variables are loaded
npm run validate:env:production --summary
```

#### 2. Clerk Authentication Issues
```bash
# Symptom: "Invalid publishable key" errors
# Check: Ensure using pk_live_* for production
# Check: Verify domain configuration in Clerk dashboard
# Check: Confirm allowed origins are set correctly
```

#### 3. Supabase Connection Issues
```bash
# Symptom: Database connection fails
# Check: Verify Supabase URL and anon key
# Check: Confirm RLS policies allow access
# Check: Test connection with curl:
curl -H "apikey: YOUR_ANON_KEY" https://your-project.supabase.co/rest/v1/
```

#### 4. Build/Deployment Failures
```bash
# Run local build to debug
npm run build:production

# Check build output
ls -la dist/

# Verify no sensitive data in build
grep -r "test_key\|localhost" dist/
```

### Performance Issues

#### 1. Slow Loading
- Check bundle size: `npm run build && du -sh dist/`
- Analyze bundle composition
- Optimize images and assets
- Enable CDN for static assets

#### 2. High Memory Usage
- Monitor with health checks: `npm run health`
- Check for memory leaks
- Optimize React components
- Use code splitting

### Security Issues

#### 1. CSP Violations
- Check browser console for CSP errors
- Update CSP policy in `vite.config.ts`
- Verify all external domains are allowed

#### 2. SSL/HTTPS Issues
- Ensure all URLs use HTTPS in production
- Check SSL certificate validity
- Verify redirect rules

## Best Practices

### 1. Environment Management
- Use separate Clerk instances for each environment
- Use separate Supabase projects for each environment
- Never commit `.env` files containing real credentials
- Use environment-specific configuration files
- Validate environment variables before deployment

### 2. Security Best Practices
- Always use HTTPS in production
- Implement proper CSP headers
- Use production keys (`pk_live_*`) only in production
- Regularly rotate API keys and secrets
- Monitor for security vulnerabilities
- Enable database backups
- Implement proper error handling without exposing sensitive data

### 3. Performance Best Practices
- Optimize bundle size with code splitting
- Use CDN for static assets
- Implement proper caching strategies
- Monitor Core Web Vitals
- Set up performance budgets
- Use lazy loading for routes and components

### 4. Monitoring Best Practices
- Set up comprehensive health checks
- Implement error reporting and monitoring
- Monitor key metrics (response time, error rate, uptime)
- Set up alerting for critical issues
- Regularly review logs and metrics
- Test disaster recovery procedures

### 5. Development Workflow
- Use feature branches for new development
- Require pull request reviews
- Run full test suite before deployment
- Use staging environment for testing
- Implement proper versioning and releases
- Document all configuration changes

## Quick Reference

### Essential Commands
```bash
# Environment validation
npm run validate:env:production

# Build for production
npm run build:production

# Run health checks
npm run health

# Deploy to production
npm run deploy:production

# Security audit
npm run security:audit
```

### Important URLs
- **Clerk Dashboard**: https://dashboard.clerk.com
- **Supabase Dashboard**: https://supabase.com/dashboard
- **Vercel Dashboard**: https://vercel.com/dashboard
- **Netlify Dashboard**: https://app.netlify.com

### Support Resources
- [Clerk Documentation](https://clerk.com/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Vite Deployment Guide](https://vitejs.dev/guide/static-deploy.html)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)

---

For additional help or questions, please check the project's GitHub issues or create a new issue with detailed information about your deployment environment and any error messages.