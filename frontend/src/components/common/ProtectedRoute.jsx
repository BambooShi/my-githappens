import { Navigate, Outlet } from 'react-router-dom';
import Cookies from 'js-cookie';

const ProtectedRoute = ({ allowedRoles }) => {
    const token = Cookies.get('accessToken');
    const userRole = Cookies.get('userRole');

    console.log("ProtectedRoute - Token:", token);
    console.log("ProtectedRoute - User Role:", userRole);

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (!allowedRoles.includes(userRole)) {
        return <Navigate to="/" replace />; 
    }

    return <Outlet />;
};

export default ProtectedRoute;