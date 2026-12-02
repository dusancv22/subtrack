#!/usr/bin/env node

/**
 * Health check endpoint and monitoring script
 * Can be used both as a standalone health check and as part of the application
 */

import { readFileSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

class HealthChecker {
  constructor() {
    this.checks = new Map()
    this.results = new Map()
    this.startTime = Date.now()
  }

  // Add a health check
  addCheck(name, checkFunction, critical = true) {
    this.checks.set(name, { fn: checkFunction, critical })
    return this
  }

  // Run all health checks
  async runChecks() {
    console.log('🏥 Running health checks...')
    console.log('')

    const results = []
    let overallHealth = 'healthy'

    for (const [name, { fn, critical }] of this.checks) {
      const startTime = Date.now()
      
      try {
        console.log(`⏳ Checking ${name}...`)
        const result = await fn()
        const duration = Date.now() - startTime
        
        const checkResult = {
          name,
          status: 'pass',
          message: result?.message || 'OK',
          duration: `${duration}ms`,
          critical,
          data: result?.data || null
        }
        
        results.push(checkResult)
        this.results.set(name, checkResult)
        
        console.log(`✅ ${name}: ${checkResult.message} (${duration}ms)`)
      } catch (error) {
        const duration = Date.now() - startTime
        
        const checkResult = {
          name,
          status: 'fail',
          message: error.message,
          duration: `${duration}ms`,
          critical,
          error: error.stack
        }
        
        results.push(checkResult)
        this.results.set(name, checkResult)
        
        console.log(`❌ ${name}: ${error.message} (${duration}ms)`)
        
        if (critical) {
          overallHealth = 'unhealthy'
        } else if (overallHealth === 'healthy') {
          overallHealth = 'degraded'
        }
      }
    }

    const totalDuration = Date.now() - this.startTime

    const healthReport = {
      status: overallHealth,
      timestamp: new Date().toISOString(),
      duration: `${totalDuration}ms`,
      checks: results,
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime(),
        memory: process.memoryUsage(),
      }
    }

    console.log('')
    console.log(`🏥 Health check completed: ${overallHealth.toUpperCase()} (${totalDuration}ms)`)
    
    return healthReport
  }

  // Get health status as JSON
  async getHealthStatus() {
    return await this.runChecks()
  }

  // Get health status for HTTP endpoint
  async getHealthEndpoint() {
    const report = await this.runChecks()
    
    return {
      statusCode: report.status === 'healthy' ? 200 : report.status === 'degraded' ? 200 : 503,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      },
      body: JSON.stringify(report, null, 2)
    }
  }
}

// Standard health checks for SubTrack application
function createSubTrackHealthChecker() {
  const checker = new HealthChecker()

  // Basic application health
  checker.addCheck('application', async () => {
    // Check if the application is responsive
    return {
      message: 'Application is running',
      data: {
        version: process.env.npm_package_version || '1.0.0',
        environment: process.env.NODE_ENV || 'development'
      }
    }
  })

  // Environment configuration check
  checker.addCheck('environment', async () => {
    const requiredVars = [
      'VITE_SUPABASE_URL',
      'VITE_SUPABASE_ANON_KEY'
    ]

    const missing = requiredVars.filter(varName => !process.env[varName])
    
    if (missing.length > 0) {
      throw new Error(`Missing environment variables: ${missing.join(', ')}`)
    }

    return {
      message: 'Environment configuration is valid',
      data: {
        nodeEnv: process.env.NODE_ENV,
        hasSupabaseUrl: !!process.env.VITE_SUPABASE_URL,
        hasSupabaseKey: !!process.env.VITE_SUPABASE_ANON_KEY
      }
    }
  })

  // Supabase Auth service connectivity (non-critical)
  checker.addCheck('auth', async () => {
    const supabaseUrl = process.env.VITE_SUPABASE_URL
    
    if (!supabaseUrl) {
      throw new Error('Supabase URL not configured')
    }

    try {
      // Check Supabase auth endpoint
      const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
        timeout: 5000
      })
      
      if (!response.ok) {
        throw new Error(`Supabase auth service returned ${response.status}`)
      }

      return {
        message: 'Supabase Auth service is reachable',
        data: { status: response.status }
      }
    } catch (error) {
      throw new Error(`Supabase Auth connectivity failed: ${error.message}`)
    }
  }, false) // Non-critical check

  // Supabase connectivity check
  checker.addCheck('database', async () => {
    const supabaseUrl = process.env.VITE_SUPABASE_URL
    
    if (!supabaseUrl) {
      throw new Error('Supabase URL not configured')
    }

    try {
      // Check Supabase health endpoint
      const response = await fetch(`${supabaseUrl}/health`, {
        timeout: 10000
      })

      if (!response.ok) {
        throw new Error(`Supabase health check returned ${response.status}`)
      }

      return {
        message: 'Database connection is healthy',
        data: { 
          url: supabaseUrl.replace(/\/+$/, ''), // Remove trailing slashes for display
          status: response.status 
        }
      }
    } catch (error) {
      throw new Error(`Database connectivity failed: ${error.message}`)
    }
  })

  // Memory usage check (non-critical)
  checker.addCheck('memory', async () => {
    const usage = process.memoryUsage()
    const usedMB = Math.round(usage.heapUsed / 1024 / 1024)
    const totalMB = Math.round(usage.heapTotal / 1024 / 1024)
    
    // Warn if using more than 512MB
    if (usedMB > 512) {
      throw new Error(`High memory usage: ${usedMB}MB used of ${totalMB}MB total`)
    }

    return {
      message: `Memory usage is normal: ${usedMB}MB used`,
      data: {
        heapUsed: usedMB,
        heapTotal: totalMB,
        external: Math.round(usage.external / 1024 / 1024),
        rss: Math.round(usage.rss / 1024 / 1024)
      }
    }
  }, false) // Non-critical check

  return checker
}

// Create health endpoint handler for Vite dev server
export function createHealthEndpoint() {
  return async (req, res) => {
    const checker = createSubTrackHealthChecker()
    const result = await checker.getHealthEndpoint()
    
    res.statusCode = result.statusCode
    Object.entries(result.headers).forEach(([key, value]) => {
      res.setHeader(key, value)
    })
    res.end(result.body)
  }
}

// CLI usage
async function main() {
  const args = process.argv.slice(2)
  const format = args.includes('--json') ? 'json' : 'console'
  const exit = !args.includes('--no-exit')

  try {
    const checker = createSubTrackHealthChecker()
    const report = await checker.getHealthStatus()

    if (format === 'json') {
      console.log(JSON.stringify(report, null, 2))
    }

    if (exit) {
      const exitCode = report.status === 'unhealthy' ? 1 : 0
      process.exit(exitCode)
    }
  } catch (error) {
    console.error('❌ Health check failed:', error.message)
    if (exit) {
      process.exit(1)
    }
  }
}

// Handle CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  main()
}

export { HealthChecker, createSubTrackHealthChecker }