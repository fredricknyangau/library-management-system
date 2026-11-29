import { useEffect, useMemo, useState } from 'react';
import { apiGet } from '../lib/api.js';
import BookCard from './BookCard.jsx';

const LIMIT = 12;

function SkeletonGrid() {
  return (
    <div className="grid" aria-busy="true" aria-label="Loading books">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="card skeleton">
          <div className="sk-line w80" />
          <div className="sk-line w50" />
          <div className="sk-line w30" />
        </div>
      ))}
    </div>
  );
}

export default function BookGrid({ genreId, search, sort }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', books: [], meta: null });
  const [retry, setRetry] = useState(0);

  // Any filter change returns to page 1.
  useEffect(() => setPage(1), [genreId, search]);

  useEffect(() => {
    const ctrl = new AbortController(); // drops stale responses when filters change quickly
    setState((s) => ({ ...s, status: 'loading' }));
    apiGet('/books', { genreId, search, page, limit: LIMIT }, ctrl.signal)
      .then(({ data, meta }) => setState({ status: 'ok', books: data, meta }))
      .catch((err) => {
        if (err.name !== 'AbortError') setState({ status: 'error', books: [], meta: null, message: err.message });
      });
    return () => ctrl.abort();
  }, [genreId, search, page, retry]);

  // The API orders by title; author sort applies within the current page only.
  const books = useMemo(() => {
    if (sort !== 'author') return state.books;
    return [...state.books].sort((a, b) => a.author.localeCompare(b.author));
  }, [state.books, sort]);

  if (state.status === 'loading' && state.books.length === 0) return <SkeletonGrid />;

  if (state.status === 'error') {
    return (
      <div className="state" role="alert">
        <p>Couldn't load books: {state.message}</p>
        <button onClick={() => setRetry((n) => n + 1)}>Try again</button>
      </div>
    );
  }

  if (books.length === 0) {
    return <p className="state">No books match your search.</p>;
  }

  const { totalPages, total } = state.meta;
  return (
    <>
      <p className="muted">{total} book{total === 1 ? '' : 's'}</p>
      <div className="grid" style={{ opacity: state.status === 'loading' ? 0.5 : 1 }}>
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
      {totalPages > 1 && (
        <nav className="pager">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </nav>
      )}
    </>
  );
}
