import { describe, expect, it } from 'vitest'
import type { Entry, Tournament } from '../types'
import { initialClock } from './clock'
import { balanceTables, drawSeats, moveLabel, movePlayer, seatPlayer, tablesNeeded } from './tables'

/** Crea un torneo con i tavoli indicati, es. [8, 7, 6]. */
function withTables(sizes: number[], extra: Partial<Entry>[] = []): Tournament {
  const entries: Entry[] = []
  sizes.forEach((size, ti) => {
    for (let s = 1; s <= size; s++) {
      const id = `t${ti + 1}s${s}`
      entries.push({ playerId: id, name: id, rebuys: 0, addons: 0, table: ti + 1, seat: s })
    }
  })
  extra.forEach((e, i) => entries.push({ playerId: `x${i}`, name: `x${i}`, rebuys: 0, addons: 0, ...e }))
  return {
    id: 't', name: 'T', date: '2026-01-01', status: 'running',
    buyIn: 20, rebuyCost: 20, addonCost: 10, startingStack: 10000, rebuyStack: 10000, addonStack: 5000,
    levels: [], payoutPercents: null, clock: initialClock, updatedAt: 0, entries,
    season: '2026/27', round: 1, gufoFee: 1, gufoMaxRound: 11, civettaFee: 1, civettaMaxRound: null,
    lateStack: 30000, orgCost: 0, hostCost: 0, tableSize: 8, finalTableSize: 9, autoBalance: true, chips: [],
  }
}

const sizes = (t: Tournament) => {
  const m = new Map<number, number>()
  for (const e of t.entries) if (e.eliminatedAt == null) m.set(e.table!, (m.get(e.table!) ?? 0) + 1)
  return [...m.entries()].sort(([a], [b]) => a - b).map(([, n]) => n)
}

const noDuplicateSeats = (t: Tournament) => {
  const seats = t.entries.filter((e) => e.eliminatedAt == null).map((e) => `${e.table}-${e.seat}`)
  expect(new Set(seats).size).toBe(seats.length)
}

const rand = () => 0.42

describe('numero di tavoli', () => {
  it('tavolo finale da 9, tavoli intermedi da massimo 8', () => {
    expect(tablesNeeded(9)).toBe(1)
    expect(tablesNeeded(10)).toBe(2)
    expect(tablesNeeded(16)).toBe(2)
    expect(tablesNeeded(17)).toBe(3)
    expect(tablesNeeded(24)).toBe(3)
    expect(tablesNeeded(25)).toBe(4)
  })
})

describe('sorteggio iniziale', () => {
  it('distribuisce su tavoli bilanciati da massimo 8', () => {
    const t = drawSeats(withTables([], Array(19).fill({})), rand)
    expect(sizes(t)).toEqual([7, 6, 6])
    noDuplicateSeats(t)
  })

  it('fino a 9 giocatori un solo tavolo', () => {
    const t = drawSeats(withTables([], Array(9).fill({})), rand)
    expect(sizes(t)).toEqual([9])
  })
})

