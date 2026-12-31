import { describe, expect, it } from 'vitest'
import type { Level, Tournament } from '../types'
import { addTime, goToLevel, initialClock, msToNextBreak, pauseClock, snapshot, startClock } from './clock'
import { civettaPot, gufoPot, payoutAmounts, prizePool, spentBy, standings, totalChips, totalCollected } from './tournament'
import { currentSeason, newTournament, normalizeTournament, DEFAULT_SETTINGS } from './settings'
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
  season: '2026/27', round: 1, gufoFee: 0, gufoMaxRound: null, civettaFee: 0, civettaMaxRound: null,
  lateStack: 10000, orgCost: 0, hostCost: 0, tableSize: 8, finalTableSize: 9, autoBalance: true, chips: [],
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


describe('configurazione economica', () => {
  const t: Tournament = {
    ...base,
    buyIn: 20, gufoFee: 1, gufoMaxRound: 11, civettaFee: 1, civettaMaxRound: null,
    orgCost: 5, hostCost: 10, round: 3, startingStack: 35000, lateStack: 30000,
    entries: base.entries.map((e, i) => ({ ...e, rebuys: 0, addons: 0, late: i === 3 })),
  }

  it('montepremi generale al netto dei costi, Gufo e Civetta a parte', () => {
    expect(prizePool(t)).toBe(4 * 20 - 5 - 10)
    expect(gufoPot(t)).toBe(4)
    expect(civettaPot(t)).toBe(4)
    expect(totalCollected(t)).toBe(4 * 22)
    expect(spentBy(t, t.entries[0])).toBe(22)
  })

  it('il Gufo si raccoglie solo fino alla giornata limite', () => {
    const late = { ...t, round: 12 }
    expect(gufoPot(late)).toBe(0)
    expect(civettaPot(late)).toBe(4)
    expect(spentBy(late, late.entries[0])).toBe(21)
  })

  it('i ritardatari partono con meno fiches', () => {
    expect(totalChips(t)).toBe(3 * 35000 + 30000)
  })

  it('premi calcolati sul montepremi netto', () => {
    expect(payoutAmounts(t)).toEqual([33, 19, 13]) // 65 € × 50/30/20, arrotondamento al primo
  })
})

describe('impostazioni', () => {
  it('stagione da settembre ad agosto', () => {
    expect(currentSeason(new Date('2026-12-31'))).toBe('2026/27')
    expect(currentSeason(new Date('2027-08-31'))).toBe('2026/27')
    expect(currentSeason(new Date('2027-09-01'))).toBe('2027/28')
  })

  it('nuovo torneo: copia le impostazioni e numera la giornata', () => {
    const s = { ...DEFAULT_SETTINGS, season: '2026/27' }
    const t = newTournament('n', s, [{ ...base, season: '2026/27' }, { ...base, season: '2025/26' }])
    expect(t).toMatchObject({ round: 2, name: 'Giornata 2', buyIn: 20, gufoFee: 1, startingStack: 35000, lateStack: 30000 })
    expect(t.levels[0]).toMatchObject({ smallBlind: 100, bigBlind: 200 })
    expect(t.chips.map((c) => [c.name, c.value])).toEqual([
      ['Nero', 100], ['Rosso', 500], ['Bianco', 1000], ['Verde', 5000], ['Blu', 10000],
    ])
  })

  it('la struttura dei blind è una copia: modificarla nel torneo non tocca quella generica', async () => {
    const { sameLevels } = await import('./presets')
    const s = { ...DEFAULT_SETTINGS, levels: structuredClone(DEFAULT_SETTINGS.levels) }
    const t = newTournament('n', s, [])
    expect(sameLevels(t.levels, s.levels)).toBe(true)
    t.levels[0].smallBlind = 999
    expect(s.levels[0].smallBlind).toBe(100)
    expect(sameLevels(t.levels, s.levels)).toBe(false)
  })

  it('i tornei vecchi restano invariati (nessun Gufo, Civetta o costo)', () => {
    const { gufoFee, civettaFee, orgCost, hostCost, ...old } = base
    void gufoFee; void civettaFee; void orgCost; void hostCost
    const t = normalizeTournament(old as Tournament)
    expect(prizePool(t)).toBe(prizePool(base))
    expect(gufoPot(t)).toBe(0)
  })
})
