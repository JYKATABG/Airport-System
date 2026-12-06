import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, type UserRole } from './auth/AuthContext';
import { AircraftsPage } from './features/aircrafts/pages/AircraftsPage';
import { AuthPage } from './features/auth/pages/AuthPage';
import { AppShellLayout } from './components/AppShellLayout';
import { FlightSchedulesPage } from './features/flightSchedule/pages/FlightSchedulePage';
import { MaintenanceLogsPage } from './features/maintenance/pages/MaintenanceLogsPage';
import { TicketsPage } from './features/tickets/pages/TicketsPage';

interface RequireAuthProps {
  children: ReactNode;
  allowedRoles?: Array<Exclude<UserRole, 'Guest'>>;
}

function RequireAuth({ children, allowedRoles }: RequireAuthProps) {
  const { isAuthenticated, role } = useAuth();

  if (!isAuthenticated || role === 'Guest') {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/aircrafts" replace />;
  }

  return <>{children}</>;
}

function HomeRedirect() {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? '/aircrafts' : '/auth'} replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShellLayout />}>
          <Route index element={<HomeRedirect />} />
          <Route
            path="/aircrafts"
            element={
              <RequireAuth allowedRoles={['User', 'Admin']}>
                <AircraftsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/flights"
            element={
              <RequireAuth allowedRoles={['User', 'Admin']}>
                <FlightSchedulesPage />
              </RequireAuth>
            }
          />
          <Route
            path="/maintenance"
            element={
              <RequireAuth allowedRoles={['User', 'Admin']}>
                <MaintenanceLogsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/tickets"
            element={
              <RequireAuth allowedRoles={['User', 'Admin']}>
                <TicketsPage />
              </RequireAuth>
            }
          />
          <Route path="/auth" element={<AuthPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;