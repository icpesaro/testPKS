import type { Player, Settings, Tournament } from '../types'

export interface AuthUser {
  email: string
}

export interface Auth {
  /** false = nessun login richiesto (modalità locale): chiunque può modificare. */
  readonly required: boolean
  getUser(): Promise<AuthUser | null>
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  onChange(cb: (user: AuthUser | null) => void): () => void
}

export interface Store {
  /** 'cloud' = dati condivisi tra dispositivi, 'local' = solo questo dispositivo. */
  readonly mode: 'cloud' | 'local'
  listTournaments(): Promise<Tournament[]>
  getTournament(id: string): Promise<Tournament | null>
  saveTournament(t: Tournament): Promise<void>
  deleteTournament(id: string): Promise<void>
  listPlayers(): Promise<Player[]>
  savePlayer(p: Player): Promise<void>
  /** Carica la foto di un giocatore (già ridotta) e restituisce il valore da salvare in `photo`. */
  uploadPhoto(playerId: string, image: Blob): Promise<string>
  /** Carica la canzone di fine livello e restituisce l'indirizzo da riprodurre. */
  uploadSound(file: File): Promise<string>
  /** Impostazioni generali (null se mai salvate). */
  getSettings(): Promise<Partial<Settings> | null>
  saveSettings(s: Settings): Promise<void>
  /** Login degli organizzatori. */
  readonly auth: Auth
  /** Avvisa quando cambia qualcosa (da questo o da altri dispositivi). */
  subscribe(onChange: () => void): () => void
}
