import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AircraftsPage } from './features/aircrafts/pages/AircraftsPage';
import { AppShellLayout } from './components/AppShellLayout';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShellLayout />}>
          <Route index element={<Navigate to="/aircrafts" replace />} />
          <Route path="/aircrafts" element={<AircraftsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;