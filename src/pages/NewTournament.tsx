import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ConfigForm } from '../components/ConfigForm'
import { StructureSection } from '../components/StructureSection'
import type { Level } from '../types'
import { newId, useSettings, useTournaments } from '../hooks'
import { newTournament } from '../lib/settings'
import { store } from '../store'
import type { Tournament } from '../types'

export function NewTournament() {
  const settings = useSettings()
  const tournaments = useTournaments()
  if (settings.loading || tournaments.loading) return <div className="page muted">Caricamento…</div>
  // Parte dalla configurazione generale
  return <NewTournamentForm initial={newTournament(newId(), settings.data, tournaments.data)} base={settings.data.levels} />
}

function NewTournamentForm({ initial, base }: { initial: Tournament; base: Level[] }) {
  const nav = useNavigate()
  const [t, setT] = useState<Tournament>(initial)
  const [saving, setSaving] = useState(false)

  const set = (patch: Partial<Tournament>) => setT({ ...t, ...patch })

  const create = async () => {
    setSaving(true)
    try {
      await store.saveTournament({ ...t, updatedAt: Date.now() })
      nav(`/t/${t.id}`)
    } catch (e) {
      alert(`Salvataggio non riuscito: ${(e as Error).message}`)
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <h1>Nuovo torneo</h1>
      <p className="muted small">
        Valori presi dalla <Link to="/configurazione">configurazione generale</Link>: qui puoi cambiarli solo per questo torneo.
      </p>
      <section className="form grid3">
        <label>Nome<input value={t.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>Data<input type="date" value={t.date} onChange={(e) => set({ date: e.target.value })} /></label>
        <label>Giornata n°
          <input inputMode="numeric" value={t.round} onChange={(e) => set({ round: Math.max(1, Number(e.target.value) || 1) })} />
        </label>
      </section>
      <section className="form">
        <label>Stagione<input value={t.season} onChange={(e) => set({ season: e.target.value })} /></label>
      </section>

      <ConfigForm value={t} onChange={set} withLevels={false} />

      <h2>Struttura dei blind</h2>
      <StructureSection levels={t.levels} base={base} onChange={(levels) => set({ levels })} />

      <p className="muted">I premi vengono ripartiti in automatico in base agli iscritti; puoi cambiarli durante il torneo.</p>
      <div className="row savebar">
        <button className="primary big" disabled={saving || !t.name.trim()} onClick={create}>Crea torneo</button>
      </div>
    </div>
  )
}
