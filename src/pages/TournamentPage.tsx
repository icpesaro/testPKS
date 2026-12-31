import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ClockView } from '../components/ClockView'
import { StructureSection } from '../components/StructureSection'
import { newId, useAuth, useNow, usePlayers, useSettings, useTournament } from '../hooks'
import { addTime, goToLevel, pauseClock, snapshot, startClock } from '../lib/clock'
import {
  activeEntries, civettaFeeFor, civettaPot, defaultPayouts, grossPool, gufoFeeFor, gufoPot, payoutAmounts,
  payoutPercents, prizePool, spentBy, standings, totalCollected,
} from '../lib/tournament'
import {
  balanceTables, drawSeats, freeSeats, movePlayer, moveLabel, seatPlayer, tableNumbers, tablesNeeded, tablesOf,
} from '../lib/tables'
import { ConfigForm } from '../components/ConfigForm'
import { Avatar } from '../components/Avatar'
import type { Player } from '../types'
import { store } from '../store'
import type { Entry, Tournament } from '../types'

type Tab = 'timer' | 'giocatori' | 'premi' | 'struttura' | 'configurazione'

export function TournamentPage() {
  const { id = '' } = useParams()
  const { tournament: t, loading, error, update } = useTournament(id)
  const [tab, setTab] = useState<Tab>('timer')
  const now = useNow(1000)
  const settings = useSettings()
  const { canEdit } = useAuth()

  if (loading && !t) return <div className="page muted">Caricamento…</div>
  if (!t) return <div className="page"><p className="error">{error ?? 'Torneo non trovato.'}</p><Link to="/">← Tornei</Link></div>

  const run = (fn: (t: Tournament) => Tournament) =>
    update(fn).catch((e: Error) => alert(`Salvataggio non riuscito: ${e.message}`))
  // Il valore va letto subito dall'evento: il salvataggio è asincrono
  const edit = (patch: Partial<Tournament>) => run((x) => ({ ...x, ...patch }))

  return (
    <div className="page">
      <div className="row between wrap">
        <h1>{t.name}</h1>
        <Link className="button" to={`/t/${t.id}/schermo`}>📺 Schermo intero</Link>
      </div>
      {error && <p className="error">Problema di connessione: {error}</p>}
      <div className="tabs">
        {(['timer', 'giocatori', 'premi', 'struttura', ...(canEdit ? ['configurazione'] : [])] as Tab[]).map((x) => (
          <button key={x} className={tab === x ? 'active' : ''} onClick={() => setTab(x)}>
            {x === 'configurazione' ? '⚙️' : x[0].toUpperCase() + x.slice(1)}
          </button>
        ))}
      </div>
      {!canEdit && <p className="notice small">Sola lettura. Per modificare <Link to="/login">accedi come organizzatore</Link>.</p>}
      {tab === 'timer' && <TimerTab t={t} run={run} now={now} canEdit={canEdit} />}
      {tab === 'giocatori' && <PlayersTab t={t} run={run} canEdit={canEdit} />}
      {tab === 'premi' && <fieldset className="plain" disabled={!canEdit}><PrizesTab t={t} run={run} /></fieldset>}
      {tab === 'struttura' && (
        <StructureSection
          readOnly={!canEdit}
          levels={t.levels}
          base={settings.data.levels}
          currentIndex={snapshot(t.levels, t.clock, now).levelIndex}
          onChange={(levels) => edit({ levels })}
        />
      )}
      {tab === 'configurazione' && canEdit && (
        <>
          <h2>Torneo</h2>
          <section className="form grid3">
            <label>Nome<input value={t.name} onChange={(e) => edit({ name: e.target.value })} /></label>
            <label>Data<input type="date" value={t.date} onChange={(e) => edit({ date: e.target.value })} /></label>
            <label>Giornata n°
              <input inputMode="numeric" value={t.round} onChange={(e) => edit({ round: Math.max(1, Number(e.target.value) || 1) })} />
            </label>
            <label>Stagione<input value={t.season} onChange={(e) => edit({ season: e.target.value })} /></label>
          </section>
          <p className="muted small">Le modifiche valgono solo per questo torneo e si salvano subito.</p>
          <ConfigForm value={t} withLevels={false} onChange={edit} />
        </>
      )}
    </div>
  )
}

type Run = (fn: (t: Tournament) => Tournament) => Promise<void>

function TimerTab({ t, run, now: renderNow, canEdit }: { t: Tournament; run: Run; now: number; canEdit: boolean }) {
  const nav = useNavigate()
  const finished = t.status === 'finished' || !canEdit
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
      {canEdit && <div className="row"><button className="danger" onClick={remove}>Elimina torneo</button></div>}
    </>
  )
}

