import { useState } from 'react'
import type { Level } from '../types'
import { sameLevels } from '../lib/presets'
import { LevelsEditor } from './LevelsEditor'

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

function summary(levels: Level[]): string {
  const play = levels.filter((l) => !l.isBreak)
  const breaks = levels.length - play.length
  const minutes = new Set(play.map((l) => l.minutes))
  const first = play[0]
  return [
    `${play.length} livelli${breaks ? ` e ${breaks} pause` : ''}`,
    minutes.size === 1 ? `${[...minutes][0]} minuti ciascuno` : 'durate diverse',
    first ? `si parte da ${fmt(first.smallBlind)}/${fmt(first.bigBlind)}` : '',
  ].filter(Boolean).join(' · ')
}

/**
 * Struttura dei blind di un torneo: copiata da quella generica della configurazione
 * generale, personalizzabile solo per questo torneo se serve.
 */
export function StructureSection({
  levels,
  base,
  onChange,
  currentIndex,
  readOnly = false,
}: {
  levels: Level[]
  /** Struttura generica della configurazione generale. */
  base: Level[]
  onChange: (levels: Level[]) => void
  currentIndex?: number
  readOnly?: boolean
}) {
  const custom = !sameLevels(levels, base)
  const [editing, setEditing] = useState(custom)

  return (
    <section className="structure">
      <div className={`structure-status ${custom ? 'custom' : ''}`}>
        <div>
          <b>{custom ? '✏️ Personalizzata per questo torneo' : '📋 Copiata dalla configurazione generale'}</b>
          <div className="muted small">{summary(levels)}</div>
        </div>
        {!readOnly && <div className="row wrap">
          {!editing && <button type="button" onClick={() => setEditing(true)}>Personalizza</button>}
          {custom && (
            <button type="button" onClick={() => { onChange(structuredClone(base)); setEditing(false) }}>
              Ripristina quella generale
            </button>
          )}
        </div>}
      </div>
      {editing && !readOnly ? (
        <>
          <p className="muted small">Le modifiche valgono solo per questo torneo: la struttura generica non cambia.</p>
          <LevelsEditor levels={levels} onChange={onChange} currentIndex={currentIndex} />
        </>
      ) : (
        <LevelsPreview levels={levels} currentIndex={currentIndex} />
      )}
    </section>
  )
}

/** Elenco compatto, in sola lettura. */
function LevelsPreview({ levels, currentIndex }: { levels: Level[]; currentIndex?: number }) {
  const rows = levels.map((l, i) => ({ l, i, num: l.isBreak ? null : levels.slice(0, i + 1).filter((x) => !x.isBreak).length }))
  return (
    <ol className="levels-preview">
      {rows.map(({ l, i, num }) => (
        <li key={i} className={`${l.isBreak ? 'break-row' : ''} ${i === currentIndex ? 'current-row' : ''}`}>
          <span>{l.isBreak ? '☕' : num}</span>
          <span>{l.isBreak ? 'Pausa' : `${fmt(l.smallBlind)} / ${fmt(l.bigBlind)}${l.ante ? ` · ante ${fmt(l.ante)}` : ''}`}</span>
          <span className="muted">{l.minutes}′</span>
        </li>
      ))}
    </ol>
  )
}
