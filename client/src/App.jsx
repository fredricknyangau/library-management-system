import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ReadingListProvider } from './context/ReadingListContext.jsx';
import AdminBookingsPage from './pages/AdminBookingsPage.jsx';
import AdminBorrowRequestsPage from './pages/AdminBorrowRequestsPage.jsx';
import BookDetail from './pages/BookDetail.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ReadingListPage from './pages/ReadingListPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SpaceBookingPage from './pages/SpaceBookingPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <Navbar />
        <main className="container">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/books/:id" element={<BookDetail />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/reading-list"
              element={
                <ProtectedRoute>
                  <ReadingListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/spaces"
              element={
                <ProtectedRoute>
                  <SpaceBookingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/borrow-requests"
              element={
                <ProtectedRoute roles={['LIBRARIAN']}>
                  <AdminBorrowRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <ProtectedRoute roles={['LIBRARIAN']}>
                  <AdminBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<p className="state">Page not found. <Link to="/">Back to catalog</Link></p>} />
          </Routes>
        </main>
      </ReadingListProvider>
    </AuthProvider>
  );
}
