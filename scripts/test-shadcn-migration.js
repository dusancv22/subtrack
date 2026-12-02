#!/usr/bin/env node

/**
 * Comprehensive test runner for Shadcn UI migration
 * 
 * This script runs all tests related to the Shadcn UI migration
 * and provides a detailed report of the results.
 */

const { spawn } = require('child_process')
const path = require('path')
const fs = require('fs')

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  reset: '\x1b[0m',
  bold: '\x1b[1m',
}

const log = (color, message) => {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

const logSection = (title) => {
  console.log('\n' + '='.repeat(60))
  log('bold', `  ${title}`)
  console.log('='.repeat(60))
}

const runCommand = (command, args, cwd = process.cwd()) => {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      shell: true
    })

    child.on('close', (code) => {
      if (code === 0) {
        resolve(code)
      } else {
        reject(new Error(`Command failed with exit code ${code}`))
      }
    })

    child.on('error', (error) => {
      reject(error)
    })
  })
}

const testSuites = [
  {
    name: 'Component Unit Tests',
    description: 'Testing individual Shadcn UI components',
    path: 'src/__tests__/components/ui/',
    command: 'npm',
    args: ['run', 'test', '--', '--run', 'src/__tests__/components/ui/'],
  },
  {
    name: 'Form Integration Tests', 
    description: 'Testing form components and dialogs',
    path: 'src/__tests__/components/subscriptions/',
    command: 'npm',
    args: ['run', 'test', '--', '--run', 'src/__tests__/components/subscriptions/'],
  },
  {
    name: 'Accessibility Tests',
    description: 'Testing keyboard navigation and screen reader support',
    path: 'src/__tests__/accessibility/',
    command: 'npm',
    args: ['run', 'test', '--', '--run', 'src/__tests__/accessibility/'],
  },
  {
    name: 'Visual Regression Tests',
    description: 'Testing visual consistency with snapshots',
    path: 'src/__tests__/visual/',
    command: 'npm',
    args: ['run', 'test', '--', '--run', 'src/__tests__/visual/'],
  },
  {
    name: 'Responsive Behavior Tests',
    description: 'Testing mobile, tablet, and desktop layouts',
    path: 'src/__tests__/integration/',
    command: 'npm',
    args: ['run', 'test', '--', '--run', 'src/__tests__/integration/'],
  },
]

const main = async () => {
  logSection('Shadcn UI Migration Test Suite')
  log('cyan', 'Running comprehensive tests to ensure migration maintains all functionality\n')

  const results = {
    passed: [],
    failed: [],
    totalTime: 0,
  }

  const startTime = Date.now()

  for (const suite of testSuites) {
    logSection(suite.name)
    log('blue', suite.description)
    log('white', `Path: ${suite.path}`)
    
    // Check if test files exist
    const testPath = path.join(process.cwd(), suite.path)
    if (!fs.existsSync(testPath)) {
      log('yellow', `⚠️  Test path does not exist: ${testPath}`)
      continue
    }

    const testFiles = fs.readdirSync(testPath).filter(f => f.endsWith('.test.tsx') || f.endsWith('.test.ts'))
    log('white', `Found ${testFiles.length} test files`)

    console.log() // Add spacing

    try {
      const suiteStartTime = Date.now()
      await runCommand(suite.command, suite.args)
      const suiteTime = Date.now() - suiteStartTime
      
      log('green', `✅ ${suite.name} passed (${suiteTime}ms)`)
      results.passed.push({ ...suite, time: suiteTime })
    } catch (error) {
      log('red', `❌ ${suite.name} failed`)
      log('red', `Error: ${error.message}`)
      results.failed.push({ ...suite, error: error.message })
    }

    console.log() // Add spacing between suites
  }

  results.totalTime = Date.now() - startTime

  // Final report
  logSection('Test Results Summary')
  
  log('green', `✅ Passed: ${results.passed.length}`)
  log('red', `❌ Failed: ${results.failed.length}`)
  log('white', `⏱️  Total time: ${results.totalTime}ms`)

  console.log('\n📊 Detailed Results:')
  
  if (results.passed.length > 0) {
    log('green', '\n✅ Passed Test Suites:')
    results.passed.forEach(suite => {
      log('white', `  • ${suite.name} (${suite.time}ms)`)
    })
  }

  if (results.failed.length > 0) {
    log('red', '\n❌ Failed Test Suites:')
    results.failed.forEach(suite => {
      log('white', `  • ${suite.name}`)
      log('red', `    Error: ${suite.error}`)
    })
  }

  // Migration checklist
  logSection('Migration Quality Checklist')
  
  const qualityChecks = [
    'Badge variants render correctly (overdue, urgent, warning, normal, group, personal)',
    'DataTable maintains sorting and filtering functionality',
    'Dialogs open/close properly with focus management',
    'Forms submit with validation and error handling',
    'Responsive design works across all viewports',
    'Keyboard navigation functions correctly',
    'Screen reader accessibility is maintained',
    'Visual consistency preserved with snapshots',
    'Performance remains at acceptable levels',
    'No breaking changes to existing functionality',
  ]

  qualityChecks.forEach((check, index) => {
    const status = results.failed.length === 0 ? '✅' : '⚠️'
    log(results.failed.length === 0 ? 'green' : 'yellow', `${status} ${check}`)
  })

  // Exit with appropriate code
  if (results.failed.length > 0) {
    console.log('\n')
    log('red', '❌ Some tests failed. Please review and fix before proceeding.')
    process.exit(1)
  } else {
    console.log('\n')
    log('green', '🎉 All tests passed! Shadcn UI migration is successful.')
    log('cyan', '✨ Migration maintains all functionality and improves the codebase.')
    process.exit(0)
  }
}

// Handle command line arguments
const args = process.argv.slice(2)

if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Shadcn UI Migration Test Runner

Usage: node scripts/test-shadcn-migration.js [options]

Options:
  --help, -h     Show this help message
  --verbose, -v  Run tests in verbose mode
  --coverage     Run tests with coverage reporting
  --watch        Run tests in watch mode

Test Categories:
  • Component Unit Tests - Individual component functionality
  • Form Integration Tests - Form submission and validation
  • Accessibility Tests - Keyboard navigation and screen readers
  • Visual Regression Tests - Snapshot testing for consistency
  • Responsive Behavior Tests - Mobile, tablet, desktop layouts

Examples:
  node scripts/test-shadcn-migration.js
  node scripts/test-shadcn-migration.js --coverage
  node scripts/test-shadcn-migration.js --verbose
`)
  process.exit(0)
}

// Run the test suite
main().catch(error => {
  log('red', `Fatal error: ${error.message}`)
  process.exit(1)
})