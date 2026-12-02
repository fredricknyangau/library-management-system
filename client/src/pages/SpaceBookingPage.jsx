import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '../lib/api.js';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function SpaceBookingPage() {
  const today = getTodayIso();

  const [spaces, setSpaces] = useState([]);
  const [space, setSpace] = useState('');
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    const ctrl = new AbortController();
    Promise.all([
      apiGet('/bookings/spaces', {}, ctrl.signal),
      apiGet('/bookings/my', {}, ctrl.signal),
    ])
      .then(([spaceList, myBookings]) => {
        setSpaces(spaceList);
        if (spaceList.length > 0) {
          setSpace(String(spaceList[0].id));
        }
        setBookings(myBookings);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Could not load spaces.');
      });
    return () => ctrl.abort();
  }, []);

  async function handleSubmit(e) {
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

    const startIso = new Date(`${date}T${startTime}:00`).toISOString();
    const endIso = new Date(`${date}T${endTime}:00`).toISOString();

    setSubmitting(true);
    try {
      const created = await apiPost('/bookings', {
        spaceId: Number(space),
        startTime: startIso,
        endTime: endIso,
      });
      setBookings((prev) => [created, ...prev]);
      setConfirmation(
        `Booked ${created.space?.name ?? `Space #${created.spaceId}`} on ${date} from ${startTime} to ${endTime}.`,
      );
    } catch (err) {
      setError(err.message || 'Could not create booking.');
    } finally {
      setSubmitting(false);
    }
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
              disabled={spaces.length === 0}
            >
              {spaces.length === 0 ? (
                <option value="">Loading spaces…</option>
              ) : (
                spaces.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name} ({s.capacity} seat{s.capacity === 1 ? '' : 's'})
                  </option>
                ))
              )}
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

          <button type="submit" className="btn-primary" disabled={submitting || spaces.length === 0}>
            {submitting ? 'Booking…' : 'Confirm Booking'}
          </button>
        </form>
      </section>

      {bookings.length > 0 && (
        <section className="card form-card">
          <h2>Your Bookings</h2>
          <ul className="item-list">
            {bookings.map((b) => (
              <li key={b.id} className="item-row">
                <div>
                  <strong>{b.space?.name ?? `Space #${b.spaceId}`}</strong>
                  <p className="muted">
                    {new Date(b.startTime).toLocaleString()} – {new Date(b.endTime).toLocaleTimeString()}
                  </p>
                </div>
                <span className="badge">{b.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
