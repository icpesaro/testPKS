import { useState } from 'react'
import { buildLevels, PRESETS } from '../lib/presets'
import type { Chip, TournamentConfig } from '../types'
import { ChipIcon } from './ChipLegend'
import { LevelsEditor } from './LevelsEditor'

type Props<T extends TournamentConfig> = {
  value: T
  onChange: (patch: Partial<TournamentConfig>) => void
  /** Mostra anche la struttura dei blind. */
  withLevels?: boolean
}

/** Campi di configurazione comuni a impostazioni generali, nuovo torneo e torneo in corso. */
export function ConfigForm<T extends TournamentConfig>({ value: c, onChange, withLevels = true }: Props<T>) {
  const [preset, setPreset] = useState<string | null>(null)

  const num = (k: keyof TournamentConfig) => ({
    inputMode: 'numeric' as const,
    value: String(c[k] ?? ''),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange({ [k]: Math.max(0, Number(e.target.value) || 0) }),
  })
  /** Campo facoltativo: vuoto = nessun limite. */
  const optional = (k: 'gufoMaxRound' | 'civettaMaxRound') => ({
    inputMode: 'numeric' as const,
    placeholder: 'sempre',
    value: c[k] == null ? '' : String(c[k]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ [k]: e.target.value.trim() === '' ? null : Math.max(1, Number(e.target.value) || 1) }),
  })

  const applyPreset = (id: string) => {
    setPreset(id)
    onChange({ levels: buildLevels(PRESETS.find((p) => p.id === id)!, c.startingStack) })
  }

  return (
    <>
      <h2>Quote per giocatore (€)</h2>
      <section className="form grid3">
        <label>Montepremi generale<input {...num('buyIn')} /></label>
        <label>Montepremi Gufo<input {...num('gufoFee')} /></label>
        <label>Montepremi Civetta<input {...num('civettaFee')} /></label>
        <span />
        <label>Gufo fino alla giornata<input {...optional('gufoMaxRound')} /></label>
        <label>Civetta fino alla giornata<input {...optional('civettaMaxRound')} /></label>
      </section>

      <h2>Detrazioni dal montepremi generale (€ totali)</h2>
      <section className="form">
        <label>Costi organizzazione<input {...num('orgCost')} /></label>
        <label>Costi per chi ospita<input {...num('hostCost')} /></label>
      </section>

      <h2>Fiches di partenza</h2>
      <section className="form">
        <label>Giocatori<input {...num('startingStack')} /></label>
        <label>Ritardatari<input {...num('lateStack')} /></label>
      </section>

      <h2>Colori delle fiches</h2>
      <ChipsEditor chips={c.chips ?? []} onChange={(chips) => onChange({ chips })} />

      <h2>Tavoli</h2>
      <section className="form grid3">
        <label>Max per tavolo<input {...num('tableSize')} /></label>
        <label>Tavolo finale<input {...num('finalTableSize')} /></label>
        <label className="check">
          <input type="checkbox" checked={c.autoBalance} onChange={(e) => onChange({ autoBalance: e.target.checked })} />
          Bilancia da solo dopo ogni eliminazione
        </label>
      </section>

      <details>
        <summary>Rebuy e add-on (facoltativi)</summary>
        <p className="muted small">Lascia 0 come costo se non sono previsti: i pulsanti non verranno mostrati.</p>
        <section className="form">
          <label>Costo rebuy (€)<input {...num('rebuyCost')} /></label>
          <label>Fiches rebuy<input {...num('rebuyStack')} /></label>
          <label>Costo add-on (€)<input {...num('addonCost')} /></label>
          <label>Fiches add-on<input {...num('addonStack')} /></label>
        </section>
      </details>

      {withLevels && (
        <>
          <h2>Struttura dei blind generica</h2>
          <p className="muted small">È la base di ogni nuovo torneo: viene copiata e, se serve, personalizzata nel torneo.</p>
          <div className="row wrap">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" className={preset === p.id ? 'primary' : ''} onClick={() => applyPreset(p.id)}>{p.label}</button>
            ))}
          </div>
          <p className="muted small">Le strutture già pronte si adattano alle fiches di partenza.</p>
          <LevelsEditor levels={c.levels} onChange={(levels) => onChange({ levels })} />
        </>
      )}
    </>
  )
}

function ChipsEditor({ chips, onChange }: { chips: Chip[]; onChange: (chips: Chip[]) => void }) {
  const set = (i: number, patch: Partial<Chip>) => onChange(chips.map((c, j) => (j === i ? { ...c, ...patch } : c)))
  return (
    <div className="chips-editor">
      {chips.map((c, i) => (
        <div key={i} className="row">
          <ChipIcon color={c.color} />
          <input type="color" value={c.color} title="Colore" onChange={(e) => set(i, { color: e.target.value })} />
          <input value={c.name} placeholder="Colore" onChange={(e) => set(i, { name: e.target.value })} />
          <input inputMode="numeric" value={c.value} placeholder="Valore" onChange={(e) => set(i, { value: Math.max(0, Number(e.target.value) || 0) })} />
          <button type="button" className="icon" title="Rimuovi" onClick={() => onChange(chips.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...chips, { name: '', color: '#888888', value: 0 }])}>+ Fiche</button>
    </div>
  )
}
