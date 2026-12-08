import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

const NEXT_ACTION_LABEL = {
  booked: 'Check In Patient',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Mark Completed',
};

function formatDateDDMMYYYY(dateInput) {
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return String(dateInput);
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadPanelData = useCallback(async () => {
    if (role !== 'doctor') return;
    setLoading(true);
    setError('');
    try {
      const [apptRes, docRes] = await Promise.all([
        fetch(`${API_URL}/appointments`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/doctors`),
      ]);

      if (apptRes.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const apptJson = await apptRes.json();
      const docJson = await docRes.json();

      if (!apptRes.ok) {
        throw new Error(apptJson.message || 'Failed to load appointments');
      }
      setAppointments(apptJson.data || []);
      setDoctors(docJson.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load doctor panel data');
    } finally {
      setLoading(false);
    }
  }, [role, token, logout, navigate]);

  useEffect(() => {
    loadPanelData();
  }, [loadPanelData]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleAdvanceStatus = async (appt) => {
    setError('');
    setFeedback('');
    try {
      const res = await fetch(`${API_URL}/appointments/${appt._id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Status update failed');
      }

      setAppointments((prev) =>
        prev.map((item) =>
          item._id === appt._id ? { ...item, status: json.data.status } : item
        )
      );
      setFeedback(
        `Appointment #${appt.appointmentNo} updated to "${json.data.status}".`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleAvailability = async (id) => {
    setError('');
    setFeedback('');
    try {
      const res = await fetch(`${API_URL}/doctors/${id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Update failed');
      setDoctors((prev) => prev.map((d) => (d._id === id ? json.data : d)));
      setFeedback(
        `${json.data.name} is now ${
          json.data.isAvailable ? 'Available' : 'Unavailable'
        } (cache cleared).`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (!q ||
        a.appointmentNo.toLowerCase().includes(q) ||
        (a.patientId?.name || '').toLowerCase().includes(q) ||
        (a.doctorId?.name || '').toLowerCase().includes(q))
  );

  const stats = {
    total: appointments.length,
    booked: appointments.filter((a) => a.status === 'booked').length,
    inProgress: appointments.filter(
      (a) => a.status === 'checked-in' || a.status === 'in-consultation'
    ).length,
    completed: appointments.filter((a) => a.status === 'completed').length,
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Doctor Panel</h2>
          <p className="page-subtitle">
            Move patients forward (booked → checked-in → in-consultation →
            completed) and manage doctor availability.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={loadPanelData}
        >
          Refresh Queue
        </button>
      </div>

      <div className="stats-row">
        <div className="stat-box">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total Clinic Visits</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{stats.booked}</div>
          <div className="stat-label">Waiting Check-In</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{stats.inProgress}</div>
          <div className="stat-label">Active Visits</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{stats.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="doctor-layout">
        <section className="card">
          <div className="toolbar-row" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>Patient Queue & Status Updates</h3>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <input
                type="search"
                style={{ width: '210px' }}
                placeholder="Search patient, doctor, #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <select
                aria-label="Filter appointments by status"
                style={{ width: '175px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="booked">booked</option>
                <option value="checked-in">checked-in</option>
                <option value="in-consultation">in-consultation</option>
                <option value="completed">completed</option>
                <option value="cancelled">cancelled</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading-box">Loading clinic appointments...</div>
          ) : filteredAppointments.length === 0 ? (
            <p style={{ color: '#64748b' }}>
              No patient appointments match this filter.
            </p>
          ) : (
            <div className="appointments-list">
              {filteredAppointments.map((appt) => {
                const actionLabel = NEXT_ACTION_LABEL[appt.status];
                const badgeColor = STATUS_COLOR_MAP[appt.status] || '#6b7280';

                return (
                  <article key={appt._id} className="appointment-card">
                    <div className="appt-left">
                      <div className="appt-top-row">
                        <span className="appt-no">#{appt.appointmentNo}</span>
                        <strong>{appt.patientId?.name || 'Patient'}</strong>
                        <span
                          className="status-pill"
                          style={{ backgroundColor: badgeColor }}
                        >
                          {appt.status}
                        </span>
                        {appt.visitType === 'video' && (
                          <span className="video-tag">VIDEO</span>
                        )}
                      </div>

                      <div className="card-meta-inline">
                        <span>
                          <strong>Phone:</strong>{' '}
                          {appt.patientId?.phone || 'N/A'}
                        </span>
                        <span>
                          <strong>Doctor:</strong>{' '}
                          {appt.doctorId?.name || 'Doctor'}
                        </span>
                        <span>
                          <strong>Date:</strong> {formatDateDDMMYYYY(appt.date)}
                        </span>
                        <span>
                          <strong>Slot:</strong> {appt.timeSlot}
                        </span>
                        <span>
                          <strong>Fee:</strong> ₹{appt.fee}
                        </span>
                      </div>
                    </div>

                    {actionLabel && (
                      <div className="card-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAdvanceStatus(appt)}
                        >
                          {actionLabel}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="card">
          <h3>Doctor Availability</h3>
          <p className="page-subtitle" style={{ marginBottom: '0.75rem' }}>
            Toggling availability updates MongoDB and clears the cached doctor
            list.
          </p>
          {doctors.map((doc) => (
            <div key={doc._id} className="availability-item">
              <div>
                <strong>{doc.name}</strong>
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  {doc.specialization} · ₹{doc.consultationFee}
                </div>
                <span
                  className={`avail-badge ${doc.isAvailable ? 'on' : 'off'}`}
                  style={{ display: 'inline-block', marginTop: '0.3rem' }}
                >
                  {doc.isAvailable ? 'Available' : 'Unavailable'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => toggleAvailability(doc._id)}
              >
                Toggle
              </button>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
