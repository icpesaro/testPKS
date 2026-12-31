import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks'
import { store } from '../store'

export function Login() {
  const nav = useNavigate()
  const { user } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await store.auth.signIn(email.trim(), password)
      if (window.history.length > 1) nav(-1)
      else nav('/')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (user) {
    return (
      <div className="page narrow">
        <h1>Organizzatore</h1>
        <p>Sei collegato come <b>{user.email}</b>: puoi modificare tornei, giocatori e configurazione.</p>
        <button onClick={() => void store.auth.signOut()}>Esci</button>
      </div>
    )
  }

  return (
    <div className="page narrow">
      <h1>Accesso organizzatori</h1>
      <p className="muted">Tutti possono vedere timer, tavoli e classifiche. Per modificare serve l'accesso da organizzatore.</p>
      <form className="form single" onSubmit={submit}>
        <label>Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="error">{error}</p>}
        <button className="primary big" type="submit" disabled={busy}>{busy ? 'Accesso…' : 'Accedi'}</button>
      </form>
    </div>
  )
}

/** Messaggio al posto di una pagina riservata agli organizzatori. */
export function NeedLogin() {
  const nav = useNavigate()
  return (
    <div className="page narrow">
      <h1>Riservato agli organizzatori</h1>
      <p className="muted">Questa pagina serve a modificare i dati: accedi come organizzatore.</p>
      <button className="primary" onClick={() => nav('/login')}>Accedi</button>
    </div>
  )
}
