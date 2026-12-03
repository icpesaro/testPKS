import type { Level } from '../types'

const num = (v: string) => Math.max(0, Number(v) || 0)

export function LevelsEditor({
  levels,
  onChange,
  currentIndex,
}: {
  levels: Level[]
  onChange: (levels: Level[]) => void
  currentIndex?: number
}) {
  const set = (i: number, patch: Partial<Level>) =>
    onChange(levels.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const remove = (i: number) => onChange(levels.filter((_, j) => j !== i))
  const addLevel = () => {
    const last = [...levels].reverse().find((l) => !l.isBreak)
    const bb = last ? last.bigBlind * 2 : 100
    onChange([...levels, { smallBlind: bb / 2, bigBlind: bb, ante: last?.ante ? bb : 0, minutes: last?.minutes ?? 15, isBreak: false }])
  }
  const addBreak = () => onChange([...levels, { smallBlind: 0, bigBlind: 0, ante: 0, minutes: 10, isBreak: true }])

  const numbers = levels.map((_, i) => levels.slice(0, i + 1).filter((x) => !x.isBreak).length)
  return (
    <div className="levels">
      <table>
        <thead>
          <tr><th>#</th><th>SB</th><th>BB</th><th>Ante</th><th>Min</th><th></th></tr>
        </thead>
        <tbody>
          {levels.map((l, i) => (
            <tr key={i} className={`${l.isBreak ? 'break-row' : ''} ${i === currentIndex ? 'current-row' : ''}`}>
              <td>{l.isBreak ? '☕' : numbers[i]}</td>
              {l.isBreak ? (
                <td colSpan={3}>Pausa</td>
              ) : (
                <>
                  <td><input inputMode="numeric" value={l.smallBlind} onChange={(e) => set(i, { smallBlind: num(e.target.value) })} /></td>
                  <td><input inputMode="numeric" value={l.bigBlind} onChange={(e) => set(i, { bigBlind: num(e.target.value) })} /></td>
                  <td><input inputMode="numeric" value={l.ante} onChange={(e) => set(i, { ante: num(e.target.value) })} /></td>
                </>
              )}
              <td><input inputMode="numeric" value={l.minutes} onChange={(e) => set(i, { minutes: Math.max(1, num(e.target.value)) })} /></td>
              <td><button className="icon" title="Rimuovi" onClick={() => remove(i)} disabled={levels.length <= 1}>✕</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row">
        <button onClick={addLevel}>+ Livello</button>
        <button onClick={addBreak}>+ Pausa</button>
      </div>
    </div>
  )
}
