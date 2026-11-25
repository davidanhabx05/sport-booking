import { useEffect, useState, useCallback } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { SPORTS, LEVELS, MATCH_STATUS, money, hhmm, dateLabel } from '../format'
import { SportTag, Badge, ErrorNote, Modal } from '../components/ui'

export default function Matches() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [filters, setFilters] = useState({ sport: '', level: '', district: '' })
  const [meta, setMeta] = useState(null)
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(null)
  const createFor = params.get('create')

  useEffect(() => { api.meta().then(setMeta).catch(() => {}) }, [])

  const load = useCallback(() => {
    setError('')
    const p = tab === 'mine' ? api.myMatches() : api.matches(filters)
    p.then(setList).catch((e) => { setError(e.message); setList([]) })
  }, [tab, filters])

  useEffect(() => { setList(null); load() }, [load])

  const act = async (fn) => {
    setError('')
    try { await fn(); load() } catch (e) { setError(e.message) }
  }

  return (
    <div className="page">
      <div className="list-head">
        <div>
          <h1 className="display">Ghép kèo</h1>
          <p className="muted">Đã đặt sân nhưng thiếu người? Đăng kèo để người cùng trình độ xin vào chơi và chia tiền sân.</p>
        </div>
        {user && <Link className="btn" to="/bookings">Đăng kèo từ đơn đã đặt</Link>}
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'all'} className={tab === 'all' ? 'tab active' : 'tab'} onClick={() => setTab('all')}>Kèo đang mở</button>
        {user && <button role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'tab active' : 'tab'} onClick={() => setTab('mine')}>Kèo của tôi</button>}
      </div>

      {tab === 'all' && (
        <div className="filter-row">
          <select aria-label="Môn" value={filters.sport} onChange={(e) => setFilters({ ...filters, sport: e.target.value })}>
            <option value="">Mọi môn</option>
            {Object.entries(SPORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
          <select aria-label="Trình độ" value={filters.level} onChange={(e) => setFilters({ ...filters, level: e.target.value })}>
            <option value="">Mọi trình độ</option>
            {Object.entries(LEVELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select aria-label="Quận" value={filters.district} onChange={(e) => setFilters({ ...filters, district: e.target.value })}>
            <option value="">Mọi quận</option>
            {meta?.districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      )}

      <ErrorNote error={error} />
      {list && list.length === 0 && (
        <div className="empty"><p>{tab === 'mine' ? 'Bạn chưa đăng hay tham gia kèo nào.' : 'Chưa có kèo nào khớp bộ lọc.'}</p></div>
      )}

      <ul className="match-list">
        {list?.map((m) => (
          <li key={m.id} className="match">
            <div className="match-time">
              <span className="display">{hhmm(m.startTime)}</span>
              <small>{dateLabel(m.date)}</small>
              <small>đến {hhmm(m.endTime)}</small>
            </div>
            <div className="match-body">
              <div className="match-title-row">
                <h3>{m.title}</h3>
                <Badge tone={MATCH_STATUS[m.status].tone}>{MATCH_STATUS[m.status].label}</Badge>
              </div>
              <p className="muted">
                <Link to={`/venues/${m.venueId}`}>{m.venueName}</Link>, {m.courtName}, {m.district}
              </p>
              <div className="tags">
                <SportTag sport={m.sportType} />
                <Badge>{LEVELS[m.skillLevel]}</Badge>
                {m.pricePerPerson > 0 && <Badge>{money(m.pricePerPerson)}/người</Badge>}
              </div>
              {m.description && <p>{m.description}</p>}
              <Seats need={m.slotsNeeded} taken={m.acceptedCount} />
              <p className="small">Chủ kèo: <strong>{m.host.fullName}</strong>
                {m.hostPhone && <> – <a href={`tel:${m.hostPhone}`}>{m.hostPhone}</a></>}</p>

              {m.isHost && <HostPanel m={m} act={act} />}

              {!m.isHost && m.participants.length > 0 && (
                <p className="small muted">Đã nhận: {m.participants.map((p) => p.user.fullName).join(', ')}</p>
              )}
            </div>
            <div className="match-side">
              {!m.isHost && !m.myStatus && m.status === 'OPEN' && (
                <button className="btn btn-ball" onClick={() => user ? setJoining(m) : navigate('/login', { state: { from: '/matches' } })}>
                  Xin vào kèo
                </button>
              )}
              {m.myStatus === 'PENDING' && <><Badge tone="warn">Chờ chủ kèo duyệt</Badge><button className="link-btn" onClick={() => act(() => api.leaveMatch(m.id))}>Rút yêu cầu</button></>}
              {m.myStatus === 'ACCEPTED' && <><Badge tone="ok">Bạn đã được nhận</Badge><button className="link-btn" onClick={() => act(() => api.leaveMatch(m.id))}>Rời kèo</button></>}
              {m.myStatus === 'REJECTED' && <Badge tone="bad">Chưa phù hợp lần này</Badge>}
            </div>
          </li>
        ))}
      </ul>

      {joining && (
        <JoinModal match={joining} onClose={() => setJoining(null)}
                   onDone={() => { setJoining(null); load() }} />
      )}
      {createFor && user && (
        <CreateModal bookingId={Number(createFor)} onClose={() => setParams({}, { replace: true })}
                     onDone={() => { setParams({}, { replace: true }); setTab('mine'); load() }} />
      )}
    </div>
  )
}

function Seats({ need, taken }) {
  return (
    <div className="seats" aria-label={`Đã nhận ${taken} trên ${need} người`}>
      {Array.from({ length: need }, (_, i) => <i key={i} className={i < taken ? 'on' : ''} />)}
      <span>{taken}/{need} người</span>
    </div>
  )
}

function HostPanel({ m, act }) {
  const pending = m.participants.filter((p) => p.status === 'PENDING')
  const accepted = m.participants.filter((p) => p.status === 'ACCEPTED')
  return (
    <div className="host-panel">
      {pending.length > 0 && <p className="small"><strong>{pending.length} người xin vào kèo</strong></p>}
      <ul>
        {[...pending, ...accepted].map((p) => (
          <li key={p.id}>
            <span><strong>{p.user.fullName}</strong> ({LEVELS[p.user.skillLevel] || 'chưa rõ trình'})
              {p.contactPhone && <> – <a href={`tel:${p.contactPhone}`}>{p.contactPhone}</a></>}
              {p.message && <em> “{p.message}”</em>}</span>
            {p.status === 'PENDING' ? (
              <span className="row-actions">
                <button className="btn btn-small" onClick={() => act(() => api.acceptParticipant(m.id, p.id))}>Nhận</button>
                <button className="btn btn-small btn-ghost" onClick={() => act(() => api.rejectParticipant(m.id, p.id))}>Từ chối</button>
              </span>
            ) : <Badge tone="ok">Đã nhận</Badge>}
          </li>
        ))}
      </ul>
      {m.status !== 'CLOSED' && (
        <button className="link-btn" onClick={() => window.confirm('Đóng kèo? Người khác sẽ không xin vào được nữa.') && act(() => api.closeMatch(m.id))}>
          Đóng kèo
        </button>
      )}
    </div>
  )
}

function JoinModal({ match, onClose, onDone }) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    try { await api.joinMatch(match.id, message); onDone() } catch (err) { setError(err.message) }
  }
  return (
    <Modal title="Xin vào kèo" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <p>{match.title}, {dateLabel(match.date)} lúc {hhmm(match.startTime)}.</p>
        <label>Lời nhắn cho chủ kèo
          <textarea rows={3} maxLength={300} placeholder="Ví dụ: mình chơi được 1 năm, đi cùng 1 bạn nữa" value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
        <p className="small muted">Khi được nhận, bạn sẽ thấy số điện thoại của chủ kèo; chủ kèo cũng thấy số của bạn.</p>
        <ErrorNote error={error} />
        <button className="btn btn-ball" type="submit">Gửi yêu cầu</button>
      </form>
    </Modal>
  )
}

function CreateModal({ bookingId, onClose, onDone }) {
  const [booking, setBooking] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', skillLevel: 'INTERMEDIATE', slotsNeeded: 2, pricePerPerson: '' })
  const [error, setError] = useState('')

  useEffect(() => {
    api.booking(bookingId).then((b) => {
      setBooking(b)
      setForm((f) => ({ ...f, title: `Tìm người chơi ${SPORTS[b.sportType].label.toLowerCase()} ${dateLabel(b.date)}` }))
    }).catch((e) => setError(e.message))
  }, [bookingId])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    try {
      await api.createMatch({ ...form, bookingId, slotsNeeded: Number(form.slotsNeeded),
        pricePerPerson: form.pricePerPerson === '' ? null : Number(form.pricePerPerson) })
      onDone()
    } catch (err) { setError(err.message) }
  }

  return (
    <Modal title="Đăng kèo tìm người" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {booking && <p className="muted">{booking.venueName}, {booking.courtName}, {dateLabel(booking.date)} {hhmm(booking.startTime)}–{hhmm(booking.endTime)}</p>}
        <label>Tiêu đề<input required maxLength={150} value={form.title} onChange={set('title')} /></label>
        <label>Mô tả<textarea rows={3} maxLength={1000} value={form.description} onChange={set('description')} placeholder="Phong cách chơi, có sẵn vợt/bóng không…" /></label>
        <div className="form-row">
          <label>Trình độ
            <select value={form.skillLevel} onChange={set('skillLevel')}>
              {Object.entries(LEVELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <label>Cần thêm<input type="number" min={1} max={20} required value={form.slotsNeeded} onChange={set('slotsNeeded')} /></label>
          <label>Góp mỗi người (đ)<input type="number" min={0} step={1000} value={form.pricePerPerson} onChange={set('pricePerPerson')} /></label>
        </div>
        <ErrorNote error={error} />
        <button className="btn btn-ball" type="submit">Đăng kèo</button>
      </form>
    </Modal>
  )
}
