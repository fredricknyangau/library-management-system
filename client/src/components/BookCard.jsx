import { Link } from 'react-router-dom';

export default function BookCard({ book }) {
  return (
    <Link to={`/books/${book.id}`} className="card">
      <h3>{book.title}</h3>
      <p className="muted">{book.author}</p>
      <div className="card-meta">
        {book.genre && <span className="badge">{book.genre.name}</span>}
        {book.publishedYear && <span className="muted">{book.publishedYear}</span>}
      </div>
    </Link>
  );
}
