import type { Player, Tournament } from '../types'
import type { Store } from './store'

const T_KEY = 'poker.tournaments'
const P_KEY = 'poker.players'
const EVENT = 'poker-store-change'

function read<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]') as T[]
  } catch {
    return []
  }
}

function write<T>(key: string, value: T[]) {
  localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new Event(EVENT))
}

/** Salvataggio nel browser: funziona senza configurazione, ma solo su questo dispositivo. */
export const localStore: Store = {
  mode: 'local',
  async listTournaments() {
    return read<Tournament>(T_KEY).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt)
  },
  async getTournament(id) {
    return read<Tournament>(T_KEY).find((t) => t.id === id) ?? null
  },
  async saveTournament(t) {
    write(T_KEY, [...read<Tournament>(T_KEY).filter((x) => x.id !== t.id), t])
  },
  async deleteTournament(id) {
    write(T_KEY, read<Tournament>(T_KEY).filter((x) => x.id !== id))
  },
  async listPlayers() {
    return read<Player>(P_KEY).sort((a, b) => a.name.localeCompare(b.name))
  },
  async savePlayer(p) {
    write(P_KEY, [...read<Player>(P_KEY).filter((x) => x.id !== p.id), p])
  },
  subscribe(onChange) {
    const onStorage = (e: StorageEvent) => {
      if (e.key === T_KEY || e.key === P_KEY) onChange()
    }
    window.addEventListener(EVENT, onChange)
    window.addEventListener('storage', onStorage) // altre schede dello stesso browser
    return () => {
      window.removeEventListener(EVENT, onChange)
      window.removeEventListener('storage', onStorage)
    }
  },
}
