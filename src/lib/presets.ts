import type { Level } from '../types'

const BLINDS: [number, number][] = [
  [25, 50], [50, 100], [75, 150], [100, 200],
  [150, 300], [200, 400], [300, 600], [400, 800],
  [500, 1000], [600, 1200], [800, 1600], [1000, 2000],
  [1500, 3000], [2000, 4000], [3000, 6000], [4000, 8000],
  [5000, 10000], [7500, 15000], [10000, 20000],
]

export interface Preset {
  id: string
  label: string
  minutes: number
  breakEvery: number
  breakMinutes: number
  stack: number
}

export const PRESETS: Preset[] = [
  { id: 'turbo', label: 'Turbo (10 min)', minutes: 10, breakEvery: 6, breakMinutes: 10, stack: 10000 },
  { id: 'standard', label: 'Standard (15 min)', minutes: 15, breakEvery: 4, breakMinutes: 10, stack: 10000 },
  { id: 'slow', label: 'Lento (20 min)', minutes: 20, breakEvery: 4, breakMinutes: 15, stack: 15000 },
]

/** Struttura dei blind con ante (big blind ante) dal livello 5 e pause regolari. */
export function buildLevels(p: Preset): Level[] {
  const levels: Level[] = []
  BLINDS.forEach(([sb, bb], i) => {
    if (i > 0 && i % p.breakEvery === 0) {
      levels.push({ smallBlind: 0, bigBlind: 0, ante: 0, minutes: p.breakMinutes, isBreak: true })
    }
    levels.push({ smallBlind: sb, bigBlind: bb, ante: i >= 4 ? bb : 0, minutes: p.minutes, isBreak: false })
  })
  return levels
}
