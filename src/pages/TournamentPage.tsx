import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ClockView } from '../components/ClockView'
import { LevelsEditor } from '../components/LevelsEditor'
import { newId, useNow, usePlayers, useTournament } from '../hooks'
import { addTime, goToLevel, pauseClock, snapshot, startClock } from '../lib/clock'
import {
  activeEntries, defaultPayouts, payoutAmounts, payoutPercents, prizePool, spentBy, standings,
} from '../lib/tournament'
import { balanceTables, drawSeats, moveLabel, tablesOf } from '../lib/tables'
import { store } from '../store'
import type { Entry, Tournament } from '../types'

type Tab = 'timer' | 'giocatori' | 'premi' | 'struttura'

export function TournamentPage() {
  const { id = '' } = useParams()
  const { tournament: t, loading, error, update } = useTournament(id)
  const [tab, setTab] = useState<Tab>('timer')
  const now = useNow(1000)

  if (loading && !t) return <div className="page muted">Caricamento…</div>
  if (!t) return <div className="page"><p className="error">{error ?? 'Torneo non trovato.'}</p><Link to="/">← Tornei</Link></div>

  const run = (fn: (t: Tournament) => Tournament) =>
    update(fn).catch((e: Error) => alert(`Salvataggio non riuscito: ${e.message}`))

  return (
    <div className="page">
      <div className="row between wrap">
        <h1>{t.name}</h1>
        <Link className="button" to={`/t/${t.id}/schermo`}>📺 Schermo intero</Link>
      </div>
      {error && <p className="error">Problema di connessione: {error}</p>}
      <div className="tabs">
        {(['timer', 'giocatori', 'premi', 'struttura'] as Tab[]).map((x) => (
          <button key={x} className={tab === x ? 'active' : ''} onClick={() => setTab(x)}>
            {x[0].toUpperCase() + x.slice(1)}
          </button>
        ))}
      </div>
      {tab === 'timer' && <TimerTab t={t} run={run} now={now} />}
      {tab === 'giocatori' && <PlayersTab t={t} run={run} />}
      {tab === 'premi' && <PrizesTab t={t} run={run} />}
      {tab === 'struttura' && (
        <LevelsEditor
          levels={t.levels}
          currentIndex={snapshot(t.levels, t.clock, now).levelIndex}
          onChange={(levels) => run((x) => ({ ...x, levels }))}
        />
      )}
    </div>
  )
}

type Run = (fn: (t: Tournament) => Tournament) => Promise<void>

function TimerTab({ t, run, now: renderNow }: { t: Tournament; run: Run; now: number }) {
  const nav = useNavigate()
  const finished = t.status === 'finished'
  const curIndex = snapshot(t.levels, t.clock, renderNow).levelIndex

  const toggle = () =>
    run((x) => {
      const now = Date.now()
      return x.clock.running
        ? { ...x, clock: pauseClock(x.levels, x.clock, now) }
        : { ...x, status: 'running', clock: startClock(x.clock, now) }
    })
  const level = (delta: number) =>
    run((x) => ({ ...x, clock: goToLevel(x.levels, x.clock, snapshot(x.levels, x.clock, Date.now()).levelIndex + delta, Date.now()) }))
  const time = (ms: number) => run((x) => ({ ...x, clock: addTime(x.levels, x.clock, ms, Date.now()) }))

  const remove = async () => {
    if (!confirm(`Eliminare definitivamente "${t.name}"?`)) return
    await store.deleteTournament(t.id)
    nav('/')
  }

  return (
    <>
      <ClockView t={t} sound />
      {!finished && (
        <div className="controls">
          <button onClick={() => level(-1)} disabled={curIndex === 0}>⏮ Livello</button>
          <button onClick={() => time(-60_000)}>−1 min</button>
          <button className="primary big" onClick={toggle}>
            {t.clock.running ? '⏸ Pausa' : t.status === 'setup' ? '▶ Inizia torneo' : '▶ Riprendi'}
          </button>
          <button onClick={() => time(60_000)}>+1 min</button>
          <button onClick={() => level(1)} disabled={curIndex >= t.levels.length - 1}>Livello ⏭</button>
        </div>
      )}
      <p className="muted small">
        Il suono di fine livello si attiva dopo il primo tocco sullo schermo. Su altri dispositivi apri
        “Schermo intero” per vedere solo il timer.
      </p>
      <div className="row"><button className="danger" onClick={remove}>Elimina torneo</button></div>
    </>
  )
}

