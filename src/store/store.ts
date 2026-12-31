import type { Player, Settings, Tournament } from '../types'

export interface Store {
  /** 'cloud' = dati condivisi tra dispositivi, 'local' = solo questo dispositivo. */
  readonly mode: 'cloud' | 'local'
  listTournaments(): Promise<Tournament[]>
  getTournament(id: string): Promise<Tournament | null>
  saveTournament(t: Tournament): Promise<void>
  deleteTournament(id: string): Promise<void>
  listPlayers(): Promise<Player[]>
  savePlayer(p: Player): Promise<void>
  /** Impostazioni generali (null se mai salvate). */
  getSettings(): Promise<Partial<Settings> | null>
  saveSettings(s: Settings): Promise<void>
  /** Avvisa quando cambia qualcosa (da questo o da altri dispositivi). */
  subscribe(onChange: () => void): () => void
}
