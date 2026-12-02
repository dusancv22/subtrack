import { supabase } from '@/lib/supabase';

export interface UserProfile {
  id: string;
  email: string;
  first_name: string;
  full_name: string;
  preferred_currency: string;
}

export interface ProfileSetupData {
  first_name: string;
  full_name: string;
  preferred_currency?: string;
}

/**
 * Complete user profile setup after authentication
 * This should be called after a user signs up or signs in for the first time
 */
export async function completeUserProfile(data: ProfileSetupData): Promise<UserProfile> {
  const { data: profile, error } = await supabase
    .rpc('complete_user_profile', {
      p_first_name: data.first_name,
      p_full_name: data.full_name,
      p_preferred_currency: data.preferred_currency || 'USD'
    });

  if (error) {
    console.error('Error completing user profile:', error);
    throw new Error('Failed to complete profile setup');
  }

  return profile as UserProfile;
}

/**
 * Check if user has completed profile setup
 */
export async function checkProfileComplete(): Promise<boolean> {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return false;

  const { data: profile, error } = await supabase
    .from('users')
    .select('first_name, full_name')
    .eq('id', user.id)
    .single();

  if (error || !profile) return false;

  // Profile is complete if both first_name and full_name are set
  return Boolean(profile.first_name && profile.full_name);
}

/**
 * Get current user profile
 */
export async function getUserProfile(): Promise<UserProfile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return null;

  const { data: profile, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }

  return profile as UserProfile;
}

/**
 * Update user profile
 */
export async function updateUserProfile(updates: Partial<ProfileSetupData>): Promise<UserProfile> {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) throw new Error('Not authenticated');

  const { data: profile, error } = await supabase
    .from('users')
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq('id', user.id)
    .select()
    .single();

  if (error) {
    console.error('Error updating user profile:', error);
    throw new Error('Failed to update profile');
  }

  return profile as UserProfile;
}