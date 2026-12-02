import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { count } = useReadingList();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="site-header">
      <nav className="nav-inner" aria-label="Primary navigation">
        <Link to="/" className="brand">
          Library Catalog
        </Link>

        <div className="nav-links">
          <NavLink to="/" end>
            Catalog
          </NavLink>
          <NavLink to="/spaces">
            Book a Space
          </NavLink>
          <NavLink to="/reading-list" className="nav-reading-list">
            Reading List
            <span className="badge count-badge" aria-label={`${count} books in reading list`}>
              {count}
            </span>
          </NavLink>
          {user?.role === 'LIBRARIAN' && (
            <>
              <NavLink to="/admin/borrow-requests">Admin Requests</NavLink>
              <NavLink to="/admin/bookings">Admin Bookings</NavLink>
            </>
          )}
        </div>

        <div className="nav-auth">
          {isAuthenticated ? (
            <>
              <span className="muted nav-user">{user?.name ?? user?.email}</span>
              <button type="button" className="btn-secondary" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register" className="btn-link">
                Register
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
