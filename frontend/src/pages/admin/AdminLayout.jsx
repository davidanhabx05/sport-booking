import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../auth'

export default function AdminLayout() {
  const { user } = useAuth()
  return (
    <div className="admin">
      <aside className="admin-side">
        <p className="small muted">{user.role === 'ADMIN' ? 'Quản trị hệ thống' : 'Chủ sân'}</p>
        <nav>
          <NavLink end to="/admin">Tổng quan</NavLink>
          <NavLink to="/admin/bookings">Đơn đặt sân</NavLink>
          <NavLink to="/admin/venues">Cụm sân và giá</NavLink>
          {user.role === 'ADMIN' && <NavLink to="/admin/users">Người dùng</NavLink>}
        </nav>
      </aside>
      <section className="admin-main"><Outlet /></section>
    </div>
  )
}
