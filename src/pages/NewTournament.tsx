import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LevelsEditor } from '../components/LevelsEditor'
import { newId } from '../hooks'
import { initialClock } from '../lib/clock'
import { buildLevels, PRESETS } from '../lib/presets'
import { store } from '../store'
import type { Tournament } from '../types'

const today = () => new Date().toISOString().slice(0, 10)

export function NewTournament() {
  const nav = useNavigate()
  const [preset, setPreset] = useState(PRESETS[1].id)
  const [t, setT] = useState<Tournament>(() => ({
    id: newId(),
    name: `Torneo del ${new Date().toLocaleDateString('it-IT')}`,
    date: today(),
    status: 'setup',
    buyIn: 20,
    rebuyCost: 20,
    addonCost: 10,
    startingStack: PRESETS[1].stack,
    rebuyStack: PRESETS[1].stack,
    addonStack: PRESETS[1].stack / 2,
    levels: buildLevels(PRESETS[1]),
    payoutPercents: null,
    entries: [],
    clock: initialClock,
    updatedAt: Date.now(),
  }))
  const [saving, setSaving] = useState(false)

  const set = (patch: Partial<Tournament>) => setT((x) => ({ ...x, ...patch }))
  const num = (k: keyof Tournament) => ({
    inputMode: 'numeric' as const,
    value: t[k] as number,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ [k]: Math.max(0, Number(e.target.value) || 0) }),
  })

  const applyPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)!
    setPreset(id)
    set({ levels: buildLevels(p), startingStack: p.stack, rebuyStack: p.stack, addonStack: p.stack / 2 })
  }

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
      <section className="form">
        <label>Nome<input value={t.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>Data<input type="date" value={t.date} onChange={(e) => set({ date: e.target.value })} /></label>
      </section>

      <h2>Quote (€)</h2>
      <section className="form grid3">
        <label>Buy-in<input {...num('buyIn')} /></label>
        <label>Rebuy<input {...num('rebuyCost')} /></label>
        <label>Add-on<input {...num('addonCost')} /></label>
      </section>

      <h2>Fiches</h2>
      <section className="form grid3">
        <label>Stack iniziale<input {...num('startingStack')} /></label>
        <label>Fiches rebuy<input {...num('rebuyStack')} /></label>
        <label>Fiches add-on<input {...num('addonStack')} /></label>
      </section>

      <h2>Struttura dei blind</h2>
      <div className="row wrap">
        {PRESETS.map((p) => (
          <button key={p.id} className={preset === p.id ? 'primary' : ''} onClick={() => applyPreset(p.id)}>{p.label}</button>
        ))}
      </div>
      <LevelsEditor levels={t.levels} onChange={(levels) => set({ levels })} />

      <p className="muted">I premi vengono ripartiti in automatico in base agli iscritti; puoi cambiarli durante il torneo.</p>
      <div className="row">
        <button className="primary big" disabled={saving || !t.name.trim()} onClick={create}>Crea torneo</button>
      </div>
    </div>
  )
}
