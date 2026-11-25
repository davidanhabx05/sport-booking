import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../api'
import { money, hhmm, dateLabel } from '../format'
import { BookingBadge, SportTag, ErrorNote } from '../components/ui'

const METHOD_INFO = {
  VNPAY: { name: 'VNPay', desc: 'Thẻ ATM nội địa, thẻ quốc tế, QR ngân hàng' },
  MOMO: { name: 'Ví MoMo', desc: 'Quét mã bằng ứng dụng MoMo' },
  MOCK: { name: 'Thanh toán thử', desc: 'Dùng khi demo, không trừ tiền thật' },
}

function useCountdown(until) {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (!until) return
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(until) - new Date()) / 1000)))
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [until])
  return left
}

export default function BookingDetail() {
  const { id } = useParams()
  const [booking, setBooking] = useState(null)
  const [methods, setMethods] = useState([])
  const [method, setMethod] = useState('')
  const [payments, setPayments] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    api.booking(id).then(setBooking).catch((e) => setError(e.message))
    api.payments(id).then(setPayments).catch(() => {})
  }, [id])

  useEffect(() => {
    load()
    api.meta().then((m) => { setMethods(m.paymentMethods); setMethod(m.paymentMethods[0] || '') }).catch(() => {})
  }, [load])

  const left = useCountdown(booking?.status === 'PENDING_PAYMENT' ? booking.holdExpiresAt : null)

  const pay = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await api.pay(booking.id, method)
      window.location.href = res.paymentUrl
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  const cancel = async () => {
    const reason = window.prompt('Lý do huỷ (không bắt buộc):', '')
    if (reason === null) return
    try {
      setBooking(await api.cancelBooking(booking.id, reason))
    } catch (e) {
      setError(e.message)
    }
  }

  if (!booking) return <div className="page narrow"><ErrorNote error={error} />{!error && <p className="muted">Đang tải…</p>}</div>

  const pending = booking.status === 'PENDING_PAYMENT' && left > 0 && booking.payableAmount > 0
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')

  return (
    <div className="page narrow">
      <Link to="/bookings" className="text-link">Lịch đặt của tôi</Link>
      <div className="ticket">
        <div className="ticket-top">
          <div>
            <p className="muted">Mã đặt sân</p>
            <p className="display ticket-code">{booking.code}</p>
          </div>
          <BookingBadge status={booking.status} />
        </div>
        <div className="ticket-body">
          <h1 className="h2 display">{booking.venueName}</h1>
          <p className="muted">{booking.venueAddress}</p>
          <dl className="ticket-facts">
            <div><dt>Sân</dt><dd>{booking.courtName} <SportTag sport={booking.sportType} /></dd></div>
            <div><dt>Ngày</dt><dd>{dateLabel(booking.date)}/{booking.date.slice(0, 4)}</dd></div>
            <div><dt>Giờ</dt><dd className="num big">{hhmm(booking.startTime)}–{hhmm(booking.endTime)}</dd></div>
            <div><dt>{booking.groupCode ? "Giá mỗi buổi" : "Tổng tiền"}</dt><dd className="num big">{money(booking.totalPrice)}</dd></div>
          </dl>
          {booking.groupCode && (
            <p className="group-note">Đặt định kỳ <strong>{booking.groupSize} buổi</strong> hằng tuần, mã nhóm <span className="num">{booking.groupCode}</span>. Một lần thanh toán xác nhận cả nhóm.</p>
          )}
          {booking.note && <p><strong>Ghi chú:</strong> {booking.note}</p>}
          {booking.cancelReason && <p className="muted">Lý do huỷ: {booking.cancelReason}</p>}
        </div>
      </div>

      {pending && (
        <section className="pay-box" aria-labelledby="pay-title">
          <div className="hold">
            <h2 id="pay-title" className="display h2">Thanh toán để giữ sân</h2>
            <p>Sân được giữ cho bạn thêm <strong className="num countdown" aria-live="polite">{mm}:{ss}</strong>. Hết thời gian, khung giờ sẽ mở lại cho người khác.</p>
          </div>
          {methods.length === 0 ? (
            <p className="error-note">Hệ thống chưa bật phương thức thanh toán nào.</p>
          ) : (
            <fieldset className="methods">
              <legend className="sr-only">Phương thức thanh toán</legend>
              {methods.map((m) => (
                <label key={m} className={method === m ? 'method active' : 'method'}>
                  <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} />
                  <span><strong>{METHOD_INFO[m]?.name || m}</strong><small>{METHOD_INFO[m]?.desc}</small></span>
                </label>
              ))}
            </fieldset>
          )}
          <ErrorNote error={error} />
          <div className="actions">
            <button className="btn btn-ball" disabled={busy || !method} onClick={pay}>
              {busy ? 'Đang chuyển sang cổng thanh toán…' : `Thanh toán ${money(booking.payableAmount)}`}
            </button>
            <button className="btn btn-ghost" onClick={cancel}>Huỷ đơn</button>
          </div>
        </section>
      )}

      {booking.status === 'PENDING_PAYMENT' && left === 0 && (
        <p className="error-note">Đã hết thời gian giữ chỗ. <Link to={`/venues/${booking.venueId}`}>Chọn lại giờ</Link></p>
      )}

      {booking.status === 'CONFIRMED' && (
        <div className="actions">
          {!booking.hasMatchPost && <Link className="btn" to={`/matches?create=${booking.id}`}>Tìm thêm người chơi cùng</Link>}
          <button className="btn btn-ghost" onClick={cancel}>Huỷ đặt sân</button>
          <ErrorNote error={error} />
        </div>
      )}

      {payments.length > 0 && (
        <section className="pay-history">
          <h2 className="h3">Lịch sử giao dịch</h2>
          <table className="table">
            <thead><tr><th>Mã giao dịch</th><th>Phương thức</th><th>Số tiền</th><th>Kết quả</th></tr></thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="num">{p.txnRef}</td>
                  <td>{METHOD_INFO[p.method]?.name}</td>
                  <td className="num">{money(p.amount)}</td>
                  <td>{p.status === 'SUCCESS' ? 'Thành công' : p.status === 'FAILED' ? 'Thất bại' : 'Đang chờ'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}
