import { useEffect, useState } from 'react';
import { apiGet } from '../lib/api.js';

export default function GenreFilter({ value, onChange }) {
  const [state, setState] = useState({ genres: [], status: 'loading', error: null });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setState((current) => ({ ...current, status: 'loading', error: null }));
    apiGet('/genres', {}, ctrl.signal)
      .then((genres) => setState({ genres, status: 'ok', error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setState((current) => ({ ...current, status: 'error', error: error.message }));
        }
      });
    return () => ctrl.abort();
  }, [retry]);

  return (
    <>
      <select aria-label="Filter by genre" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All genres</option>
        {state.genres.map((g) => (
          <option key={g.id} value={g.id}>{g.name}</option>
        ))}
      </select>
      {state.status === 'error' && (
        <span className="genre-error" role="alert">
          Couldn&apos;t load genres: {state.error}{' '}
          <button type="button" onClick={() => setRetry((count) => count + 1)}>Retry</button>
        </span>
      )}
    </>
  );
}
