import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

const PAGE_TITLES = {
  '/book': 'Book Appointment',
  '/my-appointments': 'My Appointments',
  '/doctor': 'Doctor Panel',
};

export default function App() {
  const { token, user, role } = useAuth();
  const location = useLocation();

  if (!token) {
    return (
      <>
        <NavBar />
        <Routes>
          <Route path="*" element={<LoginPage />} />
        </Routes>
      </>
    );
  }

  const pageTitle = PAGE_TITLES[location.pathname] || 'MediSlot Clinic';

  return (
    <div className="app-shell">
      <NavBar />
      <div className="main-area">
        <header className="topbar">
          <h1 className="topbar-title">{pageTitle}</h1>
          <div className="topbar-right">
            <span className={`role-chip ${role || ''}`}>{role}</span>
            <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
              {user?.name}
            </span>
          </div>
        </header>

        <main className="page-content">
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route
              path="/book"
              element={
                <ProtectedRoute>
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-appointments"
              element={
                <ProtectedRoute>
                  <MyAppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor"
              element={
                <ProtectedRoute>
                  <Suspense
                    fallback={
                      <div className="loading-box">Loading doctor tools…</div>
                    }
                  >
                    <DoctorPanel />
                  </Suspense>
                </ProtectedRoute>
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}
