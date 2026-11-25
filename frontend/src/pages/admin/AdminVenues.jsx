import { useEffect, useState, useCallback } from 'react'
import { api } from '../../api'
import { SPORTS, money, hhmm } from '../../format'
import { ErrorNote, Modal, Badge } from '../../components/ui'

const emptyVenue = { name: '', address: '', district: '', description: '', phone: '', imageUrl: '',
  openTime: '06:00', closeTime: '22:00', peakStart: '17:00', peakEnd: '21:00', active: true }
const emptyCourt = { name: '', sportType: 'PICKLEBALL', pricePerHour: 100000, peakPricePerHour: '', indoor: true, active: true }

export default function AdminVenues() {
  const [venues, setVenues] = useState(null)
  const [error, setError] = useState('')
  const [venueForm, setVenueForm] = useState(null) // {id?, ...}
  const [courtForm, setCourtForm] = useState(null) // {venueId, id?, ...}

  const load = useCallback(() => { api.adminVenues().then(setVenues).catch((e) => setError(e.message)) }, [])
  useEffect(() => { load() }, [load])

  return (
    <>
      <div className="admin-head">
        <h1 className="display">Cụm sân và giá</h1>
        <button className="btn" onClick={() => setVenueForm({ ...emptyVenue })}>Thêm cụm sân</button>
      </div>
      <ErrorNote error={error} />
      {venues?.length === 0 && <div className="empty"><p>Bạn chưa có cụm sân nào. Thêm cụm sân đầu tiên để bắt đầu nhận khách.</p></div>}
      {venues?.map((v) => (
        <section key={v.id} className="panel venue-admin">
          <div className="venue-admin-head">
            {v.imageUrl && <img className="venue-admin-img" src={v.imageUrl} alt="" />}
            <div className="venue-admin-title">
              <h2 className="h3">{v.name} {!v.active && <Badge tone="bad">Tạm ngưng</Badge>}</h2>
              <p className="muted small">{v.address}, mở {hhmm(v.openTime)}–{hhmm(v.closeTime)}
                {v.peakStart && <>, cao điểm {hhmm(v.peakStart)}–{hhmm(v.peakEnd)}</>}</p>
            </div>
            <div className="row-actions">
              <label className="btn btn-small btn-ghost upload-btn">
                {v.imageUrl ? 'Đổi ảnh' : 'Tải ảnh sân'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
                       onChange={async (e) => {
                         const file = e.target.files?.[0]
                         e.target.value = ''
                         if (!file) return
                         setError('')
                         try { await api.uploadVenueImage(v.id, file); load() } catch (err) { setError(err.message) }
                       }} />
              </label>
              <button className="btn btn-small btn-ghost" onClick={() => setVenueForm({
                ...emptyVenue, ...v, openTime: hhmm(v.openTime), closeTime: hhmm(v.closeTime),
                peakStart: hhmm(v.peakStart), peakEnd: hhmm(v.peakEnd), description: v.description || '',
                phone: v.phone || '', imageUrl: v.imageUrl || '' })}>Sửa thông tin</button>
              <button className="btn btn-small" onClick={() => setCourtForm({ ...emptyCourt, venueId: v.id })}>Thêm sân</button>
            </div>
          </div>
          <table className="table">
            <thead><tr><th>Sân</th><th>Môn</th><th className="right">Giá thường</th><th className="right">Giá cao điểm</th><th>Trạng thái</th><th /></tr></thead>
            <tbody>
              {v.courts.map((c) => (
                <tr key={c.id}>
                  <td>{c.name} <small className="muted">{c.indoor ? 'trong nhà' : 'ngoài trời'}</small></td>
                  <td>{SPORTS[c.sportType]?.label}</td>
                  <td className="right num">{money(c.pricePerHour)}</td>
                  <td className="right num">{money(c.peakPricePerHour)}</td>
                  <td>{c.active ? <Badge tone="ok">Hoạt động</Badge> : <Badge tone="bad">Tạm ngưng</Badge>}</td>
                  <td><button className="link-btn" onClick={() => setCourtForm({ ...c, venueId: v.id, peakPricePerHour: c.peakPricePerHour ?? '' })}>Sửa</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}

      {venueForm && <VenueModal initial={venueForm} onClose={() => setVenueForm(null)} onSaved={() => { setVenueForm(null); load() }} />}
      {courtForm && <CourtModal initial={courtForm} onClose={() => setCourtForm(null)} onSaved={() => { setCourtForm(null); load() }} />}
    </>
  )
}

function VenueModal({ initial, onClose, onSaved }) {
  const [f, setF] = useState(initial)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    const body = { ...f, peakStart: f.peakStart || null, peakEnd: f.peakEnd || null }
    try {
      if (f.id) await api.updateVenue(f.id, body)
      else await api.createVenue(body)
      onSaved()
    } catch (err) { setError(err.message) }
  }
  return (
    <Modal title={f.id ? 'Sửa cụm sân' : 'Thêm cụm sân'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>Tên cụm sân<input required value={f.name} onChange={set('name')} /></label>
        <label>Địa chỉ<input required value={f.address} onChange={set('address')} /></label>
        <div className="form-row">
          <label>Quận<input required value={f.district} onChange={set('district')} placeholder="Cầu Giấy" /></label>
          <label>Điện thoại<input value={f.phone} onChange={set('phone')} /></label>
        </div>
        <label>Mô tả<textarea rows={2} value={f.description} onChange={set('description')} /></label>
        <div className="form-row">
          <label>Mở cửa<input type="time" step={3600} required value={f.openTime} onChange={set('openTime')} /></label>
          <label>Đóng cửa<input type="time" step={3600} required value={f.closeTime} onChange={set('closeTime')} /></label>
        </div>
        <div className="form-row">
          <label>Cao điểm từ<input type="time" step={3600} value={f.peakStart} onChange={set('peakStart')} /></label>
          <label>đến<input type="time" step={3600} value={f.peakEnd} onChange={set('peakEnd')} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={f.active} onChange={set('active')} /> Đang nhận khách</label>
        <ErrorNote error={error} />
        <button className="btn btn-ball" type="submit">Lưu cụm sân</button>
      </form>
    </Modal>
  )
}

function CourtModal({ initial, onClose, onSaved }) {
  const [f, setF] = useState(initial)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    const body = { name: f.name, sportType: f.sportType, pricePerHour: Number(f.pricePerHour),
      peakPricePerHour: f.peakPricePerHour === '' ? null : Number(f.peakPricePerHour), indoor: f.indoor, active: f.active }
    try {
      if (f.id) await api.updateCourt(f.id, body)
      else await api.addCourt(f.venueId, body)
      onSaved()
    } catch (err) { setError(err.message) }
  }
  return (
    <Modal title={f.id ? 'Sửa sân' : 'Thêm sân'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="form-row">
          <label>Tên sân<input required value={f.name} onChange={set('name')} placeholder="Sân số 1" /></label>
          <label>Môn
            <select value={f.sportType} onChange={set('sportType')}>
              {Object.entries(SPORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>Giá thường (đ/giờ)<input type="number" min={10000} step={1000} required value={f.pricePerHour} onChange={set('pricePerHour')} /></label>
          <label>Giá cao điểm (đ/giờ)<input type="number" min={10000} step={1000} value={f.peakPricePerHour} onChange={set('peakPricePerHour')} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={f.indoor} onChange={set('indoor')} /> Sân trong nhà</label>
        <label className="check"><input type="checkbox" checked={f.active} onChange={set('active')} /> Đang hoạt động</label>
        <ErrorNote error={error} />
        <button className="btn btn-ball" type="submit">Lưu sân</button>
      </form>
    </Modal>
  )
}
