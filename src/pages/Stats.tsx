import { useMemo, useState } from 'react'
import { useTournaments } from '../hooks'
import { seasonStats } from '../lib/stats'

const money = (n: number) => `${n > 0 ? '+' : ''}€ ${n}`

export function Stats() {
  const { data, loading, error } = useTournaments()
  const years = useMemo(
    () => [...new Set(data.filter((t) => t.status === 'finished').map((t) => t.date.slice(0, 4)))].sort().reverse(),
    [data],
  )
  const [year, setYear] = useState<string>('tutti')
  const filtered = year === 'tutti' ? data : data.filter((t) => t.date.startsWith(year))
  const rows = seasonStats(filtered)
  const played = filtered.filter((t) => t.status === 'finished').length

  return (
    <div className="page">
      <div className="row between wrap">
        <h1>Classifica</h1>
        <select value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="tutti">Sempre</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      {error && <p className="error">Errore: {error}</p>}
      {loading && <p className="muted">Caricamento…</p>}
      {!loading && rows.length === 0 && <p className="muted">La classifica appare dopo il primo torneo concluso.</p>}
      {rows.length > 0 && (
        <>
          <p className="muted small">
            {played} tornei conclusi. Punti: (iscritti − posizione + 1), +5 se a premio.
          </p>
          <div className="table-wrap">
            <table className="stats">
              <thead>
                <tr>
                  <th>#</th><th>Giocatore</th><th>Punti</th><th>Tornei</th><th>Vittorie</th>
                  <th>A premio</th><th>Miglior</th><th>Vinto</th><th>Speso</th><th>Saldo</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.playerId}>
                    <td>{i + 1}</td>
                    <td><b>{r.name}</b></td>
                    <td>{r.points}</td>
                    <td>{r.played}</td>
                    <td>{r.wins}</td>
                    <td>{r.itm}</td>
                    <td>{r.bestPosition ? `${r.bestPosition}°` : '—'}</td>
                    <td>€ {r.won}</td>
                    <td>€ {r.spent}</td>
                    <td className={r.net > 0 ? 'pos' : r.net < 0 ? 'neg' : ''}>{money(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
