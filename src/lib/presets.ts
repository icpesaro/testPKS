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
}

export const PRESETS: Preset[] = [
  { id: 'turbo', label: 'Turbo (10 min)', minutes: 10, breakEvery: 6, breakMinutes: 10 },
  { id: 'standard', label: 'Standard (15 min)', minutes: 15, breakEvery: 4, breakMinutes: 10 },
  { id: 'slow', label: 'Lento (20 min)', minutes: 20, breakEvery: 4, breakMinutes: 15 },
]

/** Moltiplicatore dei blind in base allo stack: con 35.000 fiches si parte da 100/200. */
export function blindMultiplier(stack: number): number {
  if (stack >= 25000) return 4
  if (stack >= 15000) return 2
  return 1
}

/** Struttura dei blind con ante (big blind ante) dal livello 5 e pause regolari, adattata allo stack. */
export function buildLevels(p: Preset, stack: number): Level[] {
  const m = blindMultiplier(stack)
  const levels: Level[] = []
  BLINDS.map(([sb, bb]) => [sb * m, bb * m]).forEach(([sb, bb], i) => {
    if (i > 0 && i % p.breakEvery === 0) {
      levels.push({ smallBlind: 0, bigBlind: 0, ante: 0, minutes: p.breakMinutes, isBreak: true })
    }
    levels.push({ smallBlind: sb, bigBlind: bb, ante: i >= 4 ? bb : 0, minutes: p.minutes, isBreak: false })
  })
  return levels
}

/** true se due strutture dei blind sono identiche. */
export function sameLevels(a: Level[], b: Level[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
