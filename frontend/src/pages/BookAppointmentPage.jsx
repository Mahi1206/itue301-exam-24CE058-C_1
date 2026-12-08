import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const TIME_SLOTS = [
  { value: '09:00', label: '09:00 AM' },
  { value: '09:30', label: '09:30 AM' },
  { value: '10:00', label: '10:00 AM' },
  { value: '10:30', label: '10:30 AM' },
  { value: '11:00', label: '11:00 AM' },
  { value: '11:30', label: '11:30 AM' },
  { value: '12:00', label: '12:00 PM' },
  { value: '12:30', label: '12:30 PM' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getTodayYMD() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidFutureOrTodayYMD(ymd) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || '');
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return false;
  }
  return ymd >= getTodayYMD();
}

function formatReadableDate(ymd) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || '');
  if (!match) return ymd;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const todayStr = getTodayYMD();
  const nowDate = new Date();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0].value);
  const [visitType, setVisitType] = useState('in-person');

  const [viewYear, setViewYear] = useState(nowDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(nowDate.getMonth());
  const [searchTerm, setSearchTerm] = useState('');
  const [availFilter, setAvailFilter] = useState('all');

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [error, setError] = useState('');
  const [bookedInfo, setBookedInfo] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Failed to load doctors');
        }
        if (!ignore) {
          const list = json.data || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load doctors list.');
        }
      } finally {
        if (!ignore) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derive payable fee directly during render (not stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const filteredDoctors = doctors.filter((doc) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      doc.name.toLowerCase().includes(q) ||
      doc.specialization.toLowerCase().includes(q);
    const matchesAvail =
      availFilter === 'all' ||
      (availFilter === 'available' && doc.isAvailable);
    return matchesSearch && matchesAvail;
  });

  const validateBooking = () => {
    const errs = {};
    if (!selectedDoctor) {
      errs.doctorId = 'Please select a doctor.';
    } else if (!selectedDoctor.isAvailable) {
      errs.doctorId = `${selectedDoctor.name} is currently unavailable. Please choose an available doctor.`;
    }

    if (!isValidFutureOrTodayYMD(date)) {
      errs.date = 'Please choose a valid date (today or a future date).';
    }

    if (!TIME_SLOTS.some((s) => s.value === timeSlot)) {
      errs.timeSlot = 'Please select a valid clinic time slot.';
    }

    if (!['in-person', 'video'].includes(visitType)) {
      errs.visitType = 'Please choose In-Person or Video visit type.';
    }

    setValidationErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedInfo(null);

    if (!validateBooking()) return;

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to book appointment');
      }

      setBookedInfo(json.data);
    } catch (err) {
      setError(err.message || 'Unable to book appointment');
    } finally {
      setSubmitting(false);
    }
  };

  // Calendar grid computation for viewYear / viewMonth
  const firstDayOffset = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {bookedInfo && (
        <div className="alert alert-success">
          Appointment confirmed! Number:{' '}
          <strong>{bookedInfo.appointmentNo}</strong> · Status:{' '}
          <strong>{bookedInfo.status}</strong> · Fee: ₹{bookedInfo.fee}.{' '}
          <Link
            to="/my-appointments"
            style={{ fontWeight: 700, color: '#065f46' }}
          >
            View in My Appointments →
          </Link>
        </div>
      )}

      {loadingDoctors ? (
        <div className="loading-box">Loading doctors...</div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="booking-workspace">
          {/* LEFT PANEL: Date Calendar, Time Slots & Visit Type */}
          <section className="card">
            <h3 style={{ marginBottom: '0.75rem' }}>1. Select Date & Slot</h3>

            <div className="calendar-header">
              <span className="calendar-month">{monthLabel}</span>
              <div className="calendar-nav">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                >
                  ›
                </button>
              </div>
            </div>

            <div className="cal-grid" style={{ marginBottom: '0.85rem' }}>
              {WEEKDAYS.map((w) => (
                <div key={w} className="cal-weekday">
                  {w}
                </div>
              ))}
              {Array.from({ length: firstDayOffset }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const ymd = `${viewYear}-${String(viewMonth + 1).padStart(
                  2,
                  '0'
                )}-${String(dayNum).padStart(2, '0')}`;
                const isPast = ymd < todayStr;
                const isSelected = ymd === date;
                const isToday = ymd === todayStr;

                return (
                  <button
                    key={ymd}
                    type="button"
                    disabled={isPast}
                    className={`cal-day ${isSelected ? 'selected' : ''} ${
                      isToday ? 'today' : ''
                    }`}
                    onClick={() => {
                      setDate(ymd);
                      setValidationErrors((p) => ({ ...p, date: '' }));
                    }}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>

            <div className="form-group">
              <label htmlFor="date">Or Enter / Verify Date</label>
              <input
                id="date"
                type="date"
                min={todayStr}
                className={validationErrors.date ? 'input-error' : ''}
                value={date}
                onChange={(e) => {
                  const val = e.target.value;
                  setDate(val);
                  setValidationErrors((p) => ({ ...p, date: '' }));
                  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(val);
                  if (m) {
                    setViewYear(Number(m[1]));
                    setViewMonth(Number(m[2]) - 1);
                  }
                }}
              />
              {validationErrors.date && (
                <div className="field-error">{validationErrors.date}</div>
              )}
            </div>

            <div className="form-group">
              <label>Time Slot</label>
              <div className="slot-grid">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot.value}
                    type="button"
                    className={`slot-btn ${
                      timeSlot === slot.value ? 'selected' : ''
                    }`}
                    onClick={() => {
                      setTimeSlot(slot.value);
                      setValidationErrors((p) => ({ ...p, timeSlot: '' }));
                    }}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
              {validationErrors.timeSlot && (
                <div className="field-error">{validationErrors.timeSlot}</div>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Visit Type</label>
              <div className="visit-type-grid">
                <button
                  type="button"
                  className={`visit-card ${
                    visitType === 'in-person' ? 'selected' : ''
                  }`}
                  onClick={() => setVisitType('in-person')}
                >
                  🏥 In-Person
                  <div style={{ fontSize: '0.74rem', fontWeight: 500 }}>
                    100% clinic fee
                  </div>
                </button>
                <button
                  type="button"
                  className={`visit-card ${
                    visitType === 'video' ? 'selected' : ''
                  }`}
                  onClick={() => setVisitType('video')}
                >
                  📹 Video Call
                  <div style={{ fontSize: '0.74rem', fontWeight: 500 }}>
                    20% discount
                  </div>
                </button>
              </div>
            </div>
          </section>

          {/* CENTER PANEL: Searchable Doctor Cards */}
          <section className="card">
            <h3 style={{ marginBottom: '0.75rem' }}>2. Choose Doctor</h3>

            <div className="toolbar-row">
              <input
                type="search"
                style={{ flex: 1, minWidth: '170px' }}
                placeholder="Search doctor or specialization..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select
                aria-label="Filter doctors by availability"
                style={{ width: 'auto', minWidth: '150px' }}
                value={availFilter}
                onChange={(e) => setAvailFilter(e.target.value)}
              >
                <option value="all">All Doctors</option>
                <option value="available">Available Only</option>
              </select>
            </div>

            <div className="doctor-cards-grid">
              {filteredDoctors.map((doc) => {
                const initials = doc.name
                  .replace(/^Dr\.\s*/i, '')
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                const isSelected = doc._id === doctorId;

                return (
                  <div
                    key={doc._id}
                    className={`doctor-card ${isSelected ? 'selected' : ''}`}
                  >
                    <div className="doctor-card-top">
                      <span className="doctor-avatar">{initials}</span>
                      <div>
                        <div className="doctor-name">{doc.name}</div>
                        <div className="doctor-spec">{doc.specialization}</div>
                      </div>
                    </div>

                    <div className="doctor-meta-row">
                      <strong>₹{doc.consultationFee} / visit</strong>
                      <span
                        className={`avail-badge ${
                          doc.isAvailable ? 'on' : 'off'
                        }`}
                      >
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>

                    <button
                      type="button"
                      className={`btn btn-sm ${
                        isSelected ? 'btn-primary' : 'btn-secondary'
                      }`}
                      onClick={() => {
                        setDoctorId(doc._id);
                        setValidationErrors((p) => ({ ...p, doctorId: '' }));
                      }}
                    >
                      {isSelected ? 'Selected ✓' : 'Select Doctor'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* RIGHT PANEL: Doctor Detail & Booking Confirmation */}
          <section className="card">
            <h3 style={{ marginBottom: '0.75rem' }}>3. Booking Summary</h3>

            {selectedDoctor ? (
              <>
                <div
                  style={{
                    padding: '0.85rem',
                    borderRadius: '10px',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    marginBottom: '0.85rem',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>
                    {selectedDoctor.name}
                  </div>
                  <div style={{ color: '#64748b', fontSize: '0.86rem' }}>
                    {selectedDoctor.specialization}
                  </div>
                  <div style={{ marginTop: '0.45rem', fontSize: '0.86rem' }}>
                    <strong>Status:</strong>{' '}
                    {selectedDoctor.isAvailable ? 'Available' : 'Unavailable'}
                  </div>
                </div>

                {!selectedDoctor.isAvailable && (
                  <div className="alert alert-warning">
                    {selectedDoctor.name} is currently unavailable. Choose an
                    available specialist or toggle availability in Doctor Panel.
                  </div>
                )}
              </>
            ) : (
              <p style={{ color: '#64748b' }}>No doctor selected.</p>
            )}

            {validationErrors.doctorId && (
              <div className="field-error" style={{ marginBottom: '0.5rem' }}>
                {validationErrors.doctorId}
              </div>
            )}

            <div style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.8 }}>
              <div>
                <strong>Date:</strong> {formatReadableDate(date)}
              </div>
              <div>
                <strong>Time Slot:</strong> {timeSlot}
              </div>
              <div>
                <strong>Visit Type:</strong> {visitType}
              </div>
            </div>

            <div className="fee-banner">
              <span>Payable fee: ₹{payableFee !== null ? payableFee : '__'}</span>
              {visitType === 'video' && (
                <span style={{ fontSize: '0.75rem' }}>20% off</span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </section>
        </form>
      )}
    </div>
  );
}
