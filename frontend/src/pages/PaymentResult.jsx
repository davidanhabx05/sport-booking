import { useSearchParams, Link } from 'react-router-dom'

/** Trang đích sau khi cổng thanh toán chuyển hướng về (VNPay/MoMo/Mock). */
export default function PaymentResult() {
  const [params] = useSearchParams()
  const ok = params.get('status') === 'success'
  const bookingId = params.get('bookingId')

  return (
    <div className="page narrow result">
      <div className={ok ? 'result-mark ok' : 'result-mark bad'} aria-hidden="true">{ok ? '✓' : '!'}</div>
      <h1 className="display">{ok ? 'Đặt sân thành công' : 'Thanh toán chưa thành công'}</h1>
      <p className="lead">
        {ok
          ? 'Sân đã được giữ cho bạn. Đến sân, đọc mã đặt sân cho nhân viên để check-in.'
          : 'Giao dịch bị huỷ hoặc lỗi. Nếu còn trong thời gian giữ chỗ, bạn có thể thanh toán lại.'}
      </p>
      <div className="actions">
        {bookingId && bookingId !== 'null' && <Link className="btn btn-ball" to={`/bookings/${bookingId}`}>Xem đơn đặt sân</Link>}
        {ok && <Link className="btn btn-ghost" to="/matches">Tìm người chơi cùng</Link>}
        {!ok && <Link className="btn btn-ghost" to="/bookings">Lịch đặt của tôi</Link>}
      </div>
    </div>
  )
}
