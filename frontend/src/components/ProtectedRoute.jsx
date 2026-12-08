import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function ProtectedRoute({ role, children }) {
  const auth = useAuth();
  if (!auth.token) return <Navigate to="/" replace />;
  if (role && auth.role !== role) return <Navigate to="/my-appointments" replace />;
  return children;
}
