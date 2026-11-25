import { useEffect, useMemo, useState, useCallback } from 'react'
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { SPORTS, money, hhmm, isoDate, addDays, dateLabel } from '../format'
import SlotGrid from '../components/SlotGrid'
import { SportTag, Stars, ErrorNote } from '../components/ui'

export default function VenueDetail() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => isoDate(addDays(new Date(), i))), [])
  const [date, setDate] = useState(params.get('date') || days[0])
  const [sport, setSport] = useState(params.get('sport') || '')
  const [venue, setVenue] = useState(null)
  const [grid, setGrid] = useState(null)
  const [reviews, setReviews] = useState([])
  const [selection, setSelection] = useState(null)
  const [note, setNote] = useState('')
  const [weeks, setWeeks] = useState(1)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [extra, setExtra] = useState([]) // sân thêm cùng giờ, đặt trong một đơn

  useEffect(() => {
    api.venue(id).then(setVenue).catch((e) => setError(e.message))
    api.reviews(id).then(setReviews).catch(() => {})
  }, [id])

  const loadGrid = useCallback(() => {
    return api.availability(id, date, sport).then(setGrid).catch((e) => setError(e.message))
  }, [id, date, sport])

  useEffect(() => {
    setSelection(null)
    setGrid(null)
    loadGrid()
    const t = setInterval(loadGrid, 30000) // làm mới để thấy người khác vừa đặt
    return () => clearInterval(t)
  }, [loadGrid])

  const sports = venue ? [...new Set(venue.courts.map((c) => c.sportType))] : []

  const picked = useMemo(() => {
    if (!selection || !grid) return null
    const court = grid.courts.find((c) => c.court.id === selection.courtId)
    if (!court) return null
    const slots = court.slots.slice(selection.start, selection.end)
    return {
      court: court.court,
      start: slots[0].start,
      end: slots[slots.length - 1].end,
      total: slots.reduce((sum, s) => sum + s.price, 0),
      hours: slots.length,
      perSession: slots.reduce((sum, s) => sum + s.price, 0),
    }
  }, [selection, grid])

  useEffect(() => {
    setExtra([])
  }, [selection])

  const slotsOf = (court) => court.slots.slice(selection.start, selection.end)
  const priceOf = (court) => slotsOf(court).reduce((sum, s) => sum + s.price, 0)
  const extraCandidates = picked && weeks === 1
    ? grid.courts.filter((c) => c.court.id !== picked.court.id && slotsOf(c).every((s) => s.status === 'AVAILABLE'))
    : []
  const extraTotal = grid
    ? grid.courts.filter((c) => extra.includes(c.court.id)).reduce((sum, c) => sum + priceOf(c), 0)
    : 0
  const toggleExtra = (id) =>
    setExtra((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const book = async () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }
    setBusy(true)
    setError('')
    try {
      if (extra.length > 0) {
        const bookings = await api.createMultiCourt({
          courtIds: [picked.court.id, ...extra],
          date,
          startTime: hhmm(picked.start),
          endTime: hhmm(picked.end),
          note: note || null,
        })
        navigate(`/bookings/${bookings[0].id}`)
        return
      }
      const body = { courtId: picked.court.id, startTime: hhmm(picked.start), endTime: hhmm(picked.end), note: note || null }
      const b = weeks > 1
        ? (await api.createRecurring({ ...body, startDate: date, weeks }))[0]
        : await api.createBooking({ ...body, date })
      navigate(`/bookings/${b.id}`)
    } catch (e) {
      setError(e.message)
      if (e.status === 409) { setSelection(null); loadGrid() }
    } finally {
      setBusy(false)
    }
  }

  if (!venue) return <div className="page"><ErrorNote error={error} />{!error && <p className="muted">Đang tải…</p>}</div>

  return (
    <div className="page venue-page">
      {venue.imageUrl && <img className="venue-cover" src={venue.imageUrl} alt={`Ảnh ${venue.name}`} />}
      <header className="venue-head">
        <div>
          <h1 className="display">{venue.name}</h1>
          <p className="muted">{venue.address}</p>
          <div className="tags">{sports.map((s) => <SportTag key={s} sport={s} />)}</div>
        </div>
        <dl className="venue-facts inline">
          <div><dt>Giờ mở cửa</dt><dd className="num">{hhmm(venue.openTime)}–{hhmm(venue.closeTime)}</dd></div>
          {venue.peakStart && <div><dt>Giờ cao điểm</dt><dd className="num">{hhmm(venue.peakStart)}–{hhmm(venue.peakEnd)}</dd></div>}
          <div><dt>Điện thoại</dt><dd><a href={`tel:${venue.phone}`}>{venue.phone}</a></dd></div>
          <div><dt>Đánh giá</dt><dd><Stars value={venue.rating} /></dd></div>
        </dl>
      </header>

      {venue.description && <p className="lead">{venue.description}</p>}

      <section className="booking-board" aria-labelledby="board-title">
        <h2 id="board-title" className="display h2">Chọn giờ</h2>
        <div className="day-strip" role="group" aria-label="Chọn ngày">
          {days.map((d, i) => (
            <button key={d} className={d === date ? 'day active' : 'day'} onClick={() => setDate(d)}>
              <span>{i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : dateLabel(d).split(',')[0]}</span>
              <strong>{d.slice(8)}/{d.slice(5, 7)}</strong>
            </button>
          ))}
        </div>
        {sports.length > 1 && (
          <div className="sport-pills light" role="group" aria-label="Lọc theo môn">
            <button className={!sport ? 'pill active' : 'pill'} onClick={() => setSport('')}>Tất cả sân</button>
            {sports.map((s) => (
              <button key={s} className={sport === s ? 'pill active' : 'pill'} onClick={() => setSport(s)}>{SPORTS[s].label}</button>
            ))}
          </div>
        )}
        <p className="hint">Bấm vào một ô để chọn giờ bắt đầu, bấm tiếp ô khác cùng hàng để kéo dài (tối đa 4 giờ). Giờ ghi màu vàng là giờ cao điểm, giá cao hơn.</p>
        {grid ? <SlotGrid data={grid} selection={selection} onSelect={setSelection} /> : <p className="muted">Đang tải lịch…</p>}
        <div className="legend">
          <span><i className="lg available" />Còn trống</span>
          <span><i className="lg selected" />Đang chọn</span>
          <span><i className="lg booked" />Đã đặt</span>
        </div>
      </section>

      <ErrorNote error={error} />

      {picked && (
        <div className="checkout-bar" role="region" aria-label="Giờ đã chọn">
          <div className="checkout-info">
            <strong>{[picked.court.name, ...grid.courts.filter((c) => extra.includes(c.court.id)).map((c) => c.court.name)].join(', ')}</strong>
            <span>{dateLabel(date)}, {hhmm(picked.start)}–{hhmm(picked.end)} ({picked.hours} giờ)</span>
          </div>
          {weeks > 1 && <p className="repeat-note">Giữ {hhmm(picked.start)}–{hhmm(picked.end)} vào {dateLabel(date).split(',')[0]} hằng tuần, {weeks} buổi, thanh toán một lần. Từ 4 tuần giảm 10%.</p>}
          {extraCandidates.length > 0 && (
            <fieldset className="multi-courts">
              <legend>Đặt thêm sân cùng giờ (thanh toán một lần)</legend>
              {extraCandidates.map((c) => (
                <label key={c.court.id}>
                  <input type="checkbox" checked={extra.includes(c.court.id)} onChange={() => toggleExtra(c.court.id)} />
                  {c.court.name} · {SPORTS[c.court.sportType]?.label} · {money(priceOf(c))}
                </label>
              ))}
            </fieldset>
          )}
          <input className="note-input" placeholder="Ghi chú cho chủ sân (không bắt buộc)" value={note}
                 onChange={(e) => setNote(e.target.value)} maxLength={500} aria-label="Ghi chú" />
          <label className="repeat">
            <span>Lặp lại</span>
            <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} aria-label="Lặp lại hàng tuần">
              <option value={1}>Không</option>
              {[2, 3, 4, 5, 6, 7, 8].map((w) => <option key={w} value={w}>{w} tuần</option>)}
            </select>
          </label>
          <div className="checkout-total num">
            {money(extra.length > 0
              ? picked.perSession + extraTotal
              : weeks >= 4 ? Math.round(picked.perSession * 0.9 / 1000) * 1000 * weeks : picked.perSession * weeks)}
            {weeks >= 4 && <small className="discount">giảm 10%</small>}
          </div>
          <button className="btn btn-ball" disabled={busy} onClick={book}>
            {busy ? 'Đang giữ chỗ…' : user ? 'Giữ chỗ và thanh toán' : 'Đăng nhập để đặt'}
          </button>
        </div>
      )}

      <section className="reviews" aria-labelledby="rv-title">
        <h2 id="rv-title" className="display h2">Người chơi nói gì</h2>
        {reviews.length === 0 && <p className="muted">Chưa có đánh giá. Bạn có thể đánh giá sau khi chơi tại đây, trong mục Lịch đặt của tôi.</p>}
        <ul className="review-list">
          {reviews.map((r) => (
            <li key={r.id}>
              <div className="review-top"><strong>{r.user.fullName}</strong><Stars value={r.rating} /></div>
              {r.comment && <p>{r.comment}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
