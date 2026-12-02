import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const SPACES = [
  { id: 'quiet-study-a', name: 'Quiet Study Room A (4 seats)' },
  { id: 'group-collab-b', name: 'Group Collaboration Room B (8 seats)' },
  { id: 'media-lab-c', name: 'Media & Audio Lab C (2 seats)' },
  { id: 'reading-pod-d', name: 'Reading Pod D (1 seat)' },
  { id: 'conference-e', name: 'Conference Room E (12 seats)' },
];

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function bookingsStorageKey(userId) {
  return `spaceBookings:user:${userId ?? 'guest'}`;
}

function readBookings(userId) {
  try {
    const raw = localStorage.getItem(bookingsStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function SpaceBookingPage() {
  const { user } = useAuth();
  const today = getTodayIso();

  const [space, setSpace] = useState(SPACES[0].id);
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [bookings, setBookings] = useState(() => readBookings(user?.id));

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setConfirmation('');

    if (!space || !date || !startTime || !endTime) {
      setError('Please fill in all fields.');
      return;
    }
    if (date < today) {
      setError('Booking date cannot be in the past.');
      return;
    }
    if (endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }

    const selectedSpace = SPACES.find((s) => s.id === space);
    const nextBooking = {
      id: Date.now(),
      spaceId: space,
      spaceName: selectedSpace?.name ?? space,
      date,
      startTime,
      endTime,
    };

    const updated = [nextBooking, ...bookings];
    setBookings(updated);
    try {
      localStorage.setItem(bookingsStorageKey(user?.id), JSON.stringify(updated));
    } catch {
      // Ignore storage errors.
    }

    setConfirmation(`Booked ${nextBooking.spaceName} on ${date} from ${startTime} to ${endTime}.`);
  }

  return (
    <div className="page-stack">
      <section className="card form-card">
        <h1>Book a Library Space</h1>
        <p className="muted">Reserve a study room or collaboration pod.</p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {confirmation && (
          <div className="alert alert-success" role="status">
            {confirmation}
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack">
          <div className="field">
            <label htmlFor="booking-space">Space</label>
            <select
              id="booking-space"
              name="space"
              value={space}
              onChange={(e) => setSpace(e.target.value)}
              required
            >
              {SPACES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="booking-date">Date</label>
            <input
              id="booking-date"
              name="date"
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="booking-start">Start time</label>
              <input
                id="booking-start"
                name="startTime"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="booking-end">End time</label>
              <input
                id="booking-end"
                name="endTime"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn-primary">
            Confirm Booking
          </button>
        </form>
      </section>

      {bookings.length > 0 && (
        <section className="card form-card">
          <h2>Your Upcoming Bookings</h2>
          <ul className="item-list">
            {bookings.map((b) => (
              <li key={b.id} className="item-row">
                <div>
                  <strong>{b.spaceName}</strong>
                  <p className="muted">
                    {b.date} · {b.startTime} – {b.endTime}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
