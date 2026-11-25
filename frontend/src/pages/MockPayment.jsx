import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { money } from '../format'
import { ErrorNote } from '../components/ui'

/** Màn giả lập cổng thanh toán – chỉ dùng khi demo (app.payment.mock-enabled=true). */
export default function MockPayment() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const txnRef = params.get('txnRef')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const confirm = async (success) => {
    setBusy(true)
    try {
      const p = await api.mockConfirm(txnRef, success)
      navigate(`/payment/result?status=${p.status === 'SUCCESS' ? 'success' : 'failed'}&method=MOCK&bookingId=${params.get('bookingId')}`,
        { replace: true })
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <div className="page narrow">
      <div className="mock-gateway">
        <p className="muted">Cổng thanh toán thử nghiệm</p>
        <h1 className="display">{money(Number(params.get('amount')))}</h1>
        <p>Đơn <strong>{params.get('code')}</strong>, giao dịch <span className="num">{txnRef}</span></p>
        <p className="muted">Màn hình này thay cho VNPay/MoMo khi chạy demo. Không có tiền thật nào bị trừ.</p>
        <ErrorNote error={error} />
        <div className="actions">
          <button className="btn btn-ball" disabled={busy} onClick={() => confirm(true)}>Xác nhận thanh toán</button>
          <button className="btn btn-ghost" disabled={busy} onClick={() => confirm(false)}>Giả lập thất bại</button>
        </div>
      </div>
    </div>
  )
}
