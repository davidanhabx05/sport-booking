// Gọi REST API của backend. Token JWT lưu ở localStorage và gắn vào header Authorization.
const BASE = import.meta.env.VITE_API_URL || ''

export function getToken() {
  try { return localStorage.getItem('token') } catch { return null }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem('token', token)
    else localStorage.removeItem('token')
  } catch { /* trình duyệt chặn storage */ }
}

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError(0, 'Không kết nối được máy chủ. Kiểm tra backend đã chạy ở cổng 8080 chưa.')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token) {
      setToken(null)
      window.dispatchEvent(new Event('auth-expired'))
    }
    throw new ApiError(res.status, data?.message || `Lỗi ${res.status}`, data?.errors)
  }
  return data
}

const qs = (params) => {
  const p = Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')
  return p.length ? '?' + new URLSearchParams(p).toString() : ''
}

export const api = {
  // Auth
  login: (b) => request('POST', '/api/auth/login', b),
  register: (b) => request('POST', '/api/auth/register', b),
  me: () => request('GET', '/api/auth/me'),
  updateMe: (b) => request('PUT', '/api/auth/me', b),
  changePassword: (b) => request('PUT', '/api/auth/me/password', b),

  // Public
  meta: () => request('GET', '/api/meta'),
  venues: (params) => request('GET', '/api/venues' + qs(params)),
  venue: (id) => request('GET', `/api/venues/${id}`),
  availability: (id, date, sport) => request('GET', `/api/venues/${id}/availability` + qs({ date, sport })),
  reviews: (id) => request('GET', `/api/venues/${id}/reviews`),
  addReview: (id, b) => request('POST', `/api/venues/${id}/reviews`, b),

  // Bookings
  createBooking: (b) => request('POST', '/api/bookings', b),
  createRecurring: (b) => request('POST', '/api/bookings/recurring', b),
  createMultiCourt: (b) => request('POST', '/api/bookings/multi', b),
  myBookings: () => request('GET', '/api/bookings/my'),
  booking: (id) => request('GET', `/api/bookings/${id}`),
  cancelBooking: (id, reason) => request('POST', `/api/bookings/${id}/cancel`, { reason }),

  // Payments
  pay: (bookingId, method) => request('POST', `/api/payments/bookings/${bookingId}` + qs({ method })),
  payments: (bookingId) => request('GET', `/api/payments/bookings/${bookingId}`),
  mockConfirm: (txnRef, success) => request('POST', '/api/payments/mock/confirm', { txnRef, success }),

  // Matchmaking
  matches: (params) => request('GET', '/api/matches' + qs(params)),
  myMatches: () => request('GET', '/api/matches/my'),
  createMatch: (b) => request('POST', '/api/matches', b),
  joinMatch: (id, message) => request('POST', `/api/matches/${id}/join`, { message }),
  leaveMatch: (id) => request('POST', `/api/matches/${id}/leave`),
  acceptParticipant: (id, pid) => request('POST', `/api/matches/${id}/participants/${pid}/accept`),
  rejectParticipant: (id, pid) => request('POST', `/api/matches/${id}/participants/${pid}/reject`),
  closeMatch: (id) => request('POST', `/api/matches/${id}/close`),

  // Notifications (realtime qua Server-Sent Events)
  notifications: () => request('GET', '/api/notifications'),
  readNotification: (id) => request('POST', `/api/notifications/${id}/read`),
  readAllNotifications: () => request('POST', '/api/notifications/read-all'),
  notificationStreamUrl: () => `${BASE}/api/notifications/stream?token=${encodeURIComponent(getToken() || '')}`,

  // Admin / Owner
  uploadVenueImage: async (id, file) => {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`${BASE}/api/admin/venues/${id}/image`, {
      method: 'POST', headers: { Authorization: `Bearer ${getToken()}` }, body: form,
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) throw new ApiError(res.status, data?.message || `Lỗi ${res.status}`)
    return data
  },
  adminVenues: () => request('GET', '/api/admin/venues'),
  createVenue: (b) => request('POST', '/api/admin/venues', b),
  updateVenue: (id, b) => request('PUT', `/api/admin/venues/${id}`, b),
  addCourt: (venueId, b) => request('POST', `/api/admin/venues/${venueId}/courts`, b),
  updateCourt: (id, b) => request('PUT', `/api/admin/courts/${id}`, b),
  adminBookings: (params) => request('GET', '/api/admin/bookings' + qs(params)),
  checkIn: (id) => request('POST', `/api/admin/bookings/${id}/check-in`),
  adminCancel: (id, reason) => request('POST', `/api/admin/bookings/${id}/cancel`, { reason }),
  stats: (params) => request('GET', '/api/admin/stats' + qs(params)),
  users: () => request('GET', '/api/admin/users'),
  updateUser: (id, b) => request('PUT', `/api/admin/users/${id}`, b),
}