function PlayersTab({ t, run, canEdit }: { t: Tournament; run: Run; canEdit: boolean }) {
  const { data: players } = usePlayers()
  const [name, setName] = useState('')
  const [late, setLate] = useState<boolean | null>(null)
  const [newTable, setNewTable] = useState<string>('auto')
  const done = t.status === 'finished'
  /** Niente modifiche a torneo concluso o senza login. */
  const finished = done || !canEdit
  const active = activeEntries(t)
  const rows = standings(t)
  const inTournament = new Set(t.entries.map((e) => e.playerId))
  // Proposti all'iscrizione: i giocatori attivi dell'anagrafica non ancora iscritti
  const suggestions = players.filter((p) => !inTournament.has(p.id) && p.active !== false)
  const byId = new Map(players.map((p) => [p.id, p]))
  const tables = tablesOf(t)
  const used = tableNumbers(t)
  const hasSeats = used.length > 0
  const moves = t.moves ?? []
  const isLate = late ?? t.status === 'running' // dopo l'inizio, i nuovi iscritti sono ritardatari
  // Tavoli proposti per l'assegnazione: quelli in uso più quelli che servono per tutti i giocatori
  const tableChoices = [...new Set([...used, ...Array.from({ length: tablesNeeded(active.length, t.tableSize, t.finalTableSize) }, (_, i) => i + 1)])].sort((a, b) => a - b)
  const nextTable = Math.max(0, ...tableChoices) + 1

  const balanced = (x: Tournament) => (x.autoBalance ? balanceTables(x) : x)
  const patch = (playerId: string, fn: (e: Entry) => Entry, rebalance = false) =>
    run((x) => {
      const next = { ...x, entries: x.entries.map((e) => (e.playerId === playerId ? fn(e) : e)) }
      return rebalance ? balanced(next) : next
    })

  const register = async (raw: string) => {
    const n = raw.trim()
    if (!n) return
    let p = players.find((x) => x.name.toLowerCase() === n.toLowerCase())
    if (p && inTournament.has(p.id)) return alert(`${p.name} è già iscritto.`)
    if (!p) {
      p = { id: newId(), name: n, photo: null, active: true }
      await store.savePlayer(p)
    }
    const player = p
    await run((x) => {
      const next = { ...x, entries: [...x.entries, { playerId: player.id, name: player.name, rebuys: 0, addons: 0, late: isLate }] }
      if (newTable === 'none') return next
      if (newTable === 'auto') return seatPlayer(next, player.id)
      return movePlayer(next, player.id, Number(newTable))
    })
    setName('')
  }

  const eliminate = (e: Entry) => {
    if (!confirm(`Eliminare ${e.name}?`)) return
    // Il posto resta memorizzato: se l'eliminazione viene annullata, il giocatore torna dov'era (se libero)
    void patch(e.playerId, (x) => ({ ...x, eliminatedAt: Date.now() }), true)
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

  const rowProps = { t, finished, tableChoices, nextTable, run, patch, eliminate, byId }

  return (
    <>
      {!finished && (
        <form className="register" onSubmit={(ev) => { ev.preventDefault(); void register(name) }}>
          <div className="row">
            <input list="players" placeholder="Nome giocatore" value={name} onChange={(e) => setName(e.target.value)} />
            <datalist id="players">{suggestions.map((p) => <option key={p.id} value={p.name} />)}</datalist>
            <button className="primary" type="submit">Iscrivi</button>
          </div>
          <div className="row wrap">
            <label className="inline">Tavolo
              <select value={newTable} onChange={(e) => setNewTable(e.target.value)}>
                <option value="auto">{hasSeats ? 'Automatico (più libero)' : 'Da assegnare'}</option>
                {hasSeats && <option value="none">Da assegnare</option>}
                {tableChoices.map((n) => <option key={n} value={n}>Tavolo {n}</option>)}
                <option value={nextTable}>Nuovo tavolo ({nextTable})</option>
              </select>
            </label>
            <label className="inline check">
              <input type="checkbox" checked={isLate} onChange={(e) => setLate(e.target.checked)} />
              Ritardatario ({t.lateStack.toLocaleString('it-IT')} fiches)
            </label>
          </div>
        </form>
      )}
      {!finished && suggestions.length > 0 && (
        <div className="chips">
          {suggestions.map((p) => (
            <button key={p.id} className="chip chip-player" onClick={() => void register(p.name)}>
              <Avatar player={p} name={p.name} size={26} /> {p.name}
            </button>
          ))}
        </div>
      )}

      {!finished && active.length > 1 && (
        <div className="row wrap">
          <button onClick={draw}>🎲 {hasSeats ? 'Rifai sorteggio' : 'Sorteggio casuale'}</button>
          {hasSeats && <button onClick={() => void run((x) => balanceTables(x))}>⚖️ Bilancia ora</button>}
          <span className="muted small">
            Tavoli da max {t.tableSize}, finale da {t.finalTableSize}.
            {t.autoBalance ? ' Dopo ogni eliminazione si bilanciano da soli.' : ' Bilanciamento automatico spento.'}
          </span>
        </div>
      )}

      <h2>In gioco ({active.length})</h2>
      {tables.map(({ table, players: ps }) => (
        <section key={table ?? 'none'} className="table-group">
          {hasSeats && (
            <h3>
              {table == null ? 'Da assegnare' : used.length === 1 && active.length <= t.finalTableSize ? `Tavolo finale (${table})` : `Tavolo ${table}`}
              <span className="muted"> · {ps.length} giocatori</span>
            </h3>
          )}
          <ul className="list">{ps.map((e) => <PlayerRow key={e.playerId} e={e} {...rowProps} />)}</ul>
        </section>
      ))}

      {!finished && active.length === 1 && t.entries.length > 1 && (
        <button className="primary big" onClick={finish}>🏆 Concludi torneo</button>
      )}

      {rows.some((r) => r.position != null) && (
        <>
          <h2>{done ? 'Classifica finale' : 'Eliminati'}</h2>
          <ul className="list">
            {rows.filter((r) => r.position != null).map((r) => (
              <li key={r.entry.playerId}>
                <div className="with-avatar">
                  <Avatar player={byId.get(r.entry.playerId)} name={r.entry.name} size={32} />
                  <b>{r.position}° {r.entry.name}</b>
                  {r.payout > 0 && <span className="prize"> € {r.payout}</span>}
                </div>
                {!finished && (
                  <div className="actions">
                    <button title="Annulla l'eliminazione (errore)" onClick={() => void patch(r.entry.playerId, (x) => ({ ...x, eliminatedAt: undefined }), true)}>Annulla</button>
                    {t.rebuyCost > 0 && (
                      <button title="Rientra pagando un rebuy" onClick={() => void patch(r.entry.playerId, (x) => ({ ...x, eliminatedAt: undefined, rebuys: x.rebuys + 1, table: undefined, seat: undefined }), true)}>Rientra</button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {done && canEdit && (
        <button onClick={() => void run((x) => ({ ...x, status: 'running', finishedAt: undefined }))}>Riapri torneo</button>
      )}

      {moves.length > 0 && (
        <section className="moves">
          <div className="row between">
            <h2>⚠️ Spostamenti</h2>
            {canEdit && <button onClick={() => void run((x) => ({ ...x, moves: [] }))}>✓ Fatto</button>}
          </div>
          <ul>
            {moves.map((m, i) => <li key={`${m.playerId}-${m.at}-${i}`}>{moveLabel(m)}</li>)}
          </ul>
        </section>
      )}
    </>
  )
}

function PlayerRow({ e, t, finished, tableChoices, nextTable, run, patch, eliminate, byId }: {
  e: Entry
  byId: Map<string, Player>
  t: Tournament
  finished: boolean
  tableChoices: number[]
  nextTable: number
  run: Run
  patch: (playerId: string, fn: (e: Entry) => Entry, rebalance?: boolean) => Promise<void>
  eliminate: (e: Entry) => void
}) {
  const [open, setOpen] = useState(false)
  const [table, setTable] = useState<number>(e.table ?? tableChoices[0] ?? 1)
  const [seat, setSeat] = useState<string>('')
  const seats = freeSeats(t, table, e.playerId)
  const occupied = (n: number) => t.entries.find((x) => x.eliminatedAt == null && x.table === table && x.seat === n && x.playerId !== e.playerId)
  const allSeats = Array.from({ length: Math.max(t.finalTableSize, t.tableSize) }, (_, i) => i + 1)
  const move = (to: number, at?: number) => {
    void run((x) => movePlayer(x, e.playerId, to, at))
    setOpen(false)
  }

  return (
    <li className={open ? 'open' : ''}>
      <div className="with-avatar">
        <Avatar player={byId.get(e.playerId)} name={e.name} size={40} />
        <div>
        <b>{e.seat != null && <span className="seat">{e.seat}</span>}{e.name}</b>
        <div className="muted small">
          {e.late && <span className="tag late">ritardatario</span>}{' '}
          {e.rebuys > 0 && `rebuy ×${e.rebuys} `}{e.addons > 0 && `add-on ×${e.addons} `}€ {spentBy(t, e)}
        </div>
        </div>
      </div>
      {!finished && (
        <div className="actions">
          {e.table == null ? (
            // Assegnazione rapida: un tocco sul numero del tavolo
            <>
              {tableChoices.map((n) => <button key={n} className="tbl" title={`Al tavolo ${n}`} onClick={() => move(n)}>T{n}</button>)}
              <button className="tbl" title="Nuovo tavolo" onClick={() => move(nextTable)}>+</button>
            </>
          ) : (
            <button onClick={() => setOpen(!open)}>{open ? 'Chiudi' : 'Sposta'}</button>
          )}
          {t.rebuyCost > 0 && <button onClick={() => void patch(e.playerId, (x) => ({ ...x, rebuys: x.rebuys + 1 }))}>Rebuy</button>}
          {t.addonCost > 0 && <button onClick={() => void patch(e.playerId, (x) => ({ ...x, addons: x.addons + 1 }))}>Add-on</button>}
          <button className="danger" onClick={() => eliminate(e)}>Fuori</button>
        </div>
      )}
      {open && (
        <div className="mover">
          <label className="inline">Tavolo
            <select value={table} onChange={(ev) => { setTable(Number(ev.target.value)); setSeat('') }}>
              {tableChoices.map((n) => <option key={n} value={n}>Tavolo {n}</option>)}
              <option value={nextTable}>Nuovo tavolo ({nextTable})</option>
            </select>
          </label>
          <label className="inline">Posto
            <select value={seat} onChange={(ev) => setSeat(ev.target.value)}>
              <option value="">Primo libero ({seats[0]})</option>
              {allSeats.map((n) => {
                const o = occupied(n)
                return <option key={n} value={n}>{n}{o ? ` — scambia con ${o.name}` : ''}</option>
              })}
            </select>
          </label>
          <button className="primary" onClick={() => move(table, seat ? Number(seat) : undefined)}>Conferma</button>
          <label className="inline check">
            <input type="checkbox" checked={!!e.late} onChange={(ev) => { const late = ev.target.checked; void patch(e.playerId, (x) => ({ ...x, late })) }} />
            Ritardatario
          </label>
          <button onClick={() => { void run((x) => ({ ...x, entries: x.entries.map((y) => (y.playerId === e.playerId ? { ...y, table: undefined, seat: undefined } : y)) })); setOpen(false) }}>
            Togli dal tavolo
          </button>
        </div>
      )}
    </li>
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
        <div className="muted">Montepremi generale</div>
        <div className="pool-amount">€ {prizePool(t)}</div>
      </div>
      <table className="breakdown">
        <tbody>
          <tr><td>{t.entries.length} quote × € {t.buyIn}</td><td>€ {t.entries.length * t.buyIn}</td></tr>
          {rebuys > 0 && <tr><td>{rebuys} rebuy × € {t.rebuyCost}</td><td>€ {rebuys * t.rebuyCost}</td></tr>}
          {addons > 0 && <tr><td>{addons} add-on × € {t.addonCost}</td><td>€ {addons * t.addonCost}</td></tr>}
          {t.orgCost > 0 && <tr><td>− Costi organizzazione</td><td>− € {t.orgCost}</td></tr>}
          {t.hostCost > 0 && <tr><td>− Costi per chi ospita</td><td>− € {t.hostCost}</td></tr>}
          <tr className="total"><td>Montepremi generale</td><td>€ {prizePool(t)}</td></tr>
          <tr><td>🦉 Gufo ({t.entries.length} × € {gufoFeeFor(t)}){gufoFeeFor(t) === 0 && t.gufoFee > 0 ? ` — non si raccoglie dopo la giornata ${t.gufoMaxRound}` : ''}</td><td>€ {gufoPot(t)}</td></tr>
          <tr><td>🦉 Civetta ({t.entries.length} × € {civettaFeeFor(t)}){civettaFeeFor(t) === 0 && t.civettaFee > 0 ? ` — non si raccoglie dopo la giornata ${t.civettaMaxRound}` : ''}</td><td>€ {civettaPot(t)}</td></tr>
          <tr className="total"><td>Totale da incassare</td><td>€ {totalCollected(t)}</td></tr>
        </tbody>
      </table>
      {grossPool(t) < t.orgCost + t.hostCost && <p className="error">I costi superano l'incasso: il montepremi generale è a zero.</p>}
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
