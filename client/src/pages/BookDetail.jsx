import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { apiGet } from '../lib/api.js';

export default function BookDetail() {
  const { id } = useParams();
  const [state, setState] = useState({ status: 'loading' });
  const { addBook, removeBook, hasBook } = useReadingList();

  useEffect(() => {
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    apiGet(`/books/${id}`, {}, ctrl.signal)
      .then((book) => setState({ status: 'ok', book }))
      .catch((err) => {
        if (err.name !== 'AbortError') setState({ status: 'error', message: err.message, notFound: err.status === 404 });
      });
    return () => ctrl.abort();
  }, [id]);

  const back = <Link to="/">← Back to catalog</Link>;

  if (state.status === 'loading') {
    return (
      <div aria-busy="true">
        {back}
        <div className="card skeleton detail">
          <div className="sk-line w80" />
          <div className="sk-line w50" />
          <div className="sk-line w30" />
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="state" role="alert">
        <p>{state.notFound ? 'This book does not exist.' : `Couldn't load book: ${state.message}`}</p>
        {back}
      </div>
    );
  }

  const { book } = state;
  const inList = hasBook(book.id);

  function toggleReadingList() {
    if (inList) {
      removeBook(book.id);
    } else {
      addBook({
        id: book.id,
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        genre: book.genre,
      });
    }
  }

  return (
    <article>
      {back}
      <div className="card detail">
        <h1>{book.title}</h1>
        <p className="muted">by {book.author}</p>
        <dl>
          <dt>Genre</dt><dd>{book.genre?.name ?? '—'}</dd>
          <dt>ISBN</dt><dd>{book.isbn}</dd>
          <dt>Published</dt><dd>{book.publishedYear ?? '—'}</dd>
          <dt>Copies</dt><dd>{book.totalCopies}</dd>
        </dl>
        <div className="actions-row">
          <button
            type="button"
            className={inList ? 'btn-secondary' : 'btn-primary'}
            onClick={toggleReadingList}
          >
            {inList ? 'Remove from Reading List' : 'Add to Reading List'}
          </button>
        </div>
      </div>
    </article>
  );
}
