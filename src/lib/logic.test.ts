import { describe, expect, it } from 'vitest'
import type { Level, Tournament } from '../types'
import { addTime, goToLevel, initialClock, msToNextBreak, pauseClock, snapshot, startClock } from './clock'
import { payoutAmounts, prizePool, standings } from './tournament'
import { seasonStats } from './stats'

const L = (minutes: number, isBreak = false): Level => ({ smallBlind: 1, bigBlind: 2, ante: 0, minutes, isBreak })
const levels = [L(10), L(10), L(5, true), L(10)]
const MIN = 60_000

describe('clock', () => {
  it('passa da solo al livello successivo', () => {
    const c = startClock(initialClock, 0)
    expect(snapshot(levels, c, 9 * MIN).levelIndex).toBe(0)
    const s = snapshot(levels, c, 12 * MIN)
    expect(s.levelIndex).toBe(1)
    expect(s.remainingMs).toBe(8 * MIN)
  })

  it('in pausa il tempo resta fermo', () => {
    let c = startClock(initialClock, 0)
    c = pauseClock(levels, c, 13 * MIN)
    expect(c).toMatchObject({ levelIndex: 1, running: false, elapsedBefore: 3 * MIN })
    expect(snapshot(levels, c, 100 * MIN).remainingMs).toBe(7 * MIN)
    c = startClock(c, 100 * MIN)
    expect(snapshot(levels, c, 101 * MIN).remainingMs).toBe(6 * MIN)
  })

  it('cambio livello manuale e aggiunta di tempo', () => {
    let c = startClock(initialClock, 0)
    c = goToLevel(levels, c, 3, 5 * MIN)
    expect(snapshot(levels, c, 6 * MIN)).toMatchObject({ levelIndex: 3, remainingMs: 9 * MIN })
    c = addTime(levels, c, MIN, 6 * MIN)
    expect(snapshot(levels, c, 6 * MIN).remainingMs).toBe(10 * MIN)
  })

  it('si ferma alla fine della struttura e calcola la pausa', () => {
    const c = startClock(initialClock, 0)
    expect(snapshot(levels, c, 999 * MIN)).toMatchObject({ levelIndex: 3, finished: true, remainingMs: 0 })
    expect(msToNextBreak(levels, snapshot(levels, c, 0))).toBe(20 * MIN)
  })
})

const base: Tournament = {
  id: 't', name: 'T', date: '2026-01-01', status: 'running',
  buyIn: 20, rebuyCost: 20, addonCost: 10, startingStack: 10000, rebuyStack: 10000, addonStack: 5000,
  levels, payoutPercents: [50, 30, 20], clock: initialClock, updatedAt: 0,
  entries: [
    { playerId: 'a', name: 'Anna', rebuys: 1, addons: 0 },
    { playerId: 'b', name: 'Bruno', rebuys: 0, addons: 1, eliminatedAt: 300 },
    { playerId: 'c', name: 'Carla', rebuys: 0, addons: 0, eliminatedAt: 100 },
    { playerId: 'd', name: 'Dario', rebuys: 0, addons: 0, eliminatedAt: 200 },
  ],
}

describe('torneo', () => {
  it('montepremi e premi arrotondati', () => {
    expect(prizePool(base)).toBe(20 * 4 + 20 + 10)
    const amounts = payoutAmounts(base)
    expect(amounts).toEqual([55, 33, 22])
    expect(amounts.reduce((a, b) => a + b)).toBe(110)
  })

  it('posizioni dall’ordine di eliminazione', () => {
    const t = { ...base, status: 'finished' as const }
    const rows = standings(t).map((s) => [s.entry.name, s.position, s.payout])
    expect(rows).toEqual([
      ['Anna', 1, 55],
      ['Bruno', 2, 33],
      ['Dario', 3, 22],
      ['Carla', 4, 0],
    ])
  })

  it('classifica di stagione', () => {
    const stats = seasonStats([{ ...base, status: 'finished' }])
    expect(stats[0]).toMatchObject({ name: 'Anna', wins: 1, won: 55, spent: 40, net: 15 })
    expect(stats.find((s) => s.name === 'Carla')).toMatchObject({ itm: 0, net: -20 })
  })
})

describe('sorteggio posti', () => {
  it('distribuisce i giocatori in gioco su tavoli bilanciati', async () => {
    const { drawSeats } = await import('./tournament')
    const entries = Array.from({ length: 11 }, (_, i) => ({ playerId: `p${i}`, name: `P${i}`, rebuys: 0, addons: 0 }))
    const t = drawSeats({ ...base, entries }, 9)
    const perTable = [1, 2].map((n) => t.entries.filter((e) => e.table === n).length)
    expect(perTable.sort()).toEqual([5, 6])
    const seats = new Set(t.entries.map((e) => `${e.table}-${e.seat}`))
    expect(seats.size).toBe(11)
  })
})
