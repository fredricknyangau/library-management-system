import { useEffect, useState } from 'react';
import { apiGet } from '../lib/api.js';

export default function GenreFilter({ value, onChange }) {
  const [genres, setGenres] = useState([]);

  useEffect(() => {
    const ctrl = new AbortController();
    apiGet('/genres', {}, ctrl.signal)
      .then(setGenres)
      .catch(() => {}); // filter degrades to "All genres"; the grid shows its own errors
    return () => ctrl.abort();
  }, []);

  return (
    <select aria-label="Filter by genre" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All genres</option>
      {genres.map((g) => (
        <option key={g.id} value={g.id}>{g.name}</option>
      ))}
    </select>
  );
}
