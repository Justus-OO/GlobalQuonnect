import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext'; // Adjust path

interface ProtectedRouteProps {
  allowedRoles?: Array<'seeker' | 'recruiter' | 'admin' | 'su'>;
}

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  // 1. Show a loading state while checking the token
  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[var(--body-bg)]">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="w-12 h-12 border-4 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-black theme-muted tracking-widest uppercase">Authenticating...</p>
        </div>
      </div>
    );
  }

  // 2. If no user is found, redirect to login (and save where they were trying to go)
  if (!user) {
    const hasStoredToken = typeof window !== 'undefined' && !!window.localStorage.getItem('token');

    if (hasStoredToken) {
      return (
        <div className="h-screen w-screen flex items-center justify-center bg-[var(--body-bg)]">
          <div className="flex flex-col items-center gap-4 text-center max-w-sm px-6">
            <div className="w-12 h-12 border-4 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-black theme-muted tracking-widest uppercase">Reconnecting to GlobalKonnect...</p>
            <p className="text-sm theme-muted">We are trying to restore your session. You will be redirected back to login only if the connection remains unavailable.</p>
          </div>
        </div>
      );
    }

    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. (Optional but recommended) Check if the user has the correct role for this route
  if (allowedRoles && !allowedRoles.includes(user.role as (typeof allowedRoles)[number])) {
    console.warn(`Unauthorized role: ${user.role}. Redirecting...`);
    // Send them back to their default dashboard
    return <Navigate to="/app/dashboard" replace />;
  }

  // 4. If all checks pass, render the protected routes
  return <Outlet />;
}