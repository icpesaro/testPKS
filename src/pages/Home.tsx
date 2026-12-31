import { Link } from 'react-router-dom'
import { useAuth, useTournaments } from '../hooks'
import { store } from '../store'
import { activeEntries, prizePool, standings } from '../lib/tournament'
import type { Tournament } from '../types'

const STATUS: Record<Tournament['status'], string> = {
  setup: 'Da iniziare',
  running: 'In corso',
  finished: 'Concluso',
}

function Card({ t }: { t: Tournament }) {
  const winner = t.status === 'finished' ? standings(t).find((s) => s.position === 1)?.entry.name : null
  return (
    <Link to={`/t/${t.id}`} className={`card card-${t.status}`}>
      <div className="card-head">
        <b>{t.name}</b>
        <span className="tag">{STATUS[t.status]}</span>
      </div>
      <div className="muted">
        {new Date(t.date).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
        {t.round ? ` · giornata ${t.round}` : ''}
        {' · '}{t.entries.length} iscritti · € {prizePool(t)}
      </div>
      {t.status === 'running' && <div>In gioco: {activeEntries(t).length}</div>}
      {winner && <div>🏆 {winner}</div>}
    </Link>
  )
}

export function Home() {
  const { data, loading, error } = useTournaments()
  const { canEdit } = useAuth()
  const live = data.filter((t) => t.status !== 'finished')
  const past = data.filter((t) => t.status === 'finished')
  return (
    <div className="page">
      <div className="row between">
        <h1>Tornei</h1>
        {canEdit && <Link to="/nuovo" className="button primary">+ Nuovo torneo</Link>}
      </div>
      {store.mode === 'local' && (
        <p className="notice">
          Modalità locale: i dati restano su questo dispositivo. Per condividere storico e timer con
          tutti i telefoni configura il database (vedi README).
        </p>
      )}
      {error && <p className="error">Errore: {error}</p>}
      {loading && <p className="muted">Caricamento…</p>}
      {!loading && data.length === 0 && <p className="muted">Nessun torneo ancora. Creane uno!</p>}
      {live.length > 0 && (
        <section>
          <h2>In corso</h2>
          <div className="cards">{live.map((t) => <Card key={t.id} t={t} />)}</div>
        </section>
      )}
      {past.length > 0 && (
        <section>
          <h2>Storico</h2>
          <div className="cards">{past.map((t) => <Card key={t.id} t={t} />)}</div>
        </section>
      )}
    </div>
  )
}
