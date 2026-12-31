import { HashRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { store } from './store'
import { Home } from './pages/Home'
import { NewTournament } from './pages/NewTournament'
import { TournamentPage } from './pages/TournamentPage'
import { ClockScreen } from './pages/ClockScreen'
import { Stats } from './pages/Stats'
import { Settings } from './pages/Settings'
import { Players } from './pages/Players'
import { Login, NeedLogin } from './pages/Login'
import { useAuth } from './hooks'

function Layout({ children }: { children: React.ReactNode }) {
  const { user, required } = useAuth()
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">♠ Torneo Poker</Link>
        <nav>
          <NavLink to="/" end>Tornei</NavLink>
          <NavLink to="/giocatori">Giocatori</NavLink>
          <NavLink to="/classifica">Classifica</NavLink>
          <NavLink to="/configurazione" title="Configurazione generale">⚙️</NavLink>
        </nav>
        <span className={`mode mode-${store.mode}`} title={store.mode === 'cloud' ? 'Dati condivisi tra tutti i dispositivi' : 'Dati salvati solo su questo dispositivo'}>
          {store.mode === 'cloud' ? '● online' : '● locale'}
        </span>
        {required && (
          <NavLink to="/login" className="login-link" title={user ? `Organizzatore: ${user.email}` : 'Accesso organizzatori'}>
            {user ? '🔓' : '🔒 Accedi'}
          </NavLink>
        )}
      </header>
      <main>{children}</main>
    </>
  )
}

function OnlyEditors({ children }: { children: React.ReactNode }) {
  const { canEdit, loading } = useAuth()
  if (loading) return <div className="page muted">Caricamento…</div>
  return canEdit ? <>{children}</> : <NeedLogin />
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/t/:id/schermo" element={<ClockScreen />} />
        <Route path="*" element={
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/nuovo" element={<OnlyEditors><NewTournament /></OnlyEditors>} />
              <Route path="/t/:id" element={<TournamentPage />} />
              <Route path="/classifica" element={<Stats />} />
              <Route path="/configurazione" element={<OnlyEditors><Settings /></OnlyEditors>} />
              <Route path="/login" element={<Login />} />
              <Route path="/giocatori" element={<Players />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </HashRouter>
  )
}
