import { useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { LEVELS } from '../format'
import { ErrorNote } from '../components/ui'

export default function Profile() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({ fullName: user.fullName, phone: user.phone || '', skillLevel: user.skillLevel || 'BEGINNER' })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const save = async (e) => {
    e.preventDefault()
    setMsg(''); setError('')
    try { setUser(await api.updateMe(form)); setMsg('Đã lưu hồ sơ.') } catch (err) { setError(err.message) }
  }
  const changePw = async (e) => {
    e.preventDefault()
    setMsg(''); setError('')
    try {
      await api.changePassword(pw)
      setPw({ currentPassword: '', newPassword: '' })
      setMsg('Đã đổi mật khẩu.')
    } catch (err) { setError(err.message) }
  }

  return (
    <div className="page auth">
      <h1 className="display">Hồ sơ</h1>
      <p className="muted">{user.email}</p>
      {msg && <p className="ok-note" role="status">{msg}</p>}
      <ErrorNote error={error} />
      <form className="form" onSubmit={save}>
        <label>Họ tên<input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
        <label>Số điện thoại<input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
        <label>Trình độ (hiển thị khi ghép kèo)
          <select value={form.skillLevel} onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}>
            {Object.entries(LEVELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <button className="btn" type="submit">Lưu hồ sơ</button>
      </form>
      <h2 className="h3">Đổi mật khẩu</h2>
      <form className="form" onSubmit={changePw}>
        <label>Mật khẩu hiện tại<input type="password" required autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></label>
        <label>Mật khẩu mới<input type="password" required minLength={6} autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></label>
        <button className="btn btn-ghost" type="submit">Đổi mật khẩu</button>
      </form>
    </div>
  )
}
