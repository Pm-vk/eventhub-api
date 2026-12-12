import { Navigate, Outlet, useLocation } from 'react-router';
import type { Role } from '../../api/session';
import { useSession } from '../../hooks/use-session';

export function ProtectedRoute({ role }: { role?: Role }) {
  const session = useSession();
  const location = useLocation();

  if (!session) {
    const returnTo = location.pathname + location.search + location.hash;
    return <Navigate to="/login" replace state={{ returnTo }} />;
  }
  if (role && session.role !== role) return <Navigate to="/events" replace />;
  return <Outlet />;
}
