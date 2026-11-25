import { useEffect, useState, useCallback } from 'react'
import { api } from '../../api'
import { useAuth } from '../../auth'
import { ErrorNote } from '../../components/ui'

const ROLES = { CUSTOMER: 'Khách hàng', OWNER: 'Chủ sân', ADMIN: 'Quản trị' }

export default function AdminUsers() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => { api.users().then(setUsers).catch((e) => setError(e.message)) }, [])
  useEffect(() => { load() }, [load])

  const update = async (id, body) => {
    setError('')
    try { await api.updateUser(id, body); load() } catch (e) { setError(e.message) }
  }

  return (
    <>
      <div className="admin-head"><h1 className="display">Người dùng</h1></div>
      <ErrorNote error={error} />
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Họ tên</th><th>Email</th><th>SĐT</th><th>Vai trò</th><th>Trạng thái</th></tr></thead>
          <tbody>
            {users?.map((u) => (
              <tr key={u.id}>
                <td>{u.fullName}</td>
                <td>{u.email}</td>
                <td>{u.phone}</td>
                <td>
                  <select aria-label={`Vai trò của ${u.fullName}`} value={u.role} disabled={u.id === me.id}
                          onChange={(e) => update(u.id, { role: e.target.value })}>
                    {Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                </td>
                <td>
                  <button className={u.enabled ? 'btn btn-small btn-ghost' : 'btn btn-small'} disabled={u.id === me.id}
                          onClick={() => update(u.id, { enabled: !u.enabled })}>
                    {u.enabled ? 'Khoá tài khoản' : 'Mở khoá'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
