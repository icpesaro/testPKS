import { useState } from 'react'
import { buildLevels, PRESETS } from '../lib/presets'
import type { TournamentConfig } from '../types'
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
          <h2>Struttura dei blind</h2>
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
