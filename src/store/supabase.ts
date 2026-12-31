import { createClient } from '@supabase/supabase-js'
import type { Player, Settings, Tournament } from '../types'
import type { AuthUser, Store } from './store'

/**
 * Salvataggio condiviso su Supabase: storico comune e aggiornamenti
 * in tempo reale su tutti i dispositivi (timer, eliminazioni, ecc.).
 * Ogni torneo è salvato come un unico documento JSON.
 */
export function createSupabaseStore(url: string, key: string): Store {
  const sb = createClient(url, key)

  const check = <T,>(res: { data: T; error: { message: string; code?: string } | null }): T => {
    // 42501 = permesso negato dalle regole del database: serve il login da organizzatore
    if (res.error?.code === '42501') throw new Error('serve il login da organizzatore')
    if (res.error) throw new Error(res.error.message)
    return res.data
  }

  const toUser = (u: { email?: string } | null | undefined): AuthUser | null => (u ? { email: u.email ?? '' } : null)

  return {
    mode: 'cloud',
    auth: {
      required: true,
      async getUser() {
        const { data } = await sb.auth.getSession()
        return toUser(data.session?.user)
      },
      async signIn(email, password) {
        const { error } = await sb.auth.signInWithPassword({ email, password })
        if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email o password errate' : error.message)
      },
      async signOut() {
        await sb.auth.signOut()
      },
      onChange(cb) {
        const { data } = sb.auth.onAuthStateChange((_event, session) => cb(toUser(session?.user)))
        return () => data.subscription.unsubscribe()
      },
    },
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
      const rows = check(await sb.from('players').select('id, name, photo, active').order('name'))
      return (rows ?? []) as Player[]
    },
    async savePlayer(p) {
      check(await sb.from('players').upsert(p))
    },
    async uploadPhoto(playerId, image) {
      const path = `${playerId}-${Date.now()}.jpg`
      const up = await sb.storage.from('player-photos').upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000' })
      if (up.error) throw new Error(up.error.message.includes('row-level security') ? 'serve il login da organizzatore' : up.error.message)
      return sb.storage.from('player-photos').getPublicUrl(path).data.publicUrl
    },
    async uploadSound(file) {
      const ext = (file.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '')
      const path = `fine-livello-${Date.now()}.${ext}`
      const up = await sb.storage.from('sounds').upload(path, file, { contentType: file.type || 'audio/mpeg', cacheControl: '31536000' })
      if (up.error) throw new Error(up.error.message.includes('row-level security') ? 'serve il login da organizzatore' : up.error.message)
      return sb.storage.from('sounds').getPublicUrl(path).data.publicUrl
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
