import { NavLink, Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../auth'
import NotificationBell from './NotificationBell'

export default function Navbar() {
  const { user, logout, isManager } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand" onClick={close}>
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="6" fill="var(--turf)" />
            <path d="M16 4v24M4 16h24" stroke="#fff" strokeWidth="2" />
            <circle cx="22" cy="10" r="4" fill="var(--ball)" />
          </svg>
          <span>SânNay</span>
        </Link>
        {user && <NotificationBell key={user.id} onNavigate={close} />}
        <button className="nav-toggle" aria-expanded={open} aria-label="Mở menu" onClick={() => setOpen(!open)}>
          <span /><span /><span />
        </button>
        <nav className={open ? 'nav-links open' : 'nav-links'}>
          <NavLink to="/" end onClick={close}>Tìm sân</NavLink>
          <NavLink to="/matches" onClick={close}>Ghép kèo</NavLink>
          {user && <NavLink to="/bookings" onClick={close}>Lịch đặt của tôi</NavLink>}
          {isManager && <NavLink to="/admin" onClick={close}>Quản lý sân</NavLink>}
          {user ? (
            <div className="nav-user">
              <NavLink to="/profile" onClick={close}>{user.fullName}</NavLink>
              <button className="link-btn" onClick={() => { logout(); close(); navigate('/') }}>Đăng xuất</button>
            </div>
          ) : (
            <div className="nav-user">
              <NavLink to="/login" onClick={close}>Đăng nhập</NavLink>
              <Link to="/register" className="btn btn-small" onClick={close}>Tạo tài khoản</Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
