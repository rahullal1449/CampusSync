import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="page-container center-content"><p>Loading...</p></div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // If student tries to access teacher route or vice versa
    return user.role === 'teacher' ? (
      <Navigate to="/teacher-dashboard" replace />
    ) : (
      <Navigate to="/student-dashboard" replace />
    );
  }

  return children;
}

export default ProtectedRoute;
