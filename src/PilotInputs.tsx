import { useState } from 'react';
import type { Batch, Check, PilotOutcome } from './pilot';
import { NumberInput } from './ui';

const counts = [
  ['produced', 'Produced units'], ['inspected', 'First inspections'],
  ['failures', 'Failed first inspections'], ['scheduledMinutes', 'Scheduled minutes'],
] as const;

export function PilotInputs({ outcome, onChange }: { outcome: PilotOutcome; onChange: (outcome: PilotOutcome) => void }) {
  const [selected, setSelected] = useState(0);
  const pair = outcome.pairs[selected];
  const edit = (arm: 'control' | 'treatment', field: keyof Batch, value: number) =>
    onChange({ ...outcome, pairs: outcome.pairs.map((current, index) => index === selected
      ? { ...current, [arm]: { ...current[arm], [field]: value } } : current) });

  return <details className="pilot-editor">
    <summary>Edit illustrative batches, checks and costs</summary>
    <label className="field pair-picker"><span>Matched pair</span><select value={selected} onChange={event => setSelected(Number(event.currentTarget.value))}>
      {outcome.pairs.map((_, index) => <option key={index} value={index}>Pair {index + 1} of {outcome.pairs.length}</option>)}
    </select></label>
    <div className="split even">
      {pair && (['control', 'treatment'] as const).map(arm => <fieldset key={arm}><legend>{arm === 'control' ? 'Control batch' : 'Treatment batch'}</legend>
        {counts.map(([field, label]) => <NumberInput key={field} label={label} value={pair[arm][field]}
          step={field === 'scheduledMinutes' ? 'any' : 1} onChange={value => edit(arm, field, value)} />)}
      </fieldset>)}
    </div>
    <div className="form-row">
      {([
        ['records', 'Assignment and records reconciled'],
        ['safety', 'Safety review'],
        ['severity', 'Critical defects and escapes'],
      ] as const).map(([field, label]) => <label key={field} className="field"><span>{label}</span>
        <select value={outcome[field]} onChange={event => onChange({ ...outcome, [field]: event.currentTarget.value as Check })}>
          <option value="pass">Confirmed pass</option><option value="pending">Pending review</option><option value="fail">Failed</option>
        </select></label>)}
    </div>
    <div className="form-row">
      {([
        ['eligibleUnits', 'Eligible monthly units'],
        ['valuePerAvoided', 'Value per avoided failure (₹)'],
        ['monthlyCost', 'Incremental monthly cost (₹)'],
      ] as const).map(([field, label]) => <NumberInput key={field} label={label} value={outcome.finance[field]}
        step={field === 'eligibleUnits' ? 1 : 'any'} onChange={value => onChange({ ...outcome, finance: { ...outcome.finance, [field]: value } })} />)}
    </div>
  </details>;
}
