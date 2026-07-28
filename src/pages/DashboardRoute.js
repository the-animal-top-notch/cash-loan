import { Navigate, useLocation } from 'react-router-dom';
import DashboardPage from './DashboardPage';

function DashboardRoute() {
  const location = useLocation();
  const userName = location.state?.userName;

  if (!userName) {
    return <Navigate to="/login" replace />;
  }

  return <DashboardPage userName={userName} />;
}

export default DashboardRoute;
