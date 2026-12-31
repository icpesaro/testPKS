import type { Chip, Settings, Tournament, TournamentConfig } from '../types'
import { initialClock } from './clock'
import { buildLevels, PRESETS } from './presets'

export function currentSeason(date = new Date()): string {
  // Stagione che parte a settembre: settembre 2026 – agosto 2027 = "2026/27"
  const y = date.getFullYear()
  const start = date.getMonth() >= 8 ? y : y - 1
  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`
}

export const DEFAULT_CHIPS: Chip[] = [
  { name: 'Nero', color: '#1a1a1a', value: 100 },
  { name: 'Rosso', color: '#c62828', value: 500 },
  { name: 'Bianco', color: '#f2f2f2', value: 1000 },
  { name: 'Verde', color: '#2e7d32', value: 5000 },
  { name: 'Blu', color: '#1565c0', value: 10000 },
]

export const DEFAULT_SETTINGS: Settings = {
  season: currentSeason(),
  levelSound: null,
  levelSoundSeconds: 30,
  buyIn: 20,
  gufoFee: 1,
  gufoMaxRound: 11,
  civettaFee: 1,
  civettaMaxRound: null,
  startingStack: 35000,
  lateStack: 30000,
  orgCost: 0,
  hostCost: 0,
  rebuyCost: 0,
  addonCost: 0,
  rebuyStack: 35000,
  addonStack: 0,
  tableSize: 8,
  finalTableSize: 9,
  autoBalance: true,
  levels: buildLevels(PRESETS[1], 35000),
  chips: DEFAULT_CHIPS,
}

/** Impostazioni che valgono per tutti i tornei e non vengono copiate nel singolo torneo. */
const GENERAL_ONLY = new Set(['season', 'levelSound', 'levelSoundSeconds'])
const CONFIG_KEYS = Object.keys(DEFAULT_SETTINGS).filter((k) => !GENERAL_ONLY.has(k)) as (keyof TournamentConfig)[]

/** Solo i campi di configurazione (per copiarli tra impostazioni e torneo). */
export function pickConfig(src: TournamentConfig): TournamentConfig {
  const out = {} as Record<string, unknown>
  for (const k of CONFIG_KEYS) out[k] = structuredClone(src[k])
  return out as unknown as TournamentConfig
}

export function normalizeSettings(s: Partial<Settings> | null | undefined): Settings {
  return { ...DEFAULT_SETTINGS, ...(s ?? {}) }
}

/**
 * Completa i tornei salvati con versioni precedenti dell'app:
 * i nuovi campi prendono valori neutri, così lo storico non cambia.
 */
export function normalizeTournament(t: Tournament): Tournament {
  const old = t as Partial<Tournament> & Tournament
  return {
    ...t,
    season: old.season ?? currentSeason(new Date(t.date)),
    round: old.round ?? 0,
    gufoFee: old.gufoFee ?? 0,
    gufoMaxRound: old.gufoMaxRound ?? null,
    civettaFee: old.civettaFee ?? 0,
    civettaMaxRound: old.civettaMaxRound ?? null,
    lateStack: old.lateStack ?? t.startingStack,
    orgCost: old.orgCost ?? 0,
    hostCost: old.hostCost ?? 0,
    tableSize: old.tableSize ?? 8,
    finalTableSize: old.finalTableSize ?? 9,
    autoBalance: old.autoBalance ?? true,
    chips: old.chips ?? DEFAULT_CHIPS,
  }
}

export function newTournament(id: string, settings: Settings, existing: Tournament[]): Tournament {
  const today = new Date()
  const round = existing.filter((t) => t.season === settings.season).length + 1
  return {
    ...pickConfig(settings),
    id,
    name: `Giornata ${round}`,
    date: today.toISOString().slice(0, 10),
    season: settings.season,
    round,
    status: 'setup',
    payoutPercents: null,
    entries: [],
    clock: initialClock,
    updatedAt: Date.now(),
  }
}
