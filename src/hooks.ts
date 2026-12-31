import { useCallback, useEffect, useState } from 'react'
import { store, type AuthUser } from './store'
import { normalizeSettings } from './lib/settings'
import type { Player, Settings, Tournament } from './types'

/** Carica dei dati e li ricarica a ogni modifica (anche da altri dispositivi). */
function useLive<T>(load: () => Promise<T>, initial: T): { data: T; loading: boolean; error: string | null } {
  const [data, setData] = useState<T>(initial)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    const refresh = () =>
      load()
        .then((d) => alive && (setData(d), setError(null)))
        .catch((e: Error) => alive && setError(e.message))
        .finally(() => alive && setLoading(false))
    void refresh()
    const unsub = store.subscribe(() => void refresh())
    // ricarica anche quando il telefono torna in primo piano
    const onVisible = () => document.visibilityState === 'visible' && void refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      unsub()
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load])
  return { data, loading, error }
}

export function useTournaments() {
  return useLive(useCallback(() => store.listTournaments(), []), [] as Tournament[])
}

export function usePlayers() {
  return useLive(useCallback(() => store.listPlayers(), []), [] as Player[])
}

export function useSettings() {
  return useLive(useCallback(async () => normalizeSettings(await store.getSettings()), []), normalizeSettings(null) as Settings)
}

export function useTournament(id: string) {
  const live = useLive(useCallback(() => store.getTournament(id), [id]), null as Tournament | null)
  const [optimistic, setOptimistic] = useState<Tournament | null>(null)


  /**
   * Applica una modifica partendo dall'ultima versione salvata, così
   * due dispositivi che modificano lo stesso torneo non si sovrascrivono.
   */
  const update = useCallback(
    async (fn: (t: Tournament) => Tournament) => {
      const latest = (await store.getTournament(id)) ?? live.data
      if (!latest) return
      const next = { ...fn(latest), updatedAt: Date.now() }
      setOptimistic(next)
      await store.saveTournament(next)
    },
    [id, live.data],
  )

  // La copia ottimistica vale finché il database non restituisce una versione uguale o più recente
  const showOptimistic = optimistic && optimistic.id === id && (!live.data || optimistic.updatedAt > live.data.updatedAt)
  return { tournament: showOptimistic ? optimistic : live.data, loading: live.loading, error: live.error, update }
}

export function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

/** Impedisce allo schermo di spegnersi (utile per il timer su TV/telefono). */
export function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    const acquire = () =>
      navigator.wakeLock.request('screen').then((l) => (lock = l)).catch(() => {})
    void acquire()
    const onVisible = () => document.visibilityState === 'visible' && void acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      void lock?.release()
    }
  }, [enabled])
}

let audio: AudioContext | null = null
/** Avviso sonoro a cambio livello (serve un primo tocco sullo schermo per attivare l'audio). */
export function beep(times = 3) {
  try {
    audio ??= new AudioContext()
    for (let i = 0; i < times; i++) {
      const o = audio.createOscillator()
      const g = audio.createGain()
      o.frequency.value = 880
      o.connect(g).connect(audio.destination)
      const t0 = audio.currentTime + i * 0.35
      g.gain.setValueAtTime(0.25, t0)
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3)
      o.start(t0)
      o.stop(t0 + 0.3)
    }
  } catch {
    /* audio non disponibile */
  }
}

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

/** Organizzatore collegato. `canEdit` è true se ha fatto il login (o se il login non serve). */
export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(store.auth.required)
  useEffect(() => {
    let alive = true
    void store.auth.getUser().then((u) => alive && (setUser(u), setLoading(false)))
    const unsub = store.auth.onChange((u) => setUser(u))
    return () => {
      alive = false
      unsub()
    }
  }, [])
  return { user, loading, canEdit: !store.auth.required || user != null, required: store.auth.required }
}
