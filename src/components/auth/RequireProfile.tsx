import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { checkProfileComplete } from '@/services/auth-profile';
import { useAuth } from '@/hooks';

interface RequireProfileProps {
  children: React.ReactNode;
}

export function RequireProfile({ children }: RequireProfileProps) {
  const { user, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const [profileComplete, setProfileComplete] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkProfile() {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const isComplete = await checkProfileComplete();
        setProfileComplete(isComplete);
      } catch (error) {
        console.error('Error checking profile:', error);
        setProfileComplete(false);
      } finally {
        setLoading(false);
      }
    }

    if (!authLoading) {
      checkProfile();
    }
  }, [user, authLoading]);

  // Still loading
  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return <Navigate to="/sign-in" state={{ from: location }} replace />;
  }

  // Profile not complete
  if (profileComplete === false) {
    // Don't redirect if already on profile setup page
    if (location.pathname === '/profile-setup') {
      return <>{children}</>;
    }
    return <Navigate to="/profile-setup" state={{ from: location }} replace />;
  }

  // Profile complete, allow access
  return <>{children}</>;
}