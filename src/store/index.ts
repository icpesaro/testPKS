import { normalizeTournament } from '../lib/settings'
import { localStore } from './local'
import type { Store } from './store'
import { createSupabaseStore } from './supabase'

// Accetta anche l'indirizzo copiato con /rest/v1/ in fondo
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const raw: Store = url && key ? createSupabaseStore(url, key) : localStore

/** Ogni torneo letto viene completato con i campi aggiunti nelle versioni successive dell'app. */
export const store: Store = {
  ...raw,
  mode: raw.mode,
  listTournaments: async () => (await raw.listTournaments()).map(normalizeTournament),
  getTournament: async (id) => {
    const t = await raw.getTournament(id)
    return t ? normalizeTournament(t) : null
  },
}
export type { Store }
export type { AuthUser } from './store'
