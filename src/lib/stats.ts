import type { Tournament } from '../types'
import { civettaPot, grossPool, gufoPot, prizePool, spentBy, standings } from './tournament'

export interface PlayerStats {
  playerId: string
  name: string
  played: number
  wins: number
  itm: number
  bestPosition: number | null
  won: number
  spent: number
  net: number
  /** Punti di classifica: (iscritti - posizione + 1), più un bonus per i premiati. */
  points: number
}

export function seasonStats(tournaments: Tournament[]): PlayerStats[] {
  const map = new Map<string, PlayerStats>()
  for (const t of tournaments) {
    if (t.status !== 'finished') continue
    const n = t.entries.length
    for (const s of standings(t)) {
      const e = s.entry
      const p =
        map.get(e.playerId) ??
        { playerId: e.playerId, name: e.name, played: 0, wins: 0, itm: 0, bestPosition: null, won: 0, spent: 0, net: 0, points: 0 }
      p.name = e.name
      p.played++
      const spent = spentBy(t, e)
      p.spent += spent
      p.won += s.payout
      p.net = p.won - p.spent
      if (s.position != null) {
        if (s.position === 1) p.wins++
        if (p.bestPosition == null || s.position < p.bestPosition) p.bestPosition = s.position
        p.points += n - s.position + 1 + (s.payout > 0 ? 5 : 0)
      }
      if (s.payout > 0) p.itm++
      map.set(e.playerId, p)
    }
  }
  return [...map.values()].sort((a, b) => b.points - a.points || b.net - a.net)
}

export interface SeasonTotals {
  tournaments: number
  /** Montepremi generali distribuiti. */
  general: number
  gufo: number
  civetta: number
  orgCost: number
  hostCost: number
}

/** Totali della stagione sui tornei conclusi: quanto si è accumulato in Gufo e Civetta e quanto è andato in costi. */
export function seasonTotals(tournaments: Tournament[]): SeasonTotals {
  const done = tournaments.filter((t) => t.status === 'finished')
  return {
    tournaments: done.length,
    general: done.reduce((a, t) => a + prizePool(t), 0),
    gufo: done.reduce((a, t) => a + gufoPot(t), 0),
    civetta: done.reduce((a, t) => a + civettaPot(t), 0),
    // i costi detratti non possono superare l'incasso
    orgCost: done.reduce((a, t) => a + Math.min(t.orgCost, grossPool(t)), 0),
    hostCost: done.reduce((a, t) => a + Math.min(t.hostCost, Math.max(0, grossPool(t) - t.orgCost)), 0),
  }
}
