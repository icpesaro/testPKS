import { useRef, useState } from 'react'
import { playSound, stopSound } from '../lib/sound'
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
      <SoundSection draft={draft} change={change} />
      <ConfigForm value={draft} onChange={change} />
      <div className="row savebar">
        <button className="primary big" onClick={save}>Salva configurazione</button>
        <button onClick={() => change({ ...DEFAULT_SETTINGS, season: draft.season })}>Valori di fabbrica</button>
        {saved && <span className="pos">✓ Salvata</span>}
      </div>
    </div>
  )
}

function SoundSection({ draft, change }: { draft: SettingsT; change: (p: Partial<SettingsT>) => void }) {
  const file = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const upload = async (f: File | undefined) => {
    if (!f) return
    if (f.size > 20_000_000) return alert('Il file è troppo grande (massimo 20 MB).')
    setBusy(true)
    try {
      const url = await store.uploadSound(f)
      change({ levelSound: { url, name: f.name } })
    } catch (e) {
      alert(`Canzone non caricata: ${(e as Error).message}`)
    } finally {
      setBusy(false)
      if (file.current) file.current.value = ''
    }
  }
  return (
    <>
      <h2>Suono di fine livello</h2>
      <div className="sound-box">
        <div>
          <b>{draft.levelSound ? `🎵 ${draft.levelSound.name}` : '🔔 Bip (nessuna canzone)'}</b>
          <div className="muted small">
            Suona a volume massimo quando un livello finisce da solo, sugli schermi con il suono attivo.
            Alza anche il volume del dispositivo o delle casse.
          </div>
        </div>
        <div className="row wrap">
          <button type="button" disabled={busy} onClick={() => file.current?.click()}>
            {busy ? 'Caricamento…' : draft.levelSound ? 'Cambia MP3' : '🎵 Carica MP3'}
          </button>
          {draft.levelSound && (
            <>
              <button type="button" onClick={() => void playSound(draft.levelSound!.url, draft.levelSoundSeconds).catch((e: Error) => alert(e.message))}>▶ Prova</button>
              <button type="button" onClick={() => stopSound()}>⏹ Stop</button>
              <button type="button" className="danger" onClick={() => change({ levelSound: null })}>Togli</button>
            </>
          )}
        </div>
        <label className="inline">Durata (secondi)
          <input inputMode="numeric" className="tiny" value={draft.levelSoundSeconds}
            onChange={(e) => change({ levelSoundSeconds: Math.max(1, Number(e.target.value) || 1) })} />
        </label>
        <input ref={file} type="file" accept="audio/*,.mp3" hidden onChange={(e) => void upload(e.target.files?.[0])} />
      </div>
      <p className="muted small">Dopo aver caricato la canzone ricordati di premere “Salva configurazione”.</p>
    </>
  )
}
