#!/usr/bin/env node

/**
 * Environment setup helper script
 * Helps developers configure their environment variables
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const ENV_FILE = path.join(__dirname, '..', '.env');
const ENV_EXAMPLE_FILE = path.join(__dirname, '..', '.env.example');

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function setupEnvironment() {
  console.log('🚀 SubTrack Environment Setup');
  console.log('=============================\n');

  // Check if .env already exists
  if (fs.existsSync(ENV_FILE)) {
    const overwrite = await question('.env file already exists. Overwrite? (y/N): ');
    if (overwrite.toLowerCase() !== 'y') {
      console.log('Setup cancelled.');
      rl.close();
      return;
    }
  }

  console.log('Let\'s configure your environment variables:\n');

  // Supabase Configuration
  console.log('\n🗄️  Supabase Configuration');
  const useLocal = await question('Use local Supabase instance? (Y/n): ');
  
  let supabaseUrl, supabaseAnonKey;
  
  if (useLocal.toLowerCase() !== 'n') {
    console.log('Using local Supabase instance (http://localhost:54321)');
    console.log('Make sure to run "supabase start" first, then get your anon key with "supabase status"\n');
    supabaseUrl = 'http://localhost:54321';
    supabaseAnonKey = await question('Enter your local Supabase anon key: ');
  } else {
    console.log('Using production Supabase instance');
    supabaseUrl = await question('Enter your Supabase URL (https://your-project.supabase.co): ');
    supabaseAnonKey = await question('Enter your Supabase anon key: ');
  }

  // Generate .env content
  const envContent = `# ====================
# SUPABASE CONFIGURATION
# ====================
VITE_SUPABASE_URL=${supabaseUrl}
VITE_SUPABASE_ANON_KEY=${supabaseAnonKey}

# ====================
# SUPABASE AUTHENTICATION
# ====================
# Authentication is handled by Supabase Auth
# Configure auth settings in your Supabase project dashboard:
# - Auth > Settings > Auth Providers (enable Email, OAuth providers as needed)
# - Auth > URL Configuration (set site URL and redirect URLs)

# Optional: Custom authentication redirects (handled by app routing)
# VITE_AUTH_REDIRECT_URL=/dashboard
# VITE_AUTH_ERROR_REDIRECT_URL=/auth/error

# ====================
# DEVELOPMENT SETTINGS
# ====================
NODE_ENV=development
`;

  // Write .env file
  try {
    fs.writeFileSync(ENV_FILE, envContent);
    console.log('\n✅ Environment configuration saved to .env');
    
    // Validate the configuration
    console.log('\n🔍 Validating configuration...');
    
    // Basic validation
    const issues = [];
    if (!supabaseUrl.startsWith('http')) {
      issues.push('Supabase URL should start with "http"');
    }
    if (supabaseAnonKey.includes('your_') || supabaseAnonKey.length < 20) {
      issues.push('Supabase anon key appears to be invalid or a placeholder');
    }
    
    if (issues.length > 0) {
      console.log('⚠️  Issues detected:');
      issues.forEach(issue => console.log(`  • ${issue}`));
    } else {
      console.log('✅ Configuration looks good!');
    }
    
    console.log('\n📖 Next steps:');
    console.log('1. Start your development server: npm run dev');
    if (useLocal.toLowerCase() !== 'n') {
      console.log('2. Make sure Supabase is running: supabase start');
    }
    console.log('3. Check ENVIRONMENT_SETUP.md for detailed configuration help');
    
  } catch (error) {
    console.error('❌ Error writing .env file:', error.message);
  }

  rl.close();
}

// Run the setup
setupEnvironment().catch(console.error);