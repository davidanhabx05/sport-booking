import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { money, hhmm, dateLabel, isoDate } from '../format'
import { BookingBadge, SportTag, ErrorNote, Modal } from '../components/ui'

const TABS = [
  { key: 'upcoming', label: 'Sắp tới' },
  { key: 'past', label: 'Đã qua' },
  { key: 'cancelled', label: 'Đã huỷ / hết hạn' },
]

export default function MyBookings() {
  const [list, setList] = useState(null)
  const [tab, setTab] = useState('upcoming')
  const [error, setError] = useState('')
  const [reviewFor, setReviewFor] = useState(null)

  useEffect(() => { api.myBookings().then(setList).catch((e) => setError(e.message)) }, [])

  const today = isoDate(new Date())
  const filtered = (list || []).filter((b) => {
    if (tab === 'cancelled') return b.status === 'CANCELLED' || b.status === 'EXPIRED'
    if (tab === 'past') return b.status === 'COMPLETED' || (b.status === 'CONFIRMED' && b.date < today)
    return b.status === 'PENDING_PAYMENT' || (b.status === 'CONFIRMED' && b.date >= today)
  })
  if (tab === 'upcoming') filtered.sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))

  return (
    <div className="page">
      <h1 className="display">Lịch đặt của tôi</h1>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'tab active' : 'tab'}
                  onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>
      <ErrorNote error={error} />
      {list && filtered.length === 0 && (
        <div className="empty">
          <p>{tab === 'upcoming' ? 'Bạn chưa có lịch nào sắp tới.' : 'Không có đơn nào trong mục này.'}</p>
          {tab === 'upcoming' && <Link className="btn" to="/">Tìm sân trống</Link>}
        </div>
      )}
      <ul className="booking-list">
        {filtered.map((b) => (
          <li key={b.id} className="booking-row">
            <div className="booking-when">
              <span className="display">{hhmm(b.startTime)}</span>
              <small>{dateLabel(b.date)}</small>
            </div>
            <div className="booking-what">
              <Link to={`/bookings/${b.id}`}><strong>{b.venueName}</strong></Link>
              <span>{b.courtName}, đến {hhmm(b.endTime)} <SportTag sport={b.sportType} /></span>
              <small className="muted">Mã {b.code}{b.groupCode && <>, định kỳ {b.groupSize} buổi</>}</small>
            </div>
            <div className="booking-side">
              <span className="num">{money(b.totalPrice)}</span>
              <BookingBadge status={b.status} />
              {b.status === 'PENDING_PAYMENT' && <Link className="btn btn-small btn-ball" to={`/bookings/${b.id}`}>Thanh toán</Link>}
              {tab === 'upcoming' && b.status === 'CONFIRMED' && !b.hasMatchPost &&
                <Link className="link-btn" to={`/matches?create=${b.id}`}>Tìm người chơi cùng</Link>}
              {tab === 'past' && <button className="link-btn" onClick={() => setReviewFor(b)}>Đánh giá sân</button>}
            </div>
          </li>
        ))}
      </ul>
      {reviewFor && <ReviewModal booking={reviewFor} onClose={() => setReviewFor(null)} />}
    </div>
  )
}

function ReviewModal({ booking, onClose }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    try {
      await api.addReview(booking.venueId, { bookingId: booking.id, rating, comment })
      setDone(true)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal title={`Đánh giá ${booking.venueName}`} onClose={onClose}>
      {done ? (
        <><p>Đã gửi đánh giá. Cảm ơn bạn!</p><button className="btn" onClick={onClose}>Đóng</button></>
      ) : (
        <form onSubmit={submit} className="form">
          <fieldset className="rating-pick">
            <legend>Chấm điểm</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={n <= rating ? 'on' : ''}>
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
                <span aria-hidden="true">★</span><span className="sr-only">{n} sao</span>
              </label>
            ))}
          </fieldset>
          <label>Nhận xét
            <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} />
          </label>
          <ErrorNote error={error} />
          <button className="btn btn-ball" type="submit">Gửi đánh giá</button>
        </form>
      )}
    </Modal>
  )
}
