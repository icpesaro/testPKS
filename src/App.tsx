import { HashRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { store } from './store'
import { Home } from './pages/Home'
import { NewTournament } from './pages/NewTournament'
import { TournamentPage } from './pages/TournamentPage'
import { ClockScreen } from './pages/ClockScreen'
import { Stats } from './pages/Stats'
import { Settings } from './pages/Settings'

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">♠ Torneo Poker</Link>
        <nav>
          <NavLink to="/" end>Tornei</NavLink>
          <NavLink to="/classifica">Classifica</NavLink>
          <NavLink to="/configurazione" title="Configurazione generale">⚙️</NavLink>
        </nav>
        <span className={`mode mode-${store.mode}`} title={store.mode === 'cloud' ? 'Dati condivisi tra tutti i dispositivi' : 'Dati salvati solo su questo dispositivo'}>
          {store.mode === 'cloud' ? '● online' : '● locale'}
        </span>
      </header>
      <main>{children}</main>
    </>
  )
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
              <Route path="/nuovo" element={<NewTournament />} />
              <Route path="/t/:id" element={<TournamentPage />} />
              <Route path="/classifica" element={<Stats />} />
              <Route path="/configurazione" element={<Settings />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </HashRouter>
  )
}
