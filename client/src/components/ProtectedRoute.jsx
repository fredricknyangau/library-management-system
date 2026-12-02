import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, roles }) {
  const auth = useContext(AuthContext);
  const location = useLocation();
  const token = auth?.token ?? localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles?.length && !roles.includes(auth?.user?.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
