import { Navigate, Route, Routes } from 'react-router';
import { Shell } from './components/Shell';
import { ToastProvider } from './components/ToastProvider';
import { AuthForm } from './features/auth/AuthForm';
import { ProtectedRoute } from './features/auth/ProtectedRoute';

import { AdminPage } from './pages/AdminPage';
import { EventsPage } from './pages/EventsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';

export function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="/login" element={<AuthForm key="login" mode="login" />} />
        <Route
          path="/register"
          element={<AuthForm key="register" mode="register" />}
        />
        <Route element={<ProtectedRoute />}>
          <Route element={<Shell />}>
            <Route path="/events" element={<EventsPage />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
            <Route element={<ProtectedRoute role="ADMIN" />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/events" replace />} />
      </Routes>
    </ToastProvider>
  );
}
