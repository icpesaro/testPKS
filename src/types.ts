export interface Level {
  smallBlind: number
  bigBlind: number
  ante: number
  minutes: number
  isBreak: boolean
}

export interface Player {
  id: string
  name: string
}

export interface Entry {
  playerId: string
  name: string
  rebuys: number
  addons: number
  /** Momento dell'eliminazione (ms epoch). Assente se ancora in gioco. */
  eliminatedAt?: number
  /** Tavolo e posto assegnati dal sorteggio (1-based). */
  table?: number
  seat?: number
}

/**
 * Stato del timer, pensato per essere condiviso tra dispositivi:
 * ogni dispositivo calcola il tempo restante partendo da questi valori,
 * senza bisogno che qualcuno aggiorni il database a ogni secondo.
 */
export interface ClockState {
  levelIndex: number
  running: boolean
  /** Momento (ms epoch) in cui il timer è stato avviato l'ultima volta. */
  startedAt: number | null
  /** Tempo già trascorso nel livello `levelIndex` prima di `startedAt`. */
  elapsedBefore: number
}

export type TournamentStatus = 'setup' | 'running' | 'finished'

export interface Tournament {
  id: string
  name: string
  date: string // YYYY-MM-DD
  status: TournamentStatus
  buyIn: number
  rebuyCost: number
  addonCost: number
  startingStack: number
  rebuyStack: number
  addonStack: number
  levels: Level[]
  /** Percentuali del montepremi; null = automatiche in base agli iscritti. */
  payoutPercents: number[] | null
  entries: Entry[]
  clock: ClockState
  finishedAt?: number
  updatedAt: number
}
