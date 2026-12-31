import { useRef, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { newId, useAuth, usePlayers, useTournaments } from '../hooks'
import { resizePhoto } from '../lib/photos'
import { store } from '../store'
import type { Player } from '../types'

/** Anagrafica generale: tutti i giocatori del gruppo, anche se non giocano ogni giornata. */
export function Players() {
  const { data: players, loading, error } = usePlayers()
  const { data: tournaments } = useTournaments()
  const { canEdit } = useAuth()
  const [showInactive, setShowInactive] = useState(false)
  const [name, setName] = useState('')

  // Giornate giocate da ciascuno (tornei conclusi)
  const played = new Map<string, number>()
  for (const t of tournaments) {
    if (t.status !== 'finished') continue
    for (const e of t.entries) played.set(e.playerId, (played.get(e.playerId) ?? 0) + 1)
  }

  const active = players.filter((p) => p.active !== false)
  const inactive = players.filter((p) => p.active === false)
  const shown = showInactive ? players : active

  const save = (p: Player) => store.savePlayer(p).catch((e: Error) => alert(`Salvataggio non riuscito: ${e.message}`))

  const add = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const n = name.trim()
    if (!n) return
    if (players.some((p) => p.name.toLowerCase() === n.toLowerCase())) return alert(`${n} è già in elenco.`)
    await save({ id: newId(), name: n, photo: null, active: true })
    setName('')
  }

  return (
    <div className="page">
      <div className="row between wrap">
        <h1>Giocatori</h1>
        <span className="muted">{active.length} partecipanti{inactive.length ? ` · ${inactive.length} non attivi` : ''}</span>
      </div>
      <p className="muted small">
        L'elenco generale del gruppo. A ogni giornata si iscrive solo chi è presente, scegliendo da qui.
      </p>
      {error && <p className="error">Errore: {error}</p>}
      {loading && <p className="muted">Caricamento…</p>}

      {canEdit && (
        <form className="row" onSubmit={add}>
          <input placeholder="Nome del nuovo giocatore" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="primary" type="submit">Aggiungi</button>
        </form>
      )}
      {inactive.length > 0 && (
        <label className="inline check small">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Mostra anche i non attivi
        </label>
      )}

      <div className="player-grid">
        {shown.map((p) => (
          <PlayerCard key={p.id} p={p} played={played.get(p.id) ?? 0} canEdit={canEdit} onSave={save} />
        ))}
      </div>
    </div>
  )
}

function PlayerCard({ p, played, canEdit, onSave }: {
  p: Player
  played: number
  canEdit: boolean
  onSave: (p: Player) => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(p.name)
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  const changePhoto = async (f: File | undefined) => {
    if (!f) return
    setBusy(true)
    try {
      const blob = await resizePhoto(f)
      const photo = await store.uploadPhoto(p.id, blob)
      await onSave({ ...p, photo })
    } catch (e) {
      alert(`Foto non caricata: ${(e as Error).message}`)
    } finally {
      setBusy(false)
      if (file.current) file.current.value = ''
    }
  }

  const rename = async () => {
    const n = name.trim()
    if (n && n !== p.name) await onSave({ ...p, name: n })
    setEditing(false)
  }

  return (
    <article className={`player-card ${p.active === false ? 'inactive' : ''}`}>
      <button
        type="button"
        className="photo-btn"
        disabled={!canEdit || busy}
        title={canEdit ? 'Cambia foto' : p.name}
        onClick={() => file.current?.click()}
      >
        <Avatar player={p} name={p.name} size={72} />
        {canEdit && <span className="photo-edit">{busy ? '…' : '📷'}</span>}
      </button>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void changePhoto(e.target.files?.[0])} />
      {editing ? (
        <form className="rename" onSubmit={(e) => { e.preventDefault(); void rename() }}>
          <input value={name} autoFocus onChange={(e) => setName(e.target.value)} onBlur={() => void rename()} />
        </form>
      ) : (
        <b>{p.name}</b>
      )}
      <span className="muted small">{played ? `${played} giornate` : 'nessuna giornata'}{p.active === false ? ' · non attivo' : ''}</span>
      {canEdit && !editing && (
        <div className="card-actions">
          <button type="button" className="icon" title="Rinomina" onClick={() => setEditing(true)}>✏️</button>
          <button type="button" className="icon" title={p.active === false ? 'Riattiva' : 'Non partecipa più'}
            onClick={() => void onSave({ ...p, active: p.active === false })}>
            {p.active === false ? '↩️' : '🚫'}
          </button>
        </div>
      )}
    </article>
  )
}
