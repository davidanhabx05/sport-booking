import { hhmm, shortMoney, SPORTS } from '../format'

/**
 * Bảng giờ: mỗi hàng là một sân, mỗi cột là một khung 1 giờ.
 * selection = { courtId, start, end } với start/end là chỉ số cột (end không bao gồm).
 */
export default function SlotGrid({ data, selection, onSelect, maxHours = 4 }) {
  if (!data || data.courts.length === 0) {
    return <p className="muted">Không có sân nào phù hợp trong ngày này.</p>
  }
  const hours = data.courts[0].slots

  const isSelected = (courtId, i) =>
    selection && selection.courtId === courtId && i >= selection.start && i < selection.end

  const click = (court, i) => {
    const slots = court.slots
    if (slots[i].status !== 'AVAILABLE') return
    const s = selection
    // Bấm lại ô đang là lựa chọn duy nhất → bỏ chọn
    if (s && s.courtId === court.court.id && s.end - s.start === 1 && s.start === i) {
      onSelect(null)
      return
    }
    // Mở rộng lựa chọn trên cùng một sân nếu các ô ở giữa đều trống
    if (s && s.courtId === court.court.id) {
      const from = Math.min(s.start, i)
      const to = Math.max(s.end, i + 1)
      const allFree = slots.slice(from, to).every((x) => x.status === 'AVAILABLE')
      if (allFree && to - from <= maxHours && (i < s.start || i >= s.end)) {
        onSelect({ courtId: court.court.id, start: from, end: to })
        return
      }
    }
    onSelect({ courtId: court.court.id, start: i, end: i + 1 })
  }

  return (
    <div className="grid-wrap" role="region" aria-label="Bảng giờ trống" tabIndex={0}>
      <table className="slot-grid">
        <thead>
          <tr>
            <th scope="col" className="court-col">Sân</th>
            {hours.map((h) => (
              <th scope="col" key={h.start} className={h.peak ? 'peak' : ''}>{hhmm(h.start)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.courts.map((c) => (
            <tr key={c.court.id}>
              <th scope="row" className="court-col">
                <span className="court-name">{c.court.name}</span>
                <span className="court-sport" style={{ color: SPORTS[c.court.sportType]?.color }}>
                  {SPORTS[c.court.sportType]?.label}
                </span>
              </th>
              {c.slots.map((s, i) => {
                const sel = isSelected(c.court.id, i)
                const cls = ['slot', s.status.toLowerCase(), sel ? 'selected' : ''].join(' ')
                const label = `${c.court.name} ${hhmm(s.start)}–${hhmm(s.end)}: ${
                  s.status === 'AVAILABLE' ? 'còn trống, ' + s.price.toLocaleString('vi-VN') + ' đồng' :
                  s.status === 'BOOKED' ? 'đã có người đặt' : 'đã qua'}`
                return (
                  <td key={i}>
                    <button className={cls} disabled={s.status !== 'AVAILABLE'} aria-pressed={sel}
                            aria-label={label} onClick={() => click(c, i)}>
                      {s.status === 'AVAILABLE' ? shortMoney(s.price) : s.status === 'BOOKED' ? 'Đã đặt' : ''}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
