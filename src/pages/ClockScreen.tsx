import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ClockView } from '../components/ClockView'
import { beep, useTournament, useWakeLock } from '../hooks'

/** Schermata a tutto schermo con il solo timer: da proiettare sulla TV o tenere sul telefono. */
export function ClockScreen() {
  const { id = '' } = useParams()
  const { tournament: t, loading, error } = useTournament(id)
  const [sound, setSound] = useState(false)
  useWakeLock(true)

  const enableSound = () => {
    if (!sound) {
      setSound(true)
      beep(1) // sblocca l'audio del browser
    }
  }
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen?.().catch(() => {})
  }

  if (loading && !t) return <div className="screen muted">Caricamento…</div>
  if (!t) return <div className="screen"><p className="error">{error ?? 'Torneo non trovato.'}</p></div>

  return (
    <div className="screen" onClick={enableSound}>
      <div className="screen-bar">
        <Link to={`/t/${t.id}`}>← {t.name}</Link>
        <div className="row">
          <button className={sound ? 'primary' : ''} onClick={(e) => { e.stopPropagation(); setSound(!sound) }}>
            {sound ? '🔔 Suono attivo' : '🔕 Attiva suono'}
          </button>
          <button onClick={fullscreen}>⛶</button>
        </div>
      </div>
      {error && <p className="error">Problema di connessione: {error}</p>}
      <ClockView t={t} big sound={sound} />
    </div>
  )
}
