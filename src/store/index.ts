import { localStore } from './local'
import type { Store } from './store'
import { createSupabaseStore } from './supabase'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const store: Store = url && key ? createSupabaseStore(url, key) : localStore
export type { Store }