function PlayersTab({ t, run }: { t: Tournament; run: Run }) {
  const { data: players } = usePlayers()
  const [name, setName] = useState('')
  const finished = t.status === 'finished'
  const active = activeEntries(t)
  const rows = standings(t)
  const inTournament = new Set(t.entries.map((e) => e.playerId))
  const suggestions = players.filter((p) => !inTournament.has(p.id))
  const tables = tablesOf(t)
  const hasSeats = active.some((e) => e.table != null)
  const moves = t.moves ?? []

  /** Modifica un giocatore e poi ribilancia i tavoli (se i posti sono già stati sorteggiati). */
  const patch = (playerId: string, fn: (e: Entry) => Entry) =>
    run((x) => balanceTables({ ...x, entries: x.entries.map((e) => (e.playerId === playerId ? fn(e) : e)) }))

  const register = async (raw: string) => {
    const n = raw.trim()
    if (!n) return
    let p = players.find((x) => x.name.toLowerCase() === n.toLowerCase())
    if (p && inTournament.has(p.id)) return alert(`${p.name} è già iscritto.`)
    if (!p) {
      p = { id: newId(), name: n }
      await store.savePlayer(p)
    }
    const player = p
    await run((x) =>
      balanceTables({ ...x, entries: [...x.entries, { playerId: player.id, name: player.name, rebuys: 0, addons: 0 }] }),
    )
    setName('')
  }

  const eliminate = (e: Entry) => {
    if (!confirm(`Eliminare ${e.name}?`)) return
    // Il posto resta memorizzato: se l'eliminazione viene annullata, il giocatore torna dov'era (se libero)
    void patch(e.playerId, (x) => ({ ...x, eliminatedAt: Date.now() }))
  }

  const draw = () => {
    if (hasSeats && !confirm('Rifare il sorteggio di tutti i posti?')) return
    void run((x) => drawSeats(x))
  }

  const finish = () => {
    const winner = active[0]?.name
    if (!confirm(`Concludere il torneo${winner ? ` con la vittoria di ${winner}` : ''}?`)) return
    void run((x) => ({ ...x, status: 'finished', finishedAt: Date.now(), clock: pauseClock(x.levels, x.clock, Date.now()) }))
  }

  const playerRow = (e: Entry) => (
    <li key={e.playerId}>
      <div>
        <b>{e.seat != null && <span className="seat">{e.seat}</span>}{e.name}</b>
        <div className="muted small">
          {e.rebuys > 0 && `rebuy ×${e.rebuys} `}{e.addons > 0 && `add-on ×${e.addons} `}€ {spentBy(t, e)}
        </div>
      </div>
      {!finished && (
        <div className="actions">
          <button onClick={() => void patch(e.playerId, (x) => ({ ...x, rebuys: x.rebuys + 1 }))}>Rebuy</button>
          <button onClick={() => void patch(e.playerId, (x) => ({ ...x, addons: x.addons + 1 }))}>Add-on</button>
          <button className="danger" onClick={() => eliminate(e)}>Fuori</button>
        </div>
      )}
    </li>
  )

  return (
    <>
      {!finished && (
        <form className="row" onSubmit={(ev) => { ev.preventDefault(); void register(name) }}>
          <input list="players" placeholder="Nome giocatore" value={name} onChange={(e) => setName(e.target.value)} />
          <datalist id="players">{suggestions.map((p) => <option key={p.id} value={p.name} />)}</datalist>
          <button className="primary" type="submit">Iscrivi</button>
        </form>
      )}
      {!finished && suggestions.length > 0 && (
        <div className="chips">
          {suggestions.slice(0, 20).map((p) => (
            <button key={p.id} className="chip" onClick={() => void register(p.name)}>+ {p.name}</button>
          ))}
        </div>
      )}

      {!finished && active.length > 1 && (
        <div className="row wrap">
          <button onClick={draw}>🎲 {hasSeats ? 'Rifai sorteggio posti' : 'Sorteggia posti'}</button>
          <span className="muted small">Tavoli da max 8, tavolo finale da 9. Dopo il sorteggio i tavoli si bilanciano da soli.</span>
        </div>
      )}

      <h2>In gioco ({active.length})</h2>
      {hasSeats ? (
        tables.map(({ table, players: ps }) => (
          <section key={table ?? 'none'} className="table-group">
            <h3>
              {table == null ? 'Senza posto' : active.length <= 9 && tables.length === 1 ? `Tavolo finale (${table})` : `Tavolo ${table}`}
              <span className="muted"> · {ps.length} giocatori</span>
            </h3>
            <ul className="list">{ps.map(playerRow)}</ul>
          </section>
        ))
      ) : (
        <ul className="list">{active.map(playerRow)}</ul>
      )}

      {!finished && active.length === 1 && t.entries.length > 1 && (
        <button className="primary big" onClick={finish}>🏆 Concludi torneo</button>
      )}

      {rows.some((r) => r.position != null) && (
        <>
          <h2>{finished ? 'Classifica finale' : 'Eliminati'}</h2>
          <ul className="list">
            {rows.filter((r) => r.position != null).map((r) => (
              <li key={r.entry.playerId}>
                <div>
                  <b>{r.position}° {r.entry.name}</b>
                  {r.payout > 0 && <span className="prize"> € {r.payout}</span>}
                </div>
                {!finished && (
                  <div className="actions">
                    <button title="Annulla l'eliminazione (errore)" onClick={() => void patch(r.entry.playerId, (x) => ({ ...x, eliminatedAt: undefined }))}>Annulla</button>
                    <button title="Rientra pagando un rebuy" onClick={() => void patch(r.entry.playerId, (x) => ({ ...x, eliminatedAt: undefined, rebuys: x.rebuys + 1, table: undefined, seat: undefined }))}>Rientra</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {finished && (
        <button onClick={() => void run((x) => ({ ...x, status: 'running', finishedAt: undefined }))}>Riapri torneo</button>
      )}

      {moves.length > 0 && (
        <section className="moves">
          <div className="row between">
            <h2>⚠️ Spostamenti</h2>
            <button onClick={() => void run((x) => ({ ...x, moves: [] }))}>✓ Fatto</button>
          </div>
          <ul>
            {moves.map((m, i) => <li key={`${m.playerId}-${m.at}-${i}`}>{moveLabel(m)}</li>)}
          </ul>
        </section>
      )}
    </>
  )
}

function PrizesTab({ t, run }: { t: Tournament; run: Run }) {
  const pcts = payoutPercents(t)
  const amounts = payoutAmounts(t)
  const sum = pcts.reduce((a, b) => a + b, 0)
  const setPcts = (p: number[] | null) => run((x) => ({ ...x, payoutPercents: p }))
  const rebuys = t.entries.reduce((a, e) => a + e.rebuys, 0)
  const addons = t.entries.reduce((a, e) => a + e.addons, 0)

  return (
    <>
      <div className="pool">
        <div className="muted">Montepremi</div>
        <div className="pool-amount">€ {prizePool(t)}</div>
        <div className="muted small">
          {t.entries.length} buy-in × €{t.buyIn} · {rebuys} rebuy × €{t.rebuyCost} · {addons} add-on × €{t.addonCost}
        </div>
      </div>
      <table className="prizes">
        <thead><tr><th>Posizione</th><th>%</th><th>Premio</th><th></th></tr></thead>
        <tbody>
          {pcts.map((p, i) => (
            <tr key={i}>
              <td>{i + 1}°</td>
              <td>
                <input inputMode="numeric" className="tiny" value={p}
                  onChange={(e) => setPcts(pcts.map((v, j) => (j === i ? Math.max(0, Number(e.target.value) || 0) : v)))} />
              </td>
              <td>€ {amounts[i] ?? 0}</td>
              <td><button className="icon" onClick={() => setPcts(pcts.filter((_, j) => j !== i))} disabled={pcts.length <= 1}>✕</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {sum !== 100 && <p className="error">Le percentuali sommano a {sum}%: i premi vengono riproporzionati.</p>}
      <div className="row wrap">
        <button onClick={() => setPcts([...pcts, 0])}>+ Posizione pagata</button>
        <button onClick={() => setPcts(null)} disabled={t.payoutPercents == null}>
          Automatico ({defaultPayouts(t.entries.length).join('/')})
        </button>
      </div>
    </>
  )
}
