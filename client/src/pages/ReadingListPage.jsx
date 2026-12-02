import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { apiGet, apiPost } from '../lib/api.js';

export default function ReadingListPage() {
  const { items, removeBook, clearList } = useReadingList();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    const ctrl = new AbortController();
    apiGet('/borrow-requests/my', {}, ctrl.signal)
      .then(setRequests)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      });
    return () => ctrl.abort();
  }, []);

  async function handleBorrowSubmit() {
    if (items.length === 0) return;
    setError('');
    setSubmittedMessage('');
    setSubmitting(true);
    try {
      const created = await apiPost('/borrow-requests', {
        bookIds: items.map((b) => b.id),
      });
      const added = Array.isArray(created) ? created : [created];
      setRequests((prev) => [...added, ...prev]);
      clearList();
      setSubmittedMessage(
        `Submitted borrow request for ${added.length} book${added.length === 1 ? '' : 's'}.`,
      );
    } catch (err) {
      setError(err.message || 'Could not submit borrow request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card form-card">
        <h1>Reading List</h1>
        <p className="muted">Review your saved books and submit a borrow request.</p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {submittedMessage && (
          <div className="alert alert-success" role="status">
            {submittedMessage}
          </div>
        )}

        {items.length === 0 ? (
          <div className="state">
            <p>Your reading list is empty.</p>
            <Link to="/">Browse the catalog</Link>
          </div>
        ) : (
          <>
            <ul className="item-list">
              {items.map((book) => (
                <li key={book.id} className="item-row">
                  <div>
                    <Link to={`/books/${book.id}`}>
                      <strong>{book.title}</strong>
                    </Link>
                    <p className="muted">{book.author}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => removeBook(book.id)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>

            <div className="actions-row">
              <button
                type="button"
                className="btn-primary"
                disabled={submitting}
                onClick={handleBorrowSubmit}
              >
                {submitting ? 'Submitting…' : `Submit Borrow Request (${items.length})`}
              </button>
              <button type="button" className="btn-secondary" onClick={clearList}>
                Clear List
              </button>
            </div>
          </>
        )}
      </section>

      {requests.length > 0 && (
        <section className="card form-card">
          <h2>Your Borrow Requests</h2>
          <ul className="item-list">
            {requests.map((r) => (
              <li key={r.id} className="item-row">
                <div>
                  <strong>{r.book?.title ?? `Book #${r.bookId}`}</strong>
                  <p className="muted">
                    Status: {r.status}
                    {r.dueDate ? ` · Due ${new Date(r.dueDate).toLocaleDateString()}` : ''}
                    {r.fineAmount > 0 ? ` · Fine: KES ${r.fineAmount}` : ''}
                  </p>
                </div>
                <span className="badge">{r.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
