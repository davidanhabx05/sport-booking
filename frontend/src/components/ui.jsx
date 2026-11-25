import { SPORTS, BOOKING_STATUS } from '../format'

export function SportTag({ sport }) {
  const s = SPORTS[sport]
  if (!s) return null
  return (
    <span className="sport-tag" style={{ '--c': s.color }}>
      <i aria-hidden="true" />{s.label}
    </span>
  )
}

export function Badge({ tone = 'muted', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function BookingBadge({ status }) {
  const s = BOOKING_STATUS[status] || { label: status, tone: 'muted' }
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function ErrorNote({ error }) {
  if (!error) return null
  return <p className="error-note" role="alert">{error}</p>
}

export function Stars({ value }) {
  if (value == null) return <span className="muted">Chưa có đánh giá</span>
  return (
    <span className="stars" aria-label={`${value} trên 5 sao`}>
      <span className="stars-num">{value.toFixed(1)}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18l-6.5 4 1.7-7.4-5.7-5 7.5-.7z" />
      </svg>
    </span>
  )
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}
