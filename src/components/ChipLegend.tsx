import type { Chip } from '../types'

/** 1.000, 5.000, 10.000: sempre con il punto delle migliaia. */
const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** Chiaro o scuro, per scegliere il colore del bordo e delle tacche della fiche. */
function isLight(hex: string): boolean {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return false
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16))
  return 0.299 * r + 0.587 * g + 0.114 * b > 160
}

export function ChipIcon({ color }: { color: string }) {
  const edge = isLight(color) ? '#1a1a1a' : '#ffffff'
  return (
    <svg className="chip-icon" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill={color} stroke={isLight(color) ? '#888' : '#ffffff66'} strokeWidth="1.5" />
      <circle cx="20" cy="20" r="14" fill="none" stroke={edge} strokeWidth="4" strokeDasharray="5.5 5.5" />
      <circle cx="20" cy="20" r="9" fill={color} stroke={edge} strokeOpacity="0.5" strokeWidth="1" />
    </svg>
  )
}

/** Legenda dei valori delle fiches, in ordine di valore. */
export function ChipLegend({ chips }: { chips: Chip[] }) {
  if (!chips.length) return null
  return (
    <div className="chip-legend" aria-label="Valore delle fiches">
      {[...chips].sort((a, b) => a.value - b.value).map((c, i) => (
        <div key={i} className="chip-item" title={c.name}>
          <ChipIcon color={c.color} />
          <b>{fmt(c.value)}</b>
        </div>
      ))}
    </div>
  )
}
