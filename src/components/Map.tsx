import { tracks } from '../config/track-layouts'
import { Maximize2 } from 'lucide-react'
const paths = tracks.map((t) => {
  const p = t.points
  let d = 'M' + p[0].join(' ')
  for (let i = 1; i <= p.length; i++) {
    const [x, y] = p[i % p.length],
      [a, b] = p[(i + 1) % p.length]
    if (i === p.length && !t.loop) break
    d += ' Q' + x + ' ' + y + ' ' + (x + a) / 2 + ' ' + (y + b) / 2
  }
  return d + (t.loop ? ' Z' : '')
})
export function MapButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="map" onClick={onClick} aria-label={label} title={label}>
      <svg
        viewBox="286 230 1790 735"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="19"
        aria-hidden
      >
        {paths.map((d, i) => (
          <path d={d} key={i} />
        ))}
        <circle cx="887" cy="380" r="95" stroke="none" fill="#ff611c" opacity=".26" />
        <circle cx="887" cy="380" r="45" fill="#ff611c" stroke="white" strokeWidth="14" />
      </svg>
      <Maximize2 size={13} />
    </button>
  )
}
