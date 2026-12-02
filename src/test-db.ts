import { supabase } from './lib/supabase'

async function testDatabase() {
  console.log('Testing Supabase connection...')
  
  // Test 1: Check if we can connect
  const { data: session, error: sessionError } = await supabase.auth.getSession()
  console.log('Session check:', session ? 'Connected' : 'No session', sessionError)
  
  // Test 2: Check if users table exists
  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('*')
    .limit(1)
  
  if (usersError) {
    console.log('Users table error:', usersError.message)
    if (usersError.message.includes('relation "public.users" does not exist')) {
      console.log('❌ Users table does not exist - migrations need to be applied')
    }
  } else {
    console.log('✅ Users table exists')
    console.log('Users in table:', users?.length || 0)
  }
  
  // Test 3: Check other tables
  const tables = ['groups', 'group_members', 'subscriptions']
  for (const table of tables) {
    const { error } = await supabase
      .from(table)
      .select('count')
      .limit(1)
    
    if (error) {
      console.log(`❌ ${table} table:`, error.message)
    } else {
      console.log(`✅ ${table} table exists`)
    }
  }
  
  // Test 4: Check auth.users (Supabase Auth users)
  const { data: { users: authUsers }, error: authError } = await supabase.auth.admin.listUsers()
  if (authError) {
    console.log('Cannot list auth users (requires service role key):', authError.message)
  } else {
    console.log('Auth users count:', authUsers?.length || 0)
  }
}

testDatabase().catch(console.error)