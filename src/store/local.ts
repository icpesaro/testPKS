import type { Player, Settings, Tournament } from '../types'
import type { Store } from './store'

const T_KEY = 'poker.tournaments'
const P_KEY = 'poker.players'
const S_KEY = 'poker.settings'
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
  async uploadPhoto(_playerId, image) {
    // In modalità locale la foto resta incorporata nel giocatore
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.onerror = () => reject(r.error)
      r.readAsDataURL(image)
    })
  },
  async uploadSound(file) {
    if (file.size > 3_000_000) throw new Error('in modalità locale il file deve essere sotto i 3 MB')
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.onerror = () => reject(r.error)
      r.readAsDataURL(file)
    })
  },
  async getSettings() {
    try {
      return JSON.parse(localStorage.getItem(S_KEY) ?? 'null') as Partial<Settings> | null
    } catch {
      return null
    }
  },
  async saveSettings(settings) {
    localStorage.setItem(S_KEY, JSON.stringify(settings))
    window.dispatchEvent(new Event(EVENT))
  },
  auth: {
    required: false,
    getUser: async () => null,
    signIn: async () => {},
    signOut: async () => {},
    onChange: () => () => {},
  },
  subscribe(onChange) {
    const onStorage = (e: StorageEvent) => {
      if (e.key === T_KEY || e.key === P_KEY || e.key === S_KEY) onChange()
    }
    window.addEventListener(EVENT, onChange)
    window.addEventListener('storage', onStorage) // altre schede dello stesso browser
    return () => {
      window.removeEventListener(EVENT, onChange)
      window.removeEventListener('storage', onStorage)
    }
  },
}
