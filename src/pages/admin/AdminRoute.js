import { Navigate } from 'react-router-dom';
import AdminDashboardPage from './AdminDashboardPage';
import { getAuth, isAdmin } from '../../services/authStorage';

function AdminRoute() {
  const auth = getAuth();

  if (!auth?.token) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAdmin(auth.user)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <AdminDashboardPage user={auth.user} token={auth.token} />;
}

export default AdminRoute;
