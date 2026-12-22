import { Loader2 } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { getHomePathForRole, useAuth } from '../context/AuthContext';

export default function ProtectedRoute({
  children,
  allowedRoles = [],
  loginRole = 'customer',
}) {
  const { user, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
        <div className="flex items-center gap-3 text-sm font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={`/login/${loginRole}`}
        state={{ from: location }}
        replace
      />
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    const redirectPath = getHomePathForRole(role);
    return <Navigate to={redirectPath} replace />;
  }

  return children;
}
