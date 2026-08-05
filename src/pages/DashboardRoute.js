import { Navigate } from 'react-router-dom';
import DashboardPage from './DashboardPage';
import { getAuth, getDisplayName } from '../services/authStorage';

function DashboardRoute() {
  const auth = getAuth();

  if (!auth?.token) {
    return <Navigate to="/login" replace />;
  }

  return <DashboardPage userName={getDisplayName(auth.user)} />;
}

export default DashboardRoute;