describe('bilanciamento', () => {
  it('8-7-6: un solo giocatore passa dal tavolo con 8 a quello con 6', () => {
    const t = balanceTables(withTables([8, 7, 6]), rand)
    expect(sizes(t)).toEqual([7, 7, 7])
    expect(t.moves).toHaveLength(1)
    expect(t.moves![0]).toMatchObject({ from: 1, to: 3 })
    noDuplicateSeats(t)
  })

  it('tavoli già bilanciati: nessuno spostamento', () => {
    const t0 = withTables([7, 7, 6])
    expect(balanceTables(t0, rand)).toBe(t0)
  })

  it('chiude il tavolo più piccolo quando bastano meno tavoli', () => {
    // 16 giocatori su 3 tavoli → 2 tavoli da 8, si chiude il tavolo 3 (5 giocatori)
    const t = balanceTables(withTables([6, 5, 5]), rand)
    expect(sizes(t)).toEqual([8, 8])
    expect(t.moves).toHaveLength(5)
    expect(t.moves!.every((m) => m.from === 3)).toBe(true)
    noDuplicateSeats(t)
  })

  it('a 9 giocatori si forma il tavolo finale con il minimo di spostamenti', () => {
    const t = balanceTables(withTables([4, 5]), rand)
    expect(sizes(t)).toEqual([9])
    expect(t.moves).toHaveLength(4)
    expect(t.moves!.every((m) => m.from === 1 && m.to === 2)).toBe(true)
    noDuplicateSeats(t)
    expect(Math.max(...t.entries.map((e) => e.seat!))).toBe(9)
  })

  it('dopo un’eliminazione sposta solo se la differenza arriva a 2', () => {
    let t = withTables([7, 7, 7])
    t = { ...t, entries: t.entries.map((e) => (e.playerId === 't1s1' ? { ...e, eliminatedAt: 1 } : e)) }
    expect(balanceTables(t, rand).moves ?? []).toHaveLength(0) // 6-7-7
    t = { ...t, entries: t.entries.map((e) => (e.playerId === 't1s2' ? { ...e, eliminatedAt: 2 } : e)) }
    const b = balanceTables(t, rand) // 5-7-7 → 6-7-6 oppure 6-6-7
    expect(b.moves).toHaveLength(1)
    expect(b.moves![0].to).toBe(1)
    expect(b.moves![0].seat).toBe(1) // primo posto libero
  })

  it('i nuovi iscritti si siedono al tavolo con meno giocatori', () => {
    const t = balanceTables(withTables([7, 6], [{}]), rand)
    expect(sizes(t)).toEqual([7, 7])
    expect(t.moves).toEqual([expect.objectContaining({ playerId: 'x0', from: null, to: 2 })])
  })

  it('la lista degli spostamenti si accumula finché non viene azzerata', () => {
    let t = balanceTables(withTables([8, 7, 6]), rand)
    t = { ...t, entries: [...t.entries, { playerId: 'n', name: 'Luca', rebuys: 0, addons: 0 }] }
    t = balanceTables(t, rand)
    expect(t.moves).toHaveLength(2)
    expect(moveLabel(t.moves![0])).toMatch(/passa dal tavolo 1 al tavolo 3/)
    expect(moveLabel(t.moves![1])).toMatch(/^Luca si siede al tavolo/)
  })

  it('chi è già stato spostato non viene ri-spostato, e le righe doppie si uniscono', () => {
    // T1 ha 8, T2 ha 6: si sposta uno da T1 a T2
    let t = balanceTables(withTables([8, 6]), rand)
    const first = t.moves![0]
    expect(first).toMatchObject({ from: 1, to: 2 })
    // ora T2 perde 2 giocatori (non quello appena arrivato): 7 vs 5 → serve un altro spostamento da T1
    const others = t.entries.filter((e) => e.table === 2 && e.playerId !== first.playerId).slice(0, 2).map((e) => e.playerId)
    t = { ...t, entries: t.entries.map((e) => (others.includes(e.playerId) ? { ...e, eliminatedAt: 1 } : e)) }
    t = balanceTables(t, rand)
    expect(t.moves).toHaveLength(2)
    expect(new Set(t.moves!.map((m) => m.playerId)).size).toBe(2)
  })

  it('se un giocatore viene spostato due volte resta una sola riga', () => {
    let t = withTables([4, 5]) // a 9 → tavolo finale al T2
    t = { ...t, moves: [{ playerId: 't1s1', name: 'Luca', from: 3, to: 1, seat: 1, at: 0 }] }
    t = balanceTables(t, rand)
    const luca = t.moves!.filter((m) => m.playerId === 't1s1')
    expect(luca).toHaveLength(1)
    expect(moveLabel(luca[0])).toMatch(/^t1s1 passa dal tavolo 3 al tavolo 2/)
  })
})

describe('assegnazione e spostamenti manuali', () => {
  it('prima assegnazione: nessuna riga negli spostamenti', () => {
    let t = withTables([], [{}, {}])
    t = movePlayer(t, 'x0', 1)
    t = movePlayer(t, 'x1', 2, 5)
    expect(t.entries.map((e) => [e.table, e.seat])).toEqual([[1, 1], [2, 5]])
    expect(t.moves ?? []).toHaveLength(0)
  })

  it('spostamento a piacere: registrato nella lista', () => {
    const t = movePlayer(withTables([3, 3]), 't1s1', 2)
    expect(t.entries.find((e) => e.playerId === 't1s1')).toMatchObject({ table: 2, seat: 4 })
    expect(moveLabel(t.moves![0])).toBe('t1s1 passa dal tavolo 1 al tavolo 2 (posto 4)')
  })

  it('posto occupato: i due giocatori si scambiano', () => {
    const t = movePlayer(withTables([3, 3]), 't1s1', 2, 2)
    expect(t.entries.find((e) => e.playerId === 't1s1')).toMatchObject({ table: 2, seat: 2 })
    expect(t.entries.find((e) => e.playerId === 't2s2')).toMatchObject({ table: 1, seat: 1 })
    expect(t.moves).toHaveLength(2)
  })

  it('ritardatario: si siede al tavolo con meno giocatori', () => {
    const t = seatPlayer(withTables([8, 7], [{}]), 'x0')
    expect(t.entries.find((e) => e.playerId === 'x0')).toMatchObject({ table: 2, seat: 8 })
  })

  it('le dimensioni dei tavoli seguono la configurazione', () => {
    expect(tablesNeeded(10, 6, 10)).toBe(1)
    expect(tablesNeeded(11, 6, 10)).toBe(2)
    const t = drawSeats({ ...withTables([], Array(14).fill({})), tableSize: 6, finalTableSize: 8 }, rand)
    expect(sizes(t)).toEqual([5, 5, 4])
  })
})
