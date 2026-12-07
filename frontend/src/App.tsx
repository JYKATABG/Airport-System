import { Navigate, Route, Routes } from 'react-router-dom';
import { AircraftsPage } from './features/aircrafts/pages/AircraftsPage';
import { AuthPage } from './features/auth/pages/AuthPage';
import { TicketsPage } from './features/tickets/pages/TicketsPage';
import { AppShellLayout } from './components/AppShellLayout';
import { HomePage } from './pages/HomePage';
import { ContactsPage } from './pages/ContactPage';
import { ProtectedRoutes } from './auth/ProtectedRoute';
import { UserProfilePage } from './pages/UserProfile';
import { FlightSchedulesPage } from './features/flightSchedule/pages/FlightSchedulePage';
import { MaintenanceLogsPage } from './features/maintenance/pages/MaintenanceLogsPage';
import { MyTicketsPage } from './features/tickets/pages/MyTicketsPage';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />

      <Route
        path="/"
        element={
          <AppShellLayout>
            <HomePage />
          </AppShellLayout>
        }
      />

      <Route
        path="/contacts"
        element={
          <AppShellLayout>
            <ContactsPage />
          </AppShellLayout>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoutes allowedRoles={['User', 'Admin']}>
            <AppShellLayout>
              <UserProfilePage />
            </AppShellLayout>
          </ProtectedRoutes>
        }
      />

      <Route
        path="/flights"
        element={
          <ProtectedRoutes allowedRoles={['Admin']}>
            <AppShellLayout>
              <FlightSchedulesPage />
            </AppShellLayout>
          </ProtectedRoutes>
        }
      />

      <Route
        path="/tickets"
        element={
          <ProtectedRoutes allowedRoles={['Admin']}>
            <AppShellLayout>
              <TicketsPage />
            </AppShellLayout>
          </ProtectedRoutes>
        }
      />

      <Route
        path="/aircrafts"
        element={
          <ProtectedRoutes allowedRoles={['Admin']}>
            <AppShellLayout>
              <AircraftsPage />
            </AppShellLayout>
          </ProtectedRoutes>
        }
      />

      <Route
        path="/maintenance"
        element={
          <ProtectedRoutes allowedRoles={['Admin']}>
            <AppShellLayout>
              <MaintenanceLogsPage />
            </AppShellLayout>
          </ProtectedRoutes>
        }
      />

      <Route
        path="/my-tickets"
        element={
          <ProtectedRoutes allowedRoles={['User', 'Admin']}>
            <AppShellLayout>
              <MyTicketsPage />
            </AppShellLayout>
          </ProtectedRoutes>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;