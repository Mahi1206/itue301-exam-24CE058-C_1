import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const homePath = !token ? '/' : role === 'doctor' ? '/doctor' : '/my-appointments';

  return (
    <nav className="navbar">
      <Link to={homePath} className="nav-brand">
        MediSlot Clinic
      </Link>

      <div className="nav-links">
        {!token && (
          <Link to="/" className={location.pathname === '/' ? 'active' : ''}>
            Login / Register
          </Link>
        )}

        {token && role !== 'doctor' && (
          <>
            <Link
              to="/book"
              className={location.pathname === '/book' ? 'active' : ''}
            >
              Book Appointment
            </Link>
            <Link
              to="/my-appointments"
              className={
                location.pathname === '/my-appointments' ? 'active' : ''
              }
            >
              My Appointments
            </Link>
          </>
        )}

        {token && role === 'doctor' && (
          <Link
            to="/doctor"
            className={location.pathname === '/doctor' ? 'active' : ''}
          >
            Doctor Panel
          </Link>
        )}

        {token && (
          <>
            <span className={`role-chip ${role || ''}`}>
              {user?.name} · {role}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
