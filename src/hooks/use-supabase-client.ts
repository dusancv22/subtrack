import { useAuth } from './use-auth'

/**
 * Hook to get the authenticated Supabase client
 * This is a convenience hook for components that need direct access to the Supabase client
 */
export function useSupabaseClient() {
  const { supabaseClient } = useAuth()
  return supabaseClient
}