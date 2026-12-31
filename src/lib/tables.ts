import type { Entry, Move, Tournament } from '../types'

/** Posti massimi su un tavolo fisico, per gli spostamenti manuali. */
export const MAX_SEATS = 10

/** Quanti tavoli servono per n giocatori: un solo tavolo finale fino a `finalSize`, altrimenti tavoli da massimo `tableSize`. */
export function tablesNeeded(n: number, tableSize = 8, finalSize = 9): number {
  if (n <= finalSize) return 1
  return Math.ceil(n / tableSize)
}

const needed = (t: Tournament, n: number) => tablesNeeded(n, t.tableSize ?? 8, t.finalTableSize ?? 9)

const isActive = (e: Entry) => e.eliminatedAt == null

function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Sorteggio iniziale: tutti i giocatori in gioco vengono distribuiti a caso su tavoli bilanciati. */
export function drawSeats(t: Tournament, rand = Math.random): Tournament {
  const active = shuffle(t.entries.filter(isActive).map((e) => e.playerId), rand)
  const tables = needed(t, active.length)
  const seatOf = new Map<string, { table: number; seat: number }>()
  active.forEach((id, i) => seatOf.set(id, { table: (i % tables) + 1, seat: Math.floor(i / tables) + 1 }))
  return {
    ...t,
    moves: [],
    entries: t.entries.map((e) => {
      const s = seatOf.get(e.playerId)
      return s ? { ...e, ...s } : { ...e, table: undefined, seat: undefined }
    }),
  }
}

/**
 * Bilancia i tavoli con il minor numero possibile di spostamenti:
 * - fino a `finalTableSize` giocatori (9): tutti al tavolo finale (resta il tavolo più pieno, gli altri si uniscono);
 * - oltre: tavoli da massimo `tableSize` (8), con al massimo 1 giocatore di differenza tra un tavolo e l'altro;
 * - se servono meno tavoli, si chiudono quelli con meno giocatori;
 * - dai tavoli in eccesso si sposta solo chi serve (scelto a caso), verso i tavoli in difetto;
 * - chi non ha ancora un posto (nuovi iscritti, rientri) viene seduto dove c'è spazio.
 * I nuovi spostamenti si aggiungono alla lista `moves` da mostrare ai giocatori.
 */
export function balanceTables(t: Tournament, rand = Math.random): Tournament {
  const active = t.entries.filter(isActive)
  // Senza un sorteggio iniziale non c'è niente da bilanciare
  if (!active.some((e) => e.table != null)) return t

  // Posti validi: chi ha un posto occupato due volte (es. eliminazione annullata) viene trattato come senza posto
  const taken = new Set<string>()
  const seated: Entry[] = []
  const unseated: Entry[] = []
  for (const e of active) {
    const key = `${e.table}-${e.seat}`
    if (e.table != null && e.seat != null && !taken.has(key)) {
      taken.add(key)
      seated.push(e)
    } else {
      unseated.push(e)
    }
  }

  const byTable = new Map<number, Entry[]>()
  for (const e of seated) byTable.set(e.table!, [...(byTable.get(e.table!) ?? []), e])

  const n = active.length
  const k = needed(t, n)
  const cap = k === 1 ? t.finalTableSize ?? 9 : t.tableSize ?? 8

  // Tavoli da tenere: i più pieni (a parità, il numero più basso); gli altri si chiudono
  const ordered = [...byTable.keys()].sort((a, b) => byTable.get(b)!.length - byTable.get(a)!.length || a - b)
  const kept = ordered.slice(0, k)
  const broken = ordered.slice(k)
  for (let num = 1; kept.length < k; num++) if (!byTable.has(num)) kept.push(num) // servono tavoli nuovi

  // Dimensioni obiettivo: i tavoli già più pieni ricevono il posto in più
  const base = Math.floor(n / k)
  const extra = n % k
  const keptOrdered = [...kept].sort((a, b) => (byTable.get(b)?.length ?? 0) - (byTable.get(a)?.length ?? 0) || a - b)
  const target = new Map<number, number>()
  keptOrdered.forEach((num, i) => target.set(num, base + (i < extra ? 1 : 0)))

  // Chi deve muoversi
  const movers: Entry[] = [...unseated]
  for (const num of broken) movers.push(...shuffle(byTable.get(num)!, rand))
  // Chi è già stato spostato di recente (spostamento non ancora segnato come fatto) ha la precedenza a restare
  const recentlyMoved = new Set((t.moves ?? []).map((m) => m.playerId))
  for (const num of kept) {
    const players = byTable.get(num) ?? []
    const surplus = players.length - target.get(num)!
    if (surplus > 0) {
      const candidates = shuffle(players, rand).sort(
        (a, b) => Number(recentlyMoved.has(a.playerId)) - Number(recentlyMoved.has(b.playerId)),
      )
      movers.push(...candidates.slice(0, surplus))
    }
  }
  if (movers.length === 0) return t

  // Posti liberi e destinazioni
  const moving = new Set(movers.map((e) => e.playerId))
  const size = new Map<number, number>()
  const seatsUsed = new Map<number, Set<number>>()
  for (const num of kept) {
    const stay = (byTable.get(num) ?? []).filter((e) => !moving.has(e.playerId))
    size.set(num, stay.length)
    seatsUsed.set(num, new Set(stay.map((e) => e.seat!)))
  }

  const moves: Move[] = []
  const newSeat = new Map<string, { table: number; seat: number }>()
  for (const e of movers) {
    // Il tavolo con più posti da riempire (a parità, numero più basso)
    const dest = [...kept].sort(
      (a, b) => target.get(b)! - size.get(b)! - (target.get(a)! - size.get(a)!) || a - b,
    )[0]
    const used = seatsUsed.get(dest)!
    let seat = 1
    while (used.has(seat) && seat < cap) seat++
    while (used.has(seat)) seat++ // non dovrebbe succedere, ma mai due giocatori sullo stesso posto
    used.add(seat)
    size.set(dest, size.get(dest)! + 1)
    newSeat.set(e.playerId, { table: dest, seat })
    moves.push({ playerId: e.playerId, name: e.name, from: e.table ?? null, to: dest, seat, at: Date.now() })
  }

  return {
    ...t,
    moves: mergeMoves(t.moves ?? [], moves),
    entries: t.entries.map((e) => {
      const s = newSeat.get(e.playerId)
      return s ? { ...e, ...s } : e
    }),
  }
}

