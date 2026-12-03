import type { Entry, Tournament } from '../types'

/** Ripartizione consigliata in base al numero di iscritti. */
export function defaultPayouts(entrants: number): number[] {
  if (entrants <= 3) return [100]
  if (entrants <= 6) return [65, 35]
  if (entrants <= 10) return [50, 30, 20]
  if (entrants <= 18) return [45, 27, 18, 10]
  return [40, 25, 17, 11, 7]
}

export function payoutPercents(t: Tournament): number[] {
  return t.payoutPercents ?? defaultPayouts(t.entries.length)
}

export function prizePool(t: Tournament): number {
  return t.entries.reduce(
    (sum, e) => sum + t.buyIn + e.rebuys * t.rebuyCost + e.addons * t.addonCost,
    0,
  )
}

export function totalChips(t: Tournament): number {
  return t.entries.reduce(
    (sum, e) => sum + t.startingStack + e.rebuys * t.rebuyStack + e.addons * t.addonStack,
    0,
  )
}

export function spentBy(t: Tournament, e: Entry): number {
  return t.buyIn + e.rebuys * t.rebuyCost + e.addons * t.addonCost
}

/** Premi in euro interi per posizione; l'arrotondamento residuo va al primo. */
export function payoutAmounts(t: Tournament): number[] {
  const pool = prizePool(t)
  const pcts = payoutPercents(t).slice(0, Math.max(t.entries.length, 1))
  const pctSum = pcts.reduce((a, b) => a + b, 0) || 1
  const amounts = pcts.map((p) => Math.floor((pool * p) / pctSum))
  const rest = pool - amounts.reduce((a, b) => a + b, 0)
  if (amounts.length) amounts[0] += rest
  return amounts
}

export const activeEntries = (t: Tournament) => t.entries.filter((e) => e.eliminatedAt == null)

export interface Standing {
  entry: Entry
  /** Posizione finale; null per chi è ancora in gioco (a torneo non concluso). */
  position: number | null
  payout: number
}

/**
 * Classifica derivata dall'ordine di eliminazione: chi esce per ultimo
 * ha la posizione migliore. Ricalcolata sempre, così un "rientro" o
 * un'eliminazione annullata non lascia posizioni sbagliate.
 */
export function standings(t: Tournament): Standing[] {
  const active = activeEntries(t)
  const out = t.entries
    .filter((e) => e.eliminatedAt != null)
    .sort((a, b) => b.eliminatedAt! - a.eliminatedAt!)
  const amounts = payoutAmounts(t)
  const finished = t.status === 'finished' && active.length <= 1
  const rows: Standing[] = active.map((entry) => ({
    entry,
    position: finished ? 1 : null,
    payout: finished ? amounts[0] ?? 0 : 0,
  }))
  out.forEach((entry, i) => {
    const position = active.length + i + 1
    rows.push({ entry, position, payout: amounts[position - 1] ?? 0 })
  })
  return rows
}

/** Sorteggio casuale dei posti tra i giocatori ancora in gioco, con tavoli bilanciati. */
export function drawSeats(t: Tournament, maxPerTable: number, rand = Math.random): Tournament {
  const active = activeEntries(t).map((e) => e.playerId)
  for (let i = active.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[active[i], active[j]] = [active[j], active[i]]
  }
  const tables = Math.max(1, Math.ceil(active.length / Math.max(2, maxPerTable)))
  const seatOf = new Map<string, { table: number; seat: number }>()
  active.forEach((id, i) => seatOf.set(id, { table: (i % tables) + 1, seat: Math.floor(i / tables) + 1 }))
  return {
    ...t,
    entries: t.entries.map((e) => {
      const s = seatOf.get(e.playerId)
      return s ? { ...e, ...s } : { ...e, table: undefined, seat: undefined }
    }),
  }
}
