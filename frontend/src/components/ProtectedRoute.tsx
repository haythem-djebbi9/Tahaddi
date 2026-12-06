import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';

export function ProtectedRoute({ roles }: { roles: string[] }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="animate-pulse text-brand-pink font-black text-2xl">تحميل…</div>
      </div>
    );
  }
  // after login, come back to the page that was asked for (e.g. a link from a notification)
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search + loc.hash }} />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
