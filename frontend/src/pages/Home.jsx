import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { SPORTS, money, hhmm } from '../format'
import { SportTag, Stars, ErrorNote } from '../components/ui'

export default function Home() {
  const [params, setParams] = useSearchParams()
  const sport = params.get('sport') || ''
  const district = params.get('district') || ''
  const [keyword, setKeyword] = useState(params.get('q') || '')
  const [meta, setMeta] = useState(null)
  const [venues, setVenues] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { api.meta().then(setMeta).catch(() => {}) }, [])

  useEffect(() => {
    setVenues(null)
    setError('')
    api.venues({ sport, district, keyword: params.get('q') || '' })
      .then(setVenues)
      .catch((e) => { setError(e.message); setVenues([]) })
  }, [sport, district, params])

  const update = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  return (
    <>
      <section className="hero">
        <svg className="hero-court" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect x="20" y="20" width="560" height="260" />
          <line x1="300" y1="20" x2="300" y2="280" />
          <rect x="20" y="80" width="140" height="140" />
          <rect x="440" y="80" width="140" height="140" />
          <circle cx="300" cy="150" r="46" />
        </svg>
        <div className="hero-inner">
          <h1 className="display hero-title">Tối nay<br />đánh ở đâu?</h1>
          <p className="hero-sub">Xem giờ trống của các cụm sân pickleball, cầu lông, bóng đá và tennis quanh Hà Nội, giữ chỗ và thanh toán trong một phút.</p>

          <form className="search" onSubmit={(e) => { e.preventDefault(); update('q', keyword.trim()) }}>
            <div className="sport-pills" role="group" aria-label="Chọn môn">
              <button type="button" className={!sport ? 'pill active' : 'pill'} onClick={() => update('sport', '')}>Tất cả</button>
              {Object.entries(SPORTS).map(([key, s]) => (
                <button type="button" key={key} className={sport === key ? 'pill active' : 'pill'}
                        onClick={() => update('sport', key)}>{s.label}</button>
              ))}
            </div>
            <div className="search-row">
              <label className="sr-only" htmlFor="district">Quận</label>
              <select id="district" value={district} onChange={(e) => update('district', e.target.value)}>
                <option value="">Mọi quận</option>
                {meta?.districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <label className="sr-only" htmlFor="kw">Tên sân hoặc đường</label>
              <input id="kw" placeholder="Tên sân hoặc tên đường" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
              <button className="btn btn-ball" type="submit">Tìm sân</button>
            </div>
          </form>
        </div>
      </section>

      <section className="page">
        <div className="list-head">
          <h2 className="display h2">{venues ? `${venues.length} cụm sân` : 'Đang tìm sân…'}</h2>
          <Link to="/matches" className="text-link">Chưa đủ người? Xem các kèo đang tìm thêm bạn</Link>
        </div>
        <ErrorNote error={error} />

        {venues && venues.length === 0 && !error && (
          <div className="empty">
            <p>Không có cụm sân nào khớp bộ lọc.</p>
            <button className="btn btn-ghost" onClick={() => { setKeyword(''); setParams({}) }}>Xoá bộ lọc</button>
          </div>
        )}

        <ul className="venue-list">
          {venues?.map((v) => (
            <li key={v.id}>
              <Link to={`/venues/${v.id}${sport ? `?sport=${sport}` : ''}`} className="venue-row">
                {v.imageUrl
                  ? <img className="venue-thumb" src={v.imageUrl} alt="" loading="lazy" />
                  : <span className="venue-thumb placeholder" aria-hidden="true" style={{ '--c': SPORTS[v.sports[0]]?.color }} />}
                <div className="venue-main">
                  <h3>{v.name}</h3>
                  <p className="muted">{v.address}</p>
                  <div className="tags">{v.sports.map((s) => <SportTag key={s} sport={s} />)}</div>
                </div>
                <dl className="venue-facts">
                  <div><dt>Giá từ</dt><dd className="num">{money(v.minPrice)}<small>/giờ</small></dd></div>
                  <div><dt>Mở cửa</dt><dd className="num">{hhmm(v.openTime)}–{hhmm(v.closeTime)}</dd></div>
                  <div><dt>Đánh giá</dt><dd><Stars value={v.rating} />{v.reviewCount > 0 && <small> ({v.reviewCount})</small>}</dd></div>
                </dl>
                <span className="venue-cta">Xem giờ trống</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
