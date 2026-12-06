import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export type ProtectedRole = 'User' | 'Admin';

interface ProtectedRoutesProps {
    children: ReactNode;
    allowedRoles?: ProtectedRole[];
}

export function ProtectedRoutes({ children, allowedRoles }: ProtectedRoutesProps) {
    const { isAuthenticated, isAdmin } = useAuth();
    const location = useLocation();

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location.pathname }} replace />;
    }

    if (allowedRoles && allowedRoles.length > 0) {
        const hasAccess = isAdmin
            ? allowedRoles.includes('Admin')
            : allowedRoles.includes('User');

        if (!hasAccess) {
            return <Navigate to="/" replace />;
        }
    }

    return <>{children}</>;
}