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

  if (!token) {
    return (
      <header className="guest-nav">
        <Link to="/" className="sidebar-brand" style={{ border: 'none', padding: 0, margin: 0 }}>
          <span className="brand-badge">M</span>
          <span>MediSlot Clinic</span>
        </Link>
        <Link to="/" className="btn btn-primary btn-sm">
          Sign In / Register
        </Link>
      </header>
    );
  }

  const initials = (user?.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const homePath = role === 'doctor' ? '/doctor' : '/my-appointments';

  return (
    <aside className="sidebar">
      <Link to={homePath} className="sidebar-brand">
        <span className="brand-badge">M</span>
        <span>MediSlot</span>
      </Link>

      <div className="sidebar-section-label">Main Menu</div>
      <nav className="sidebar-nav">
        {role !== 'doctor' && (
          <>
            <Link
              to="/my-appointments"
              className={`sidebar-link ${
                location.pathname === '/my-appointments' ? 'active' : ''
              }`}
            >
              <span>📋</span>
              <span>My Appointments</span>
            </Link>
            <Link
              to="/book"
              className={`sidebar-link ${
                location.pathname === '/book' ? 'active' : ''
              }`}
            >
              <span>📅</span>
              <span>Book Appointment</span>
            </Link>
          </>
        )}

        {role === 'doctor' && (
          <Link
            to="/doctor"
            className={`sidebar-link ${
              location.pathname === '/doctor' ? 'active' : ''
            }`}
          >
            <span>🩺</span>
            <span>Doctor Panel</span>
          </Link>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-pill">
          <span className="avatar-circle">{initials}</span>
          <div className="user-pill-info">
            <div className="user-pill-name">{user?.name}</div>
            <div className="user-pill-role">{role}</div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          style={{ width: '100%' }}
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>
    </aside>
  );
}
