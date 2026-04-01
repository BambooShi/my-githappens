import { Navigate, Outlet } from 'react-router-dom';
import Cookies from 'js-cookie';
import { useAuth } from '../../contexts/AuthContext.jsx';

const ProtectedRoute = ({ allowedRoles }) => {
    const token = Cookies.get('accessToken');
    const { role, loading } = useAuth();

    console.log("ProtectedRoute - Token:", token);
    console.log("ProtectedRoute - User Role:", role);

    if (loading) {
        return null;
    }

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (!allowedRoles.includes(role)) {
        return <Navigate to="/" replace />; 
    }

    return <Outlet />;
};

export default ProtectedRoute;