/**
 * Unisce i nuovi spostamenti a quelli non ancora eseguiti: se un giocatore viene spostato
 * di nuovo resta una sola riga (dal tavolo di partenza a quello finale), e se torna al
 * tavolo da cui era partito la riga sparisce.
 */
function mergeMoves(pending: Move[], next: Move[]): Move[] {
  const result = [...pending]
  for (const m of next) {
    const i = result.findIndex((p) => p.playerId === m.playerId)
    if (i < 0) {
      result.push(m)
      continue
    }
    const from = result[i].from
    result.splice(i, 1)
    if (from !== m.to) result.push({ ...m, from })
  }
  return result
}

const freeSeat = (used: Set<number>) => {
  let seat = 1
  while (used.has(seat)) seat++
  return seat
}

function seatsAt(t: Tournament, table: number, except?: string): Set<number> {
  return new Set(
    t.entries
      .filter((e) => isActive(e) && e.table === table && e.seat != null && e.playerId !== except)
      .map((e) => e.seat!),
  )
}

/** Posti liberi di un tavolo (per scegliere dove spostare un giocatore). */
export function freeSeats(t: Tournament, table: number, except?: string): number[] {
  const used = seatsAt(t, table, except)
  return Array.from({ length: MAX_SEATS }, (_, i) => i + 1).filter((s) => !used.has(s))
}

/** Numeri dei tavoli in uso. */
export function tableNumbers(t: Tournament): number[] {
  return [...new Set(t.entries.filter(isActive).map((e) => e.table).filter((x): x is number => x != null))].sort((a, b) => a - b)
}

/**
 * Sposta un giocatore a mano su un tavolo (e posto, se indicato; altrimenti il primo libero).
 * Se il posto è occupato, i due giocatori si scambiano di posto.
 * La prima assegnazione di un giocatore senza posto non finisce nella lista degli spostamenti.
 */
export function movePlayer(t: Tournament, playerId: string, table: number, seat?: number): Tournament {
  const e = t.entries.find((x) => x.playerId === playerId)
  if (!e) return t
  const dest = seat ?? freeSeat(seatsAt(t, table, playerId))
  if (e.table === table && e.seat === dest) return t
  const other = t.entries.find((x) => isActive(x) && x.playerId !== playerId && x.table === table && x.seat === dest)
  const now = Date.now()
  const moves: Move[] = []
  if (e.table != null && e.table !== table) moves.push({ playerId, name: e.name, from: e.table, to: table, seat: dest, at: now })
  if (other && e.table != null && other.table !== e.table) {
    moves.push({ playerId: other.playerId, name: other.name, from: other.table!, to: e.table, seat: e.seat!, at: now })
  }
  return {
    ...t,
    moves: mergeMoves(t.moves ?? [], moves),
    entries: t.entries.map((x) => {
      if (x.playerId === playerId) return { ...x, table, seat: dest }
      if (other && x.playerId === other.playerId) return { ...x, table: e.table, seat: e.seat }
      return x
    }),
  }
}

/**
 * Fa sedere un giocatore senza posto (es. ritardatario) al tavolo con meno giocatori,
 * o su un nuovo tavolo se sono tutti pieni. Se nessuno è ancora seduto non fa nulla.
 */
export function seatPlayer(t: Tournament, playerId: string): Tournament {
  const tables = tableNumbers(t)
  if (tables.length === 0) return t
  const count = (n: number) => seatsAt(t, n, playerId).size
  const cap = tables.length === 1 ? t.finalTableSize ?? 9 : t.tableSize ?? 8
  const best = [...tables].sort((a, b) => count(a) - count(b) || a - b)[0]
  const table = count(best) < cap ? best : Math.max(...tables) + 1
  const seat = freeSeat(seatsAt(t, table, playerId))
  const e = t.entries.find((x) => x.playerId === playerId)!
  return {
    ...t,
    moves: mergeMoves(t.moves ?? [], [{ playerId, name: e.name, from: null, to: table, seat, at: Date.now() }]),
    entries: t.entries.map((x) => (x.playerId === playerId ? { ...x, table, seat } : x)),
  }
}

export function moveLabel(m: Move): string {
  if (m.from == null) return `${m.name} si siede al tavolo ${m.to} (posto ${m.seat})`
  return `${m.name} passa dal tavolo ${m.from} al tavolo ${m.to} (posto ${m.seat})`
}

/** Tavoli con i giocatori in gioco, in ordine di numero e di posto. */
export function tablesOf(t: Tournament): { table: number | null; players: Entry[] }[] {
  const groups = new Map<number | null, Entry[]>()
  for (const e of t.entries.filter(isActive)) {
    const key = e.table ?? null
    groups.set(key, [...(groups.get(key) ?? []), e])
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
    .map(([table, players]) => ({ table, players: players.sort((a, b) => (a.seat ?? 0) - (b.seat ?? 0)) }))
}
