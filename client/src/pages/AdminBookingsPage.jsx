import { useEffect, useState } from 'react';
import { apiGet, apiPatch } from '../lib/api.js';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const ctrl = new AbortController();
    apiGet('/bookings', {}, ctrl.signal)
      .then((data) => {
        setBookings(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Could not load bookings.');
          setLoading(false);
        }
      });
    return () => ctrl.abort();
  }, []);

  async function cancelBooking(id) {
    setError('');
    setBusyId(id);
    try {
      const updated = await apiPatch(`/bookings/${id}/cancel`, {});
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      setError(err.message || 'Failed to cancel booking.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="card">
      <h1>Manage Space Bookings</h1>
      <p className="muted">View all patron room reservations and cancel bookings if needed.</p>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="state">Loading bookings…</p>
      ) : bookings.length === 0 ? (
        <p className="state">No bookings found.</p>
      ) : (
        <ul className="item-list">
          {bookings.map((b) => (
            <li key={b.id} className="item-row">
              <div>
                <strong>{b.space?.name ?? `Space #${b.spaceId}`}</strong>
                <p className="muted">
                  Patron: {b.user?.name ?? b.user?.email} ·{' '}
                  {new Date(b.startTime).toLocaleString()} – {new Date(b.endTime).toLocaleTimeString()} ·{' '}
                  <strong>{b.status}</strong>
                </p>
              </div>
              {b.status === 'CONFIRMED' && (
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={busyId === b.id}
                  onClick={() => cancelBooking(b.id)}
                >
                  Cancel
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
