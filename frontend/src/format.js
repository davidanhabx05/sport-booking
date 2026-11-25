export const SPORTS = {
  PICKLEBALL: { label: 'Pickleball', color: '#2B6CB0' },
  BADMINTON: { label: 'Cầu lông', color: '#2F7D4F' },
  FOOTBALL_5: { label: 'Bóng đá sân 5', color: '#7A5C12' },
  FOOTBALL_7: { label: 'Bóng đá sân 7', color: '#8A3B12' },
  TENNIS: { label: 'Tennis', color: '#6B3FA0' },
}

export const LEVELS = {
  BEGINNER: 'Mới chơi',
  INTERMEDIATE: 'Trung bình',
  ADVANCED: 'Khá / Giỏi',
}

export const BOOKING_STATUS = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', tone: 'warn' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'ok' },
  COMPLETED: { label: 'Đã chơi', tone: 'muted' },
  CANCELLED: { label: 'Đã huỷ', tone: 'bad' },
  EXPIRED: { label: 'Hết hạn giữ chỗ', tone: 'muted' },
}

export const MATCH_STATUS = {
  OPEN: { label: 'Đang tìm người', tone: 'ok' },
  FULL: { label: 'Đủ người', tone: 'muted' },
  CLOSED: { label: 'Đã đóng', tone: 'bad' },
}

export const money = (v) => (v == null ? '—' : v.toLocaleString('vi-VN') + 'đ')

export const shortMoney = (v) => {
  if (v == null) return '—'
  if (v >= 1_000_000) return (v / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 'tr'
  if (v >= 1000) return Math.round(v / 1000) + 'k'
  return String(v)
}

export const hhmm = (t) => (t ? t.slice(0, 5) : '')

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

export const dateLabel = (iso) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return `${WEEKDAYS[date.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}

export const isoDate = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const addDays = (date, n) => {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}
