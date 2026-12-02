#!/usr/bin/env node

/**
 * Comprehensive test runner script for SubTrack
 * Provides easy test execution with different configurations
 */

import { execSync } from 'child_process'
import { existsSync } from 'fs'
import path from 'path'

const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
}

const log = {
  info: (msg) => console.log(`${colors.blue}ℹ ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✓ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}✗ ${msg}${colors.reset}`),
  header: (msg) => console.log(`\n${colors.cyan}${msg}${colors.reset}`),
}

function execCommand(command, description) {
  log.info(`Running: ${description}`)
  try {
    execSync(command, { stdio: 'inherit', cwd: process.cwd() })
    log.success(`Completed: ${description}`)
    return true
  } catch (error) {
    log.error(`Failed: ${description}`)
    return false
  }
}

function checkPrerequisites() {
  log.header('Checking Prerequisites')
  
  // Check if node_modules exists
  if (!existsSync('node_modules')) {
    log.error('node_modules not found. Please run "npm install" first.')
    process.exit(1)
  }
  
  // Check if test files exist
  if (!existsSync('src/__tests__')) {
    log.error('Test directory not found. Please ensure tests are set up.')
    process.exit(1)
  }
  
  log.success('Prerequisites check passed')
}

function runUnitTests(watch = false, coverage = false, ui = false) {
  log.header('Running Unit Tests')
  
  let command = 'npm run test'
  if (watch) command = 'npm run test:watch'
  else if (coverage) command = 'npm run test:coverage'
  else if (ui) command = 'npm run test:ui'
  
  return execCommand(command, 'Unit tests')
}

function runIntegrationTests(watch = false) {
  log.header('Running Integration Tests')
  
  const command = watch ? 'npm run test:integration:watch' : 'npm run test:integration'
  return execCommand(command, 'Integration tests')
}

function runE2ETests(ui = false, headed = false, debug = false) {
  log.header('Running E2E Tests')
  
  let command = 'npm run test:e2e'
  if (ui) command = 'npm run test:e2e:ui'
  else if (headed) command = 'npm run test:e2e:headed'
  else if (debug) command = 'npm run test:e2e:debug'
  
  return execCommand(command, 'E2E tests')
}

function runLinting() {
  log.header('Running Linting')
  return execCommand('npm run lint', 'ESLint checks')
}

function runTypeCheck() {
  log.header('Running Type Check')
  return execCommand('npm run typecheck', 'TypeScript checks')
}

function generateCoverageReport() {
  log.header('Generating Coverage Report')
  const success = execCommand('npm run test:coverage', 'Coverage generation')
  
  if (success && existsSync('coverage/index.html')) {
    log.info('Coverage report available at: coverage/index.html')
    
    // Try to open coverage report (platform-specific)
    try {
      const platform = process.platform
      if (platform === 'darwin') {
        execSync('open coverage/index.html')
      } else if (platform === 'win32') {
        execSync('start coverage/index.html')
      } else {
        execSync('xdg-open coverage/index.html')
      }
      log.success('Coverage report opened in browser')
    } catch (error) {
      log.warning('Could not automatically open coverage report')
    }
  }
  
  return success
}

function runFullTestSuite() {
  log.header('Running Full Test Suite')
  
  let allPassed = true
  
  // Run in order: lint, typecheck, unit tests with coverage, integration, e2e
  const steps = [
    () => runTypeCheck(),
    () => runLinting(),
    () => runUnitTests(false, true, false),
    () => runIntegrationTests(false),
    () => runE2ETests(false, false, false),
  ]
  
  for (const step of steps) {
    const passed = step()
    if (!passed) {
      allPassed = false
      break // Stop on first failure
    }
  }
  
  if (allPassed) {
    log.success('All tests passed! 🎉')
  } else {
    log.error('Some tests failed. Please check the output above.')
    process.exit(1)
  }
  
  return allPassed
}

function printUsage() {
  console.log(`
${colors.cyan}SubTrack Test Runner${colors.reset}

Usage: node scripts/run-tests.js [options]

Options:
  --unit              Run unit tests only
  --unit:watch        Run unit tests in watch mode
  --unit:coverage     Run unit tests with coverage
  --unit:ui           Run unit tests with UI
  
  --integration       Run integration tests only
  --integration:watch Run integration tests in watch mode
  
  --e2e               Run E2E tests only
  --e2e:ui            Run E2E tests with UI
  --e2e:headed        Run E2E tests in headed mode
  --e2e:debug         Run E2E tests in debug mode
  
  --lint              Run linting only
  --typecheck         Run type checking only
  --coverage          Generate coverage report
  
  --all               Run complete test suite (default)
  --ci                Run CI test suite (no E2E)
  
  --help, -h          Show this help message

Examples:
  node scripts/run-tests.js --unit:watch
  node scripts/run-tests.js --e2e:debug
  node scripts/run-tests.js --coverage
  node scripts/run-tests.js --all
`)
}

function main() {
  const args = process.argv.slice(2)
  
  if (args.includes('--help') || args.includes('-h')) {
    printUsage()
    return
  }
  
  checkPrerequisites()
  
  // Parse arguments
  if (args.includes('--unit:watch')) {
    runUnitTests(true, false, false)
  } else if (args.includes('--unit:coverage')) {
    runUnitTests(false, true, false)
  } else if (args.includes('--unit:ui')) {
    runUnitTests(false, false, true)
  } else if (args.includes('--unit')) {
    runUnitTests(false, false, false)
  } else if (args.includes('--integration:watch')) {
    runIntegrationTests(true)
  } else if (args.includes('--integration')) {
    runIntegrationTests(false)
  } else if (args.includes('--e2e:ui')) {
    runE2ETests(true, false, false)
  } else if (args.includes('--e2e:headed')) {
    runE2ETests(false, true, false)
  } else if (args.includes('--e2e:debug')) {
    runE2ETests(false, false, true)
  } else if (args.includes('--e2e')) {
    runE2ETests(false, false, false)
  } else if (args.includes('--lint')) {
    runLinting()
  } else if (args.includes('--typecheck')) {
    runTypeCheck()
  } else if (args.includes('--coverage')) {
    generateCoverageReport()
  } else if (args.includes('--ci')) {
    // CI mode: no E2E tests
    let allPassed = true
    const steps = [
      () => runTypeCheck(),
      () => runLinting(),
      () => runUnitTests(false, true, false),
      () => runIntegrationTests(false),
    ]
    
    for (const step of steps) {
      const passed = step()
      if (!passed) {
        allPassed = false
        break
      }
    }
    
    if (!allPassed) {
      process.exit(1)
    }
  } else {
    // Default: run all tests
    runFullTestSuite()
  }
}

// Handle SIGINT (Ctrl+C) gracefully
process.on('SIGINT', () => {
  log.warning('\nTest execution interrupted by user')
  process.exit(0)
})

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  log.error(`Unexpected error: ${error.message}`)
  process.exit(1)
})

main()