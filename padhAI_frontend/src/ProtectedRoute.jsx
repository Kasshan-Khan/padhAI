import { Navigate, useLocation } from 'react-router-dom';
import { useSession, wasLogout } from './lib/session';

const ProtectedRoute = ({ children }) => {
  const { loggedIn } = useSession();
  const location = useLocation();

  if (!loggedIn) {
    // Remember where they were going, so login can take them there
    return <Navigate to="/login" replace state={wasLogout() ? null : { from: location.pathname + location.search }} />;
  }

  return children;
};

export default ProtectedRoute;
