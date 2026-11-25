import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import { ErrorNote } from '../components/ui'

const DEMO = [
  { label: 'Khách hàng', email: 'an@gmail.com', password: '123456' },
  { label: 'Chủ sân', email: 'owner@sportbooking.vn', password: 'owner123' },
  { label: 'Quản trị', email: 'admin@sportbooking.vn', password: 'admin123' },
]

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const u = await login(email, password)
      const from = location.state?.from
      navigate(from || (u.role === 'CUSTOMER' ? '/' : '/admin'), { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page auth">
      <h1 className="display">Đăng nhập</h1>
      <form className="form" onSubmit={submit}>
        <label>Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Mật khẩu<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <ErrorNote error={error} />
        <button className="btn btn-ball" disabled={busy} type="submit">{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
      <p>Chưa có tài khoản? <Link to="/register" state={location.state}>Tạo tài khoản</Link></p>
      <div className="demo-accounts">
        <p className="small muted">Tài khoản dùng thử (dữ liệu mẫu):</p>
        {DEMO.map((d) => (
          <button key={d.email} type="button" className="btn btn-small btn-ghost"
                  onClick={() => { setEmail(d.email); setPassword(d.password) }}>{d.label}</button>
        ))}
      </div>
    </div>
  )
}

export function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setFieldErrors({})
    try {
      await register(form)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.message)
      setFieldErrors(err.errors || {})
    } finally {
      setBusy(false)
    }
  }

  const fe = (k) => fieldErrors[k] && <span className="field-error">{fieldErrors[k]}</span>

  return (
    <div className="page auth">
      <h1 className="display">Tạo tài khoản</h1>
      <form className="form" onSubmit={submit}>
        <label>Họ tên<input required autoComplete="name" value={form.fullName} onChange={set('fullName')} />{fe('fullName')}</label>
        <label>Email<input type="email" autoComplete="email" required value={form.email} onChange={set('email')} />{fe('email')}</label>
        <label>Số điện thoại<input type="tel" autoComplete="tel" placeholder="0912345678" value={form.phone} onChange={set('phone')} />{fe('phone')}</label>
        <label>Mật khẩu<input type="password" autoComplete="new-password" minLength={6} required value={form.password} onChange={set('password')} />{fe('password')}</label>
        <ErrorNote error={error} />
        <button className="btn btn-ball" disabled={busy} type="submit">{busy ? 'Đang tạo…' : 'Tạo tài khoản'}</button>
      </form>
      <p>Đã có tài khoản? <Link to="/login" state={location.state}>Đăng nhập</Link></p>
    </div>
  )
}
