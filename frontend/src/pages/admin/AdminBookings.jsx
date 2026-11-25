import { useEffect, useState, useCallback } from 'react'
import { api } from '../../api'
import { money, hhmm, dateLabel, isoDate, addDays, BOOKING_STATUS } from '../../format'
import { BookingBadge, ErrorNote } from '../../components/ui'

export default function AdminBookings() {
  const [venues, setVenues] = useState([])
  const [f, setF] = useState({ venueId: '', status: '', from: isoDate(new Date()), to: isoDate(addDays(new Date(), 7)) })
  const [list, setList] = useState(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { api.adminVenues().then(setVenues).catch(() => {}) }, [])
  const load = useCallback(() => {
    api.adminBookings(f).then(setList).catch((e) => setError(e.message))
  }, [f])
  useEffect(() => { load() }, [load])

  const act = async (fn) => {
    setError('')
    try { await fn(); load() } catch (e) { setError(e.message) }
  }

  const q = query.trim().toLowerCase()
  const shown = (list || []).filter((b) => !q || b.code.toLowerCase().includes(q)
    || b.customerName.toLowerCase().includes(q) || (b.customerPhone || '').includes(q))

  return (
    <>
      <div className="admin-head">
        <h1 className="display">Đơn đặt sân</h1>
        <input className="search-small" placeholder="Tìm mã đơn, tên hoặc SĐT khách" value={query}
               onChange={(e) => setQuery(e.target.value)} aria-label="Tìm đơn" />
      </div>
      <div className="filter-row">
        <select aria-label="Cụm sân" value={f.venueId} onChange={(e) => setF({ ...f, venueId: e.target.value })}>
          <option value="">Tất cả cụm sân</option>
          {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
        <select aria-label="Trạng thái" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          <option value="">Mọi trạng thái</option>
          {Object.entries(BOOKING_STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
        <label className="inline-label">Từ <input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></label>
        <label className="inline-label">Đến <input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></label>
      </div>
      <ErrorNote error={error} />
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Mã</th><th>Ngày, giờ</th><th>Sân</th><th>Khách</th><th className="right">Tiền</th><th>Trạng thái</th><th /></tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.id}>
                <td className="num">{b.code}</td>
                <td>{dateLabel(b.date)} <span className="num">{hhmm(b.startTime)}–{hhmm(b.endTime)}</span></td>
                <td>{b.courtName}<br /><small className="muted">{b.venueName}</small></td>
                <td>{b.customerName}<br /><small><a href={`tel:${b.customerPhone}`}>{b.customerPhone}</a></small></td>
                <td className="right num">{money(b.totalPrice)}</td>
                <td><BookingBadge status={b.status} /></td>
                <td className="row-actions">
                  {b.status === 'CONFIRMED' && <button className="btn btn-small" onClick={() => act(() => api.checkIn(b.id))}>Check-in</button>}
                  {(b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && (
                    <button className="btn btn-small btn-ghost" onClick={() => {
                      const r = window.prompt('Lý do huỷ đơn (khách sẽ thấy):', 'Sân bảo trì')
                      if (r !== null) act(() => api.adminCancel(b.id, r))
                    }}>Huỷ</button>
                  )}
                </td>
              </tr>
            ))}
            {list && shown.length === 0 && <tr><td colSpan={7} className="muted">Không có đơn nào khớp bộ lọc.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
