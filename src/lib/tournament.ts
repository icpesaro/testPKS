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

/** Quota di un giocatore per il Gufo in questo torneo (0 oltre la giornata limite). */
export function gufoFeeFor(t: Tournament): number {
  return t.gufoMaxRound == null || !t.round || t.round <= t.gufoMaxRound ? t.gufoFee : 0
}

/** Quota di un giocatore per la Civetta in questo torneo (0 oltre la giornata limite). */
export function civettaFeeFor(t: Tournament): number {
  return t.civettaMaxRound == null || !t.round || t.round <= t.civettaMaxRound ? t.civettaFee : 0
}

/** Incasso del montepremi generale prima delle detrazioni: quote, rebuy e add-on. */
export function grossPool(t: Tournament): number {
  return t.entries.reduce(
    (sum, e) => sum + t.buyIn + e.rebuys * t.rebuyCost + e.addons * t.addonCost,
    0,
  )
}

/** Montepremi generale da distribuire: incasso meno i costi di organizzazione e di chi ospita. */
export function prizePool(t: Tournament): number {
  return Math.max(0, grossPool(t) - t.orgCost - t.hostCost)
}

export const gufoPot = (t: Tournament) => t.entries.length * gufoFeeFor(t)
export const civettaPot = (t: Tournament) => t.entries.length * civettaFeeFor(t)

/** Tutto quello che si raccoglie nella serata. */
export function totalCollected(t: Tournament): number {
  return grossPool(t) + gufoPot(t) + civettaPot(t)
}

export const stackFor = (t: Tournament, e: Entry) => (e.late ? t.lateStack : t.startingStack)

export function totalChips(t: Tournament): number {
  return t.entries.reduce(
    (sum, e) => sum + stackFor(t, e) + e.rebuys * t.rebuyStack + e.addons * t.addonStack,
    0,
  )
}

/** Quanto paga un giocatore nella serata (montepremi generale, Gufo, Civetta, rebuy, add-on). */
export function spentBy(t: Tournament, e: Entry): number {
  return t.buyIn + gufoFeeFor(t) + civettaFeeFor(t) + e.rebuys * t.rebuyCost + e.addons * t.addonCost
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

