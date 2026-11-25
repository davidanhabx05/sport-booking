import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'

const timeAgo = (iso) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'vừa xong'
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`
  return `${Math.floor(diff / 86400)} ngày trước`
}

/**
 * Chuông thông báo: tải danh sách khi mở trang, sau đó nghe sự kiện realtime qua EventSource (SSE).
 * Khi mất kết nối, trình duyệt tự kết nối lại.
 */
export default function NotificationBell({ onNavigate }) {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const boxRef = useRef(null)

  const load = useCallback(() => { api.notifications().then(setItems).catch(() => {}) }, [])

  useEffect(() => {
    load()
    let es
    try {
      es = new EventSource(api.notificationStreamUrl())
      es.addEventListener('notification', (e) => {
        const n = JSON.parse(e.data)
        setItems((list) => [n, ...list.filter((x) => x.id !== n.id)].slice(0, 30))
        setToast(n)
      })
    } catch { /* trình duyệt không hỗ trợ SSE */ }
    return () => es && es.close()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (!open) return
    const close = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  const unread = items.filter((n) => !n.read).length

  const go = (n) => {
    if (!n.read) {
      api.readNotification(n.id).catch(() => {})
      setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
    }
    setOpen(false)
    setToast(null)
    onNavigate?.()
    if (n.link) navigate(n.link)
  }

  const readAll = () => {
    api.readAllNotifications().catch(() => {})
    setItems((list) => list.map((x) => ({ ...x, read: true })))
  }

  return (
    <div className="bell" ref={boxRef}>
      <button className="bell-btn" aria-label={`Thông báo, ${unread} chưa đọc`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3a1.5 1.5 0 0 0-3 0v1.16A7 7 0 0 0 5 11v5l-2 2v1h18v-1Z" />
        </svg>
        {unread > 0 && <span className="bell-count">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="bell-panel" role="dialog" aria-label="Thông báo">
          <div className="bell-head">
            <strong>Thông báo</strong>
            {unread > 0 && <button className="link-btn" onClick={readAll}>Đánh dấu đã đọc hết</button>}
          </div>
          {items.length === 0 && <p className="muted small bell-empty">Chưa có thông báo. Khi đặt sân hoặc có người xin vào kèo, bạn sẽ thấy ở đây ngay.</p>}
          <ul>
            {items.map((n) => (
              <li key={n.id}>
                <button className={n.read ? 'bell-item' : 'bell-item unread'} onClick={() => go(n)}>
                  <strong>{n.title}</strong>
                  {n.message && <span>{n.message}</span>}
                  <small>{timeAgo(n.createdAt)}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {toast && !open && (
        <button className="bell-toast" role="status" onClick={() => go(toast)}>
          <strong>{toast.title}</strong>
          {toast.message && <span>{toast.message}</span>}
        </button>
      )}
    </div>
  )
}
