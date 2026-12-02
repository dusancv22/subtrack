#!/usr/bin/env node

/**
 * Environment validation script for production deployments
 * Run this before deploying to catch configuration issues early
 */

import { existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const projectRoot = join(__dirname, '..')

/**
 * Load the same .env files Vite reads for a mode, so `npm run build` validates
 * what the build will use. Variables already set in the shell always win, and
 * earlier files win over later ones (dotenv never overrides an existing value).
 * @param {string} mode - development, staging or production
 */
function loadEnvFiles(mode) {
  const files = [`.env.${mode}.local`, `.env.${mode}`, '.env.local', '.env']
    .map((file) => join(projectRoot, file))
    .filter((file) => existsSync(file))
  if (files.length > 0) {
    dotenv.config({ path: files, quiet: true })
  }
}

class EnvironmentValidator {
  constructor() {
    this.errors = []
    this.warnings = []
    this.requiredVars = new Set()
    this.optionalVars = new Set()
    this.validators = new Map()
  }

  addRequired(varName, validator = null) {
    this.requiredVars.add(varName)
    if (validator) {
      this.validators.set(varName, validator)
    }
    return this
  }

  addOptional(varName, validator = null) {
    this.optionalVars.add(varName)
    if (validator) {
      this.validators.set(varName, validator)
    }
    return this
  }

  validate(environment = process.env.NODE_ENV || 'development') {
    console.log(`🔍 Validating environment configuration for: ${environment}`)
    console.log('')

    // Configure validation rules based on environment
    this.configureForEnvironment(environment)

    // Validate required variables
    this.validateRequired()

    // Validate optional variables
    this.validateOptional()

    // Environment-specific validations
    this.validateEnvironmentSpecific(environment)

    // Report results
    this.reportResults()

    return {
      isValid: this.errors.length === 0,
      errors: this.errors,
      warnings: this.warnings
    }
  }

  configureForEnvironment(environment) {
    // Base requirements for all environments
    this.addRequired('VITE_SUPABASE_URL', (value) => value.startsWith('http'))
    this.addRequired('VITE_SUPABASE_ANON_KEY', (value) => value.length > 20)

    // Production-specific requirements
    if (environment === 'production') {
      this.addRequired('VITE_APP_URL', (value) => value.startsWith('https://'))
      this.addOptional('VITE_ERROR_REPORTING_ENABLED')
      this.addOptional('VITE_CSP_ENABLED')
      this.addOptional('VITE_GOOGLE_ANALYTICS_ID')
      this.addOptional('VITE_SENTRY_DSN', (value) => value.startsWith('https://'))
    }

    // Staging-specific requirements
    if (environment === 'staging') {
      this.addOptional('VITE_APP_URL', (value) => value.startsWith('http'))
      this.addOptional('VITE_DEBUG_ENABLED')
    }

    // Development-specific requirements
    if (environment === 'development') {
      this.addOptional('VITE_APP_URL')
    }
  }

  validateRequired() {
    for (const varName of this.requiredVars) {
      const value = process.env[varName]
      
      if (!value) {
        this.errors.push(`❌ Missing required variable: ${varName}`)
        continue
      }

      if (this.isPlaceholder(value)) {
        this.warnings.push(`⚠️  ${varName} appears to use placeholder value`)
        continue
      }

      // Run custom validator if present
      const validator = this.validators.get(varName)
      if (validator && !validator(value)) {
        this.errors.push(`❌ Invalid format for ${varName}`)
      }
    }
  }

  validateOptional() {
    for (const varName of this.optionalVars) {
      const value = process.env[varName]
      
      if (!value) continue // Optional variables can be missing

      if (this.isPlaceholder(value)) {
        this.warnings.push(`⚠️  ${varName} appears to use placeholder value`)
        continue
      }

      // Run custom validator if present
      const validator = this.validators.get(varName)
      if (validator && !validator(value)) {
        this.warnings.push(`⚠️  Invalid format for ${varName}`)
      }
    }
  }

  validateEnvironmentSpecific(environment) {
    const supabaseUrl = process.env.VITE_SUPABASE_URL
    const appUrl = process.env.VITE_APP_URL

    if (environment === 'production') {
      // Production security checks
      if (supabaseUrl && (supabaseUrl.includes('localhost') || supabaseUrl.includes('127.0.0.1'))) {
        this.errors.push('❌ Cannot use localhost Supabase URL in production')
      }

      if (appUrl && !appUrl.startsWith('https://')) {
        this.errors.push('❌ Production APP_URL must use HTTPS')
      }

      // Security recommendations
      if (!process.env.VITE_ERROR_REPORTING_ENABLED) {
        this.warnings.push('⚠️  Consider enabling error reporting in production')
      }

      if (!process.env.VITE_CSP_ENABLED) {
        this.warnings.push('⚠️  Consider enabling Content Security Policy in production')
      }
    }

    if (environment === 'development') {
      if (supabaseUrl && !supabaseUrl.includes('localhost') && !supabaseUrl.includes('127.0.0.1')) {
        this.warnings.push('⚠️  Development mode but not using local Supabase instance')
      }
    }

  }

  isPlaceholder(value) {
    const placeholders = ['your_', 'example', 'placeholder', 'test_key', 'replace_me']
    return placeholders.some(placeholder => value.toLowerCase().includes(placeholder))
  }

  reportResults() {
    console.log('')
    
    if (this.errors.length > 0) {
      console.log('🚨 CONFIGURATION ERRORS:')
      this.errors.forEach(error => console.log(`  ${error}`))
      console.log('')
    }

    if (this.warnings.length > 0) {
      console.log('⚠️  CONFIGURATION WARNINGS:')
      this.warnings.forEach(warning => console.log(`  ${warning}`))
      console.log('')
    }

    if (this.errors.length === 0 && this.warnings.length === 0) {
      console.log('✅ Environment configuration is valid!')
    }

    if (this.errors.length === 0 && this.warnings.length > 0) {
      console.log('✅ Environment configuration is valid (with warnings)')
    }

    console.log('')
    console.log('📖 For configuration help, see:')
    console.log('   - .env.example')
    console.log('   - docs/development/ENVIRONMENT_SETUP.md')
    console.log('   - docs/deployment/DEPLOYMENT.md')
  }

  getSafeValue(key) {
    const value = process.env[key]
    if (!value) return 'undefined'
    
    // Mask sensitive values
    if (key.includes('KEY') || key.includes('SECRET') || key.includes('TOKEN') || key.includes('DSN')) {
      return value.length > 8 ? `${value.slice(0, 8)}...` : 'masked'
    }
    
    return value
  }

  printEnvironmentSummary() {
    console.log('🔧 ENVIRONMENT SUMMARY:')
    console.log(`   NODE_ENV: ${process.env.NODE_ENV || 'undefined'}`)
    console.log(`   VITE_SUPABASE_URL: ${this.getSafeValue('VITE_SUPABASE_URL')}`)
    console.log(`   VITE_SUPABASE_ANON_KEY: ${this.getSafeValue('VITE_SUPABASE_ANON_KEY')}`)
    console.log(`   VITE_APP_URL: ${this.getSafeValue('VITE_APP_URL')}`)
    console.log('')
  }
}

// Main execution
function main() {
  const args = process.argv.slice(2)
  const environment = args[0] || process.env.NODE_ENV || 'development'
  const showSummary = args.includes('--summary')

  loadEnvFiles(environment)

  const validator = new EnvironmentValidator()
  
  if (showSummary) {
    validator.printEnvironmentSummary()
  }

  const result = validator.validate(environment)

  // Exit with appropriate code
  if (!result.isValid) {
    console.log('💥 Environment validation failed!')
    process.exit(1)
  }

  if (result.warnings.length > 0) {
    console.log('⚠️  Environment validation passed with warnings')
    process.exit(0)
  }

  console.log('🎉 Environment validation passed!')
  process.exit(0)
}

// Handle CLI usage. pathToFileURL makes this work on Windows too, where the
// old `file://${argv[1]}` comparison never matched and validation was skipped.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}

export { EnvironmentValidator }