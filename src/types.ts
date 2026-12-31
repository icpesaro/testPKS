export interface Level {
  smallBlind: number
  bigBlind: number
  ante: number
  minutes: number
  isBreak: boolean
}

/** Colore e valore di una fiche, per la legenda accanto al timer. */
export interface Chip {
  name: string
  /** Colore in formato #rrggbb. */
  color: string
  value: number
}

/** Giocatore dell'anagrafica generale (non per forza presente a ogni giornata). */
export interface Player {
  id: string
  name: string
  /** Foto: percorso nell'app (es. players/luca.jpg), indirizzo web o immagine incorporata. */
  photo?: string | null
  /** false = non partecipa più: resta nello storico ma non viene proposto all'iscrizione. */
  active?: boolean
}

export interface Entry {
  playerId: string
  name: string
  rebuys: number
  addons: number
  /** Momento dell'eliminazione (ms epoch). Assente se ancora in gioco. */
  eliminatedAt?: number
  /** Arrivato in ritardo: parte con lo stack ridotto. */
  late?: boolean
  /** Tavolo e posto assegnati (1-based). */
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

/** Spostamento di un giocatore deciso dal bilanciamento dei tavoli. */
export interface Move {
  playerId: string
  name: string
  /** Tavolo di partenza; null se il giocatore non era ancora seduto. */
  from: number | null
  to: number
  seat: number
  at: number
}

export type TournamentStatus = 'setup' | 'running' | 'finished'

/** Configurazione economica e di gioco di un torneo (le impostazioni generali sono i valori predefiniti). */
export interface TournamentConfig {
  /** Quota per giocatore che va nel montepremi generale del torneo. */
  buyIn: number
  /** Quota per giocatore per il montepremi Gufo. */
  gufoFee: number
  /** Il Gufo si raccoglie solo fino a questa giornata (null = sempre). */
  gufoMaxRound: number | null
  /** Quota per giocatore per il montepremi Civetta. */
  civettaFee: number
  /** La Civetta si raccoglie solo fino a questa giornata (null = sempre). */
  civettaMaxRound: number | null
  /** Fiches di partenza. */
  startingStack: number
  /** Fiches di partenza per chi arriva in ritardo. */
  lateStack: number
  /** Costi totali dell'organizzazione, tolti dal montepremi generale. */
  orgCost: number
  /** Costi totali per chi ospita, tolti dal montepremi generale. */
  hostCost: number
  /** Rebuy e add-on: costo 0 = non previsti. */
  rebuyCost: number
  addonCost: number
  rebuyStack: number
  addonStack: number
  /** Giocatori massimi ai tavoli intermedi. */
  tableSize: number
  /** Giocatori al tavolo finale. */
  finalTableSize: number
  /** Ribilancia da solo i tavoli dopo ogni eliminazione. */
  autoBalance: boolean
  levels: Level[]
  /** Legenda delle fiches. */
  chips: Chip[]
}

/** Impostazioni generali: valori predefiniti per ogni nuovo torneo. */
export interface Settings extends TournamentConfig {
  /** Stagione in corso, es. "2026/27". */
  season: string
  /** Canzone suonata a fine livello al posto del bip (null = bip). */
  levelSound: { url: string; name: string } | null
  /** Quanti secondi di canzone suonare a fine livello. */
  levelSoundSeconds: number
}

export interface Tournament extends TournamentConfig {
  id: string
  name: string
  date: string // YYYY-MM-DD
  season: string
  /** Numero della giornata nella stagione. */
  round: number
  status: TournamentStatus
  /** Percentuali del montepremi; null = automatiche in base agli iscritti. */
  payoutPercents: number[] | null
  entries: Entry[]
  clock: ClockState
  /** Spostamenti da comunicare ai giocatori (si azzerano quando vengono segnati come fatti). */
  moves?: Move[]
  finishedAt?: number
  updatedAt: number
}
