import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadAppointments() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_URL}/appointments/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!res.ok) {
          throw new Error('Request failed');
        }

        const json = await res.json();
        if (!ignore) {
          setAppointments(json.data || []);
        }
      } catch {
        if (!ignore) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setActionError('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await fetch(`${API_URL}/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Could not cancel appointment');
      }

      setAppointments((prev) =>
        prev.map((item) => (item._id === target._id ? json.data : item))
      );
    } catch (err) {
      setActionError(err.message || 'Failed to cancel appointment');
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter) &&
      (!q ||
        a.appointmentNo.toLowerCase().includes(q) ||
        (a.doctorId?.name || '').toLowerCase().includes(q))
  );

  const counts = {
    total: appointments.length,
    booked: appointments.filter((a) => a.status === 'booked').length,
    active: appointments.filter(
      (a) => a.status === 'checked-in' || a.status === 'in-consultation'
    ).length,
    completed: appointments.filter((a) => a.status === 'completed').length,
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Appointments</h2>
          <p className="page-subtitle">
            Manage your upcoming and past clinic visits and track live status updates.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book Appointment
        </Link>
      </div>

      {!loading && !error && (
        <div className="stats-row">
          <div className="stat-box">
            <div className="stat-value">{counts.total}</div>
            <div className="stat-label">Total Appointments</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{counts.booked}</div>
            <div className="stat-label">Booked</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{counts.active}</div>
            <div className="stat-label">Checked-In / Consulting</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{counts.completed}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="search-appts">Search</label>
            <input
              id="search-appts"
              type="search"
              placeholder="Search by doctor or appointment #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="booked">booked</option>
              <option value="checked-in">checked-in</option>
              <option value="in-consultation">in-consultation</option>
              <option value="completed">completed</option>
              <option value="cancelled">cancelled</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="visittype-filter">Visit Type</label>
            <select
              id="visittype-filter"
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="in-person">in-person</option>
              <option value="video">video</option>
            </select>
          </div>
        </div>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading && <div className="loading-box">Loading your appointments...</div>}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="card">
          No appointments match the selected filters.{' '}
          <Link to="/book">Book a new appointment</Link>.
        </div>
      )}

      {!loading && !error && filteredAppointments.length > 0 && (
        <div className="appointments-list">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
