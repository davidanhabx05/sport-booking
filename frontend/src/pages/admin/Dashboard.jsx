import { useEffect, useState } from 'react'
import { api } from '../../api'
import { money, shortMoney, isoDate, addDays, SPORTS } from '../../format'
import { ErrorNote } from '../../components/ui'

const RANGES = [
  { days: 7, label: '7 ngày' },
  { days: 30, label: '30 ngày' },
  { days: 90, label: '90 ngày' },
]

export default function Dashboard() {
  const [venues, setVenues] = useState([])
  const [venueId, setVenueId] = useState('')
  const [days, setDays] = useState(30)
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { api.adminVenues().then(setVenues).catch(() => {}) }, [])
  useEffect(() => {
    const to = new Date()
    api.stats({ venueId, from: isoDate(addDays(to, -(days - 1))), to: isoDate(to) })
      .then(setStats).catch((e) => setError(e.message))
  }, [venueId, days])

  return (
    <>
      <div className="admin-head">
        <h1 className="display">Tổng quan</h1>
        <div className="filter-row">
          <select aria-label="Cụm sân" value={venueId} onChange={(e) => setVenueId(e.target.value)}>
            <option value="">Tất cả cụm sân</option>
            {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <div className="seg" role="group" aria-label="Khoảng thời gian">
            {RANGES.map((r) => (
              <button key={r.days} className={days === r.days ? 'active' : ''} onClick={() => setDays(r.days)}>{r.label}</button>
            ))}
          </div>
        </div>
      </div>
      <ErrorNote error={error} />
      {stats && (
        <>
          <dl className="kpis">
            <div><dt>Doanh thu</dt><dd className="num">{money(stats.totalRevenue)}</dd></div>
            <div><dt>Lượt đặt đã thanh toán</dt><dd className="num">{stats.confirmedBookings}</dd></div>
            <div><dt>Tỷ lệ lấp đầy</dt><dd className="num">{stats.occupancyRate}%</dd></div>
            <div><dt>Đơn bị huỷ</dt><dd className="num">{stats.cancelledBookings}</dd></div>
          </dl>

          <section className="panel">
            <h2 className="h3">Doanh thu theo ngày</h2>
            <RevenueChart data={stats.revenueByDay} />
          </section>

          <div className="panel-row">
            <section className="panel">
              <h2 className="h3">Theo môn</h2>
              <HBars rows={stats.revenueBySport.map((s) => ({ label: s.label, value: s.revenue, color: SPORTS[s.sport]?.color, note: `${s.bookings} lượt` }))} fmt={money} />
            </section>
            <section className="panel">
              <h2 className="h3">Giờ đông khách</h2>
              <HourBars data={stats.bookingsByHour} />
            </section>
          </div>

          <section className="panel">
            <h2 className="h3">Sân doanh thu cao nhất</h2>
            <table className="table">
              <thead><tr><th>Sân</th><th>Cụm sân</th><th className="right">Lượt</th><th className="right">Doanh thu</th></tr></thead>
              <tbody>
                {stats.topCourts.map((c) => (
                  <tr key={c.courtId}><td>{c.court}</td><td>{c.venue}</td><td className="right num">{c.bookings}</td><td className="right num">{money(c.revenue)}</td></tr>
                ))}
                {stats.topCourts.length === 0 && <tr><td colSpan={4} className="muted">Chưa có đơn nào trong khoảng này.</td></tr>}
              </tbody>
            </table>
          </section>
        </>
      )}
    </>
  )
}

function RevenueChart({ data }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(1, ...data.map((d) => d.revenue))
  const w = 720, h = 220, pad = 28
  const bw = (w - pad) / data.length
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${w} ${h + 24}`} role="img" aria-label="Biểu đồ doanh thu theo ngày">
        {[0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad} x2={w} y1={h - h * f * 0.9} y2={h - h * f * 0.9} className="gridline" />
            <text x={0} y={h - h * f * 0.9 + 4} className="axis">{shortMoney(max * f)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const bh = (d.revenue / max) * h * 0.9
          return (
            <g key={d.date} onMouseEnter={() => setHover(d)} onMouseLeave={() => setHover(null)}>
              <rect x={pad + i * bw + 1} y={0} width={Math.max(1, bw - 2)} height={h} fill="transparent" />
              <rect x={pad + i * bw + 1} y={h - bh} width={Math.max(1, bw - 2)} height={bh} rx={2}
                    className={hover?.date === d.date ? 'bar hot' : 'bar'} />
              {(data.length <= 14 || i % Math.ceil(data.length / 10) === 0) && (
                <text x={pad + i * bw + bw / 2} y={h + 16} className="axis" textAnchor="middle">{d.date.slice(8)}/{d.date.slice(5, 7)}</text>
              )}
            </g>
          )
        })}
      </svg>
      <p className="chart-readout" aria-live="polite">
        {hover ? <>{hover.date.split('-').reverse().join('/')}: <strong>{money(hover.revenue)}</strong></> : 'Rê chuột lên cột để xem doanh thu từng ngày'}
      </p>
    </div>
  )
}

function HBars({ rows, fmt }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (rows.length === 0) return <p className="muted">Chưa có dữ liệu.</p>
  return (
    <ul className="hbars">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="hb-label">{r.label}</span>
          <span className="hb-track"><span style={{ width: `${(r.value / max) * 100}%`, background: r.color }} /></span>
          <span className="hb-val num">{fmt(r.value)} <small>{r.note}</small></span>
        </li>
      ))}
    </ul>
  )
}

function HourBars({ data }) {
  if (data.length === 0) return <p className="muted">Chưa có dữ liệu.</p>
  const max = Math.max(...data.map((d) => d.count))
  return (
    <div className="hours" role="img" aria-label="Số giờ đã đặt theo khung giờ">
      {data.map((d) => (
        <div key={d.hour} className="hour-col" title={`${d.hour}h: ${d.count} giờ đã bán`}>
          <span style={{ height: `${(d.count / max) * 100}%` }} />
          <small>{d.hour}h</small>
        </div>
      ))}
    </div>
  )
}
