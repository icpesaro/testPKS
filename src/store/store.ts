import type { Player, Tournament } from '../types'

export interface Store {
  /** 'cloud' = dati condivisi tra dispositivi, 'local' = solo questo dispositivo. */
  readonly mode: 'cloud' | 'local'
  listTournaments(): Promise<Tournament[]>
  getTournament(id: string): Promise<Tournament | null>
  saveTournament(t: Tournament): Promise<void>
  deleteTournament(id: string): Promise<void>
  listPlayers(): Promise<Player[]>
  savePlayer(p: Player): Promise<void>
  /** Avvisa quando cambia qualcosa (da questo o da altri dispositivi). */
  subscribe(onChange: () => void): () => void
}
