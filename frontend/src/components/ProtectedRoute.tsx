import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';

export function ProtectedRoute({ roles }: { roles: string[] }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="animate-pulse text-brand-pink font-black text-2xl">تحميل…</div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
