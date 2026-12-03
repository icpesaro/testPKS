import type { ClockState, Level } from '../types'

export interface ClockSnapshot {
  levelIndex: number
  remainingMs: number
  elapsedInLevelMs: number
  /** true se è finito anche l'ultimo livello della struttura. */
  finished: boolean
}

export const initialClock: ClockState = {
  levelIndex: 0,
  running: false,
  startedAt: null,
  elapsedBefore: 0,
}

const levelMs = (l: Level) => l.minutes * 60_000

function elapsedSinceAnchor(c: ClockState, now: number): number {
  const running = c.running && c.startedAt != null ? now - c.startedAt : 0
  return c.elapsedBefore + Math.max(0, running)
}

/** Calcola livello corrente e tempo restante, passando da solo ai livelli successivi. */
export function snapshot(levels: Level[], c: ClockState, now: number): ClockSnapshot {
  if (levels.length === 0) {
    return { levelIndex: 0, remainingMs: 0, elapsedInLevelMs: 0, finished: true }
  }
  let idx = Math.min(Math.max(c.levelIndex, 0), levels.length - 1)
  let el = elapsedSinceAnchor(c, now)
  while (idx < levels.length) {
    const d = levelMs(levels[idx])
    if (el < d) return { levelIndex: idx, remainingMs: d - el, elapsedInLevelMs: el, finished: false }
    el -= d
    idx++
  }
  const last = levels.length - 1
  return { levelIndex: last, remainingMs: 0, elapsedInLevelMs: levelMs(levels[last]), finished: true }
}

export function startClock(c: ClockState, now: number): ClockState {
  if (c.running) return c
  return { ...c, running: true, startedAt: now }
}

export function pauseClock(levels: Level[], c: ClockState, now: number): ClockState {
  const s = snapshot(levels, c, now)
  return { levelIndex: s.levelIndex, running: false, startedAt: null, elapsedBefore: s.elapsedInLevelMs }
}

export function goToLevel(levels: Level[], c: ClockState, index: number, now: number): ClockState {
  const idx = Math.min(Math.max(index, 0), Math.max(levels.length - 1, 0))
  return { levelIndex: idx, running: c.running, startedAt: c.running ? now : null, elapsedBefore: 0 }
}

/** Aggiunge (o toglie, se negativo) tempo al livello corrente. */
export function addTime(levels: Level[], c: ClockState, deltaMs: number, now: number): ClockState {
  const s = snapshot(levels, c, now)
  const elapsed = Math.min(Math.max(s.elapsedInLevelMs - deltaMs, 0), levelMs(levels[s.levelIndex]))
  return { levelIndex: s.levelIndex, running: c.running, startedAt: c.running ? now : null, elapsedBefore: elapsed }
}

/** Millisecondi alla prossima pausa, o null se non ce ne sono più. */
export function msToNextBreak(levels: Level[], s: ClockSnapshot): number | null {
  if (levels[s.levelIndex]?.isBreak) return null
  let ms = s.remainingMs
  for (let i = s.levelIndex + 1; i < levels.length; i++) {
    if (levels[i].isBreak) return ms
    ms += levelMs(levels[i])
  }
  return null
}

export function formatMs(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const sec = total % 60
  const mm = String(m).padStart(h ? 2 : 1, '0')
  const ss = String(sec).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}
