import { useMemo, useState } from 'react'
import { useTournaments } from '../hooks'
import { seasonStats, seasonTotals } from '../lib/stats'

const money = (n: number) => `${n > 0 ? '+' : ''}€ ${n}`

export function Stats() {
  const { data, loading, error } = useTournaments()
  const seasons = useMemo(() => [...new Set(data.map((t) => t.season))].sort().reverse(), [data])
  const [chosen, setChosen] = useState<string | null>(null)
  const season = chosen ?? seasons[0] ?? 'tutti'
  const filtered = season === 'tutti' ? data : data.filter((t) => t.season === season)
  const rows = seasonStats(filtered)
  const tot = seasonTotals(filtered)
  const played = tot.tournaments

  return (
    <div className="page">
      <div className="row between wrap">
        <h1>Classifica</h1>
        <select value={season} onChange={(e) => setChosen(e.target.value)}>
          {seasons.map((y) => <option key={y} value={y}>Stagione {y}</option>)}
          <option value="tutti">Tutte le stagioni</option>
        </select>
      </div>
      {error && <p className="error">Errore: {error}</p>}
      {loading && <p className="muted">Caricamento…</p>}
      {!loading && rows.length === 0 && <p className="muted">La classifica appare dopo il primo torneo concluso.</p>}
      {played > 0 && (
        <div className="pots">
          <div><span>Tornei conclusi</span><b>{played}</b></div>
          <div><span>🦉 Gufo accumulato</span><b>€ {tot.gufo}</b></div>
          <div><span>🦉 Civetta accumulata</span><b>€ {tot.civetta}</b></div>
          <div><span>Montepremi distribuiti</span><b>€ {tot.general}</b></div>
          <div><span>Costi organizzazione</span><b>€ {tot.orgCost}</b></div>
          <div><span>Costi chi ospita</span><b>€ {tot.hostCost}</b></div>
        </div>
      )}
      {rows.length > 0 && (
        <>
          <p className="muted small">
            Punti: (iscritti − posizione + 1), +5 se a premio. "Speso" comprende le quote di Gufo e Civetta.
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
