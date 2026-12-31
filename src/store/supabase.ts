import { createClient } from '@supabase/supabase-js'
import type { Player, Settings, Tournament } from '../types'
import type { Store } from './store'

/**
 * Salvataggio condiviso su Supabase: storico comune e aggiornamenti
 * in tempo reale su tutti i dispositivi (timer, eliminazioni, ecc.).
 * Ogni torneo è salvato come un unico documento JSON.
 */
export function createSupabaseStore(url: string, key: string): Store {
  const sb = createClient(url, key)

  const check = <T,>(res: { data: T; error: { message: string } | null }): T => {
    if (res.error) throw new Error(res.error.message)
    return res.data
  }

  return {
    mode: 'cloud',
    async listTournaments() {
      const rows = check(await sb.from('tournaments').select('data').order('updated_at', { ascending: false }))
      return (rows ?? [])
        .map((r) => r.data as Tournament)
        .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt)
    },
    async getTournament(id) {
      const row = check(await sb.from('tournaments').select('data').eq('id', id).maybeSingle())
      return (row?.data as Tournament | undefined) ?? null
    },
    async saveTournament(t) {
      check(
        await sb
          .from('tournaments')
          .upsert({ id: t.id, data: t, updated_at: new Date(t.updatedAt).toISOString() }),
      )
    },
    async deleteTournament(id) {
      check(await sb.from('tournaments').delete().eq('id', id))
    },
    async listPlayers() {
      const rows = check(await sb.from('players').select('id, name').order('name'))
      return (rows ?? []) as Player[]
    },
    async savePlayer(p) {
      check(await sb.from('players').upsert(p))
    },
    async getSettings() {
      const res = await sb.from('settings').select('data').eq('id', 'default').maybeSingle()
      if (res.error) return null // tabella non ancora creata: si usano i valori predefiniti
      return (res.data?.data as Partial<Settings> | undefined) ?? null
    },
    async saveSettings(settings) {
      check(await sb.from('settings').upsert({ id: 'default', data: settings }))
    },
    subscribe(onChange) {
      const channel = sb
        .channel(`poker-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tournaments' }, onChange)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, onChange)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, onChange)
        .subscribe()
      return () => {
        void sb.removeChannel(channel)
      }
    },
  }
}
