import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import VenueDetail from './pages/VenueDetail'
import BookingDetail from './pages/BookingDetail'
import MyBookings from './pages/MyBookings'
import Matches from './pages/Matches'
import { Login, Register } from './pages/AuthPages'
import Profile from './pages/Profile'
import MockPayment from './pages/MockPayment'
import PaymentResult from './pages/PaymentResult'
import AdminLayout from './pages/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import AdminVenues from './pages/admin/AdminVenues'
import AdminBookings from './pages/admin/AdminBookings'
import AdminUsers from './pages/admin/AdminUsers'

function RequireAuth({ children, manager, admin }) {
  const { user, loading, isManager } = useAuth()
  const location = useLocation()
  if (loading) return <div className="page"><p className="muted">Đang tải…</p></div>
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  if (manager && !isManager) return <Navigate to="/" replace />
  if (admin && user.role !== 'ADMIN') return <Navigate to="/admin" replace />
  return children
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/venues/:id" element={<VenueDetail />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/bookings" element={<RequireAuth><MyBookings /></RequireAuth>} />
          <Route path="/bookings/:id" element={<RequireAuth><BookingDetail /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="/payment/mock" element={<RequireAuth><MockPayment /></RequireAuth>} />
          <Route path="/payment/result" element={<PaymentResult />} />
          <Route path="/admin" element={<RequireAuth manager><AdminLayout /></RequireAuth>}>
            <Route index element={<Dashboard />} />
            <Route path="venues" element={<AdminVenues />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="users" element={<RequireAuth admin><AdminUsers /></RequireAuth>} />
          </Route>
          <Route path="*" element={<div className="page"><h1 className="display">Không tìm thấy trang</h1></div>} />
        </Routes>
      </main>
    </>
  )
}
