import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { user } = useAuth();
  const { items, removeBook, clearList } = useReadingList();
  const [submittedMessage, setSubmittedMessage] = useState('');

  function handleBorrowSubmit() {
    if (items.length === 0) return;
    const count = items.length;
    clearList();
    setSubmittedMessage(
      `Borrow request submitted for ${count} book${count === 1 ? '' : 's'} under ${user?.name ?? user?.email ?? 'your account'}.`,
    );
  }

  return (
    <section className="card form-card">
      <h1>Reading List</h1>
      <p className="muted">Review your saved books and submit a borrow request.</p>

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
            <button type="button" className="btn-primary" onClick={handleBorrowSubmit}>
              Submit Borrow Request ({items.length})
            </button>
            <button type="button" className="btn-secondary" onClick={clearList}>
              Clear List
            </button>
          </div>
        </>
      )}
    </section>
  );
}
