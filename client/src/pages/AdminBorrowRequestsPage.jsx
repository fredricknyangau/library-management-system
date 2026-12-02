import { useEffect, useState } from 'react';
import { apiGet, apiPatch } from '../lib/api.js';

export default function AdminBorrowRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const ctrl = new AbortController();
    apiGet('/borrow-requests', {}, ctrl.signal)
      .then((data) => {
        setRequests(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Could not load borrow requests.');
          setLoading(false);
        }
      });
    return () => ctrl.abort();
  }, []);

  async function updateStatus(id, status) {
    setError('');
    setBusyId(id);
    try {
      const updated = await apiPatch(`/borrow-requests/${id}`, { status });
      setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (err) {
      setError(err.message || 'Failed to update borrow request.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="card">
      <h1>Manage Borrow Requests</h1>
      <p className="muted">Approve requests, mark books returned (auto-calculating late fines in KES), or reject.</p>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="state">Loading borrow requests…</p>
      ) : requests.length === 0 ? (
        <p className="state">No borrow requests yet.</p>
      ) : (
        <ul className="item-list">
          {requests.map((r) => (
            <li key={r.id} className="item-row">
              <div>
                <strong>{r.book?.title ?? `Book #${r.bookId}`}</strong>
                <p className="muted">
                  Patron: {r.user?.name ?? r.user?.email} · Status: <strong>{r.status}</strong>
                  {r.dueDate ? ` · Due ${new Date(r.dueDate).toLocaleDateString()}` : ''}
                  {r.returnedAt ? ` · Returned ${new Date(r.returnedAt).toLocaleDateString()}` : ''}
                  {r.fineAmount > 0 ? ` · Fine: KES ${r.fineAmount}` : ''}
                </p>
              </div>

              <div className="actions-row" style={{ marginTop: 0 }}>
                {r.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={busyId === r.id}
                      onClick={() => updateStatus(r.id, 'APPROVED')}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={busyId === r.id}
                      onClick={() => updateStatus(r.id, 'REJECTED')}
                    >
                      Reject
                    </button>
                  </>
                )}
                {r.status === 'APPROVED' && (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busyId === r.id}
                    onClick={() => updateStatus(r.id, 'RETURNED')}
                  >
                    Mark Returned
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
