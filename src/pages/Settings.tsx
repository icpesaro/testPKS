import { useState } from 'react'
import { ConfigForm } from '../components/ConfigForm'
import { useSettings } from '../hooks'
import { DEFAULT_SETTINGS } from '../lib/settings'
import { store } from '../store'
import type { Settings as SettingsT } from '../types'

/** Configurazione generale: i valori predefiniti di ogni nuovo torneo. */
export function Settings() {
  const { data, loading } = useSettings()
  if (loading) return <div className="page muted">Caricamento…</div>
  return <SettingsEditor initial={data} />
}

function SettingsEditor({ initial }: { initial: SettingsT }) {
  const [draft, setDraft] = useState<SettingsT>(initial)
  const [saved, setSaved] = useState(false)

  const change = (patch: Partial<SettingsT>) => {
    setDraft({ ...draft, ...patch })
    setSaved(false)
  }
  const save = async () => {
    try {
      await store.saveSettings(draft)
      setSaved(true)
    } catch (e) {
      alert(`Salvataggio non riuscito: ${(e as Error).message}`)
    }
  }

  return (
    <div className="page">
      <h1>Configurazione generale</h1>
      <p className="muted">
        Questi valori vengono usati per ogni nuovo torneo. Si possono comunque cambiare torneo per torneo,
        senza toccare quelli già giocati.
      </p>
      <section className="form">
        <label>Stagione<input value={draft.season} onChange={(e) => change({ season: e.target.value })} /></label>
      </section>
      <ConfigForm value={draft} onChange={change} />
      <div className="row savebar">
        <button className="primary big" onClick={save}>Salva configurazione</button>
        <button onClick={() => change({ ...DEFAULT_SETTINGS, season: draft.season })}>Valori di fabbrica</button>
        {saved && <span className="pos">✓ Salvata</span>}
      </div>
    </div>
  )
}
