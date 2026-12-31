import { useEffect, useRef, useState } from 'react'
import { beep, useNow, useSettings } from '../hooks'
import { onSoundChange, playSound, preloadSound, stopSound } from '../lib/sound'
import { formatMs, msToNextBreak, snapshot } from '../lib/clock'
import { moveLabel } from '../lib/tables'
import { ChipLegend } from './ChipLegend'
import { activeEntries, prizePool, standings, totalChips } from '../lib/tournament'
import type { Level, Tournament } from '../types'

const fmt = (n: number) => n.toLocaleString('it-IT')

function blindsLabel(l: Level | undefined) {
  if (!l) return '—'
  if (l.isBreak) return 'Pausa'
  return `${fmt(l.smallBlind)} / ${fmt(l.bigBlind)}`
}

export function ClockView({ t, big = false, sound = false }: { t: Tournament; big?: boolean; sound?: boolean }) {
  const now = useNow()
  const s = snapshot(t.levels, t.clock, now)
  const level = t.levels[s.levelIndex]
  const next = t.levels[s.levelIndex + 1]
  const toBreak = msToNextBreak(t.levels, s)
  const active = activeEntries(t).length
  const avg = active ? Math.round(totalChips(t) / active) : 0
  const playLevel = t.levels.slice(0, s.levelIndex + 1).filter((l) => !l.isBreak).length

  const { data: settings } = useSettings()
  const song = settings.levelSound
  const [playing, setPlaying] = useState(false)
  useEffect(() => onSoundChange(setPlaying), [])
  useEffect(() => {
    if (sound) preloadSound(song?.url)
  }, [sound, song?.url])

  // Suono a fine livello (canzone o bip) e bip nell'ultimo minuto
  const prev = useRef({ idx: s.levelIndex, warned: false, remaining: s.remainingMs })
  useEffect(() => {
    if (!sound) {
      prev.current = { idx: s.levelIndex, warned: false, remaining: s.remainingMs }
      return
    }
    if (prev.current.idx !== s.levelIndex) {
      // Solo quando il livello finisce da solo, non quando si cambia livello a mano
      const naturalEnd = prev.current.remaining <= 2000
      prev.current = { idx: s.levelIndex, warned: false, remaining: s.remainingMs }
      if (t.clock.running && naturalEnd) {
        if (song) void playSound(song.url, settings.levelSoundSeconds).catch(() => beep(3))
        else beep(3)
      }
    } else {
      prev.current.remaining = s.remainingMs
      if (t.clock.running && !prev.current.warned && s.remainingMs <= 60_000 && s.remainingMs > 59_000) {
        prev.current.warned = true
        beep(1)
      }
    }
  }, [s.levelIndex, s.remainingMs, sound, t.clock.running, song, settings.levelSoundSeconds])

  const urgent = t.clock.running && s.remainingMs <= 60_000

  if (t.status === 'finished') {
    const podium = standings(t).filter((r) => r.position != null && r.position <= 3).sort((a, b) => a.position! - b.position!)
    return (
      <div className={`clock ${big ? 'clock-big' : ''}`}>
        <div className="clock-level">Torneo concluso</div>
        <div className="clock-winner">🏆 {podium[0]?.entry.name}</div>
        {podium.map((r) => (
          <div key={r.entry.playerId} className="clock-next">{r.position}° {r.entry.name}{r.payout ? ` — € ${fmt(r.payout)}` : ''}</div>
        ))}
        <div className="clock-stats" style={{ gridTemplateColumns: "1fr 1fr" }}><div><span>Montepremi</span><b>€ {fmt(prizePool(t))}</b></div><div><span>Iscritti</span><b>{t.entries.length}</b></div></div>
      </div>
    )
  }

  return (
    <div className={`clock ${big ? 'clock-big' : ''} ${level?.isBreak ? 'clock-break' : ''}`}>
      <div className="clock-level">
        {level?.isBreak ? 'PAUSA' : `Livello ${playLevel}`}
        {!t.clock.running && <span className="tag">in pausa</span>}
      </div>
      <div className={`clock-time ${urgent ? 'urgent' : ''}`}>{formatMs(s.remainingMs)}</div>
      <div className="clock-blinds">{blindsLabel(level)}</div>
      {level && !level.isBreak && level.ante > 0 && <div className="clock-ante">Ante {fmt(level.ante)}</div>}
      <div className="clock-next">Prossimo: {next ? blindsLabel(next) + (next.ante ? ` (ante ${fmt(next.ante)})` : '') : 'fine struttura'}</div>
      <div className="clock-stats">
        <div><span>Giocatori</span><b>{active} / {t.entries.length}</b></div>
        <div><span>Stack medio</span><b>{fmt(avg)}</b></div>
        <div><span>Montepremi</span><b>€ {fmt(prizePool(t))}</b></div>
        <div><span>Prossima pausa</span><b>{toBreak == null ? '—' : formatMs(toBreak)}</b></div>
      </div>
      <ChipLegend chips={t.chips ?? []} />
      {playing && (
        <button className="stop-music" onClick={(e) => { e.stopPropagation(); stopSound() }}>⏹ Ferma la musica</button>
      )}
      {(t.moves?.length ?? 0) > 0 && (
        <div className="clock-moves">
          <b>Spostamenti:</b>
          {t.moves!.map((m, i) => <div key={`${m.playerId}-${m.at}-${i}`}>{moveLabel(m)}</div>)}
        </div>
      )}
    </div>
  )
}
