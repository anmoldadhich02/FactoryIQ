import { lazy, Suspense, useState } from 'react';
import type { PlanningSnapshot } from './optimizer';
import { ArrowRight } from 'lucide-react';
import { caseFacts, lines } from './data';
import { presets, scenario, type Preset } from './calculations';
import { Choices, Metric, Note, NumberInput, Tag, number, percent, rupees } from './ui';

const BudgetOptimizer = lazy(() => import('./BudgetOptimizer').then(module => ({ default: module.BudgetOptimizer })));

const choices: Preset[] = ['Baseline', 'Line 2 at 3%', 'Line 2 at 3.5%', 'Four-line plan', 'Custom'];

export function Simulator({ onPin, pinned }: { onPin: (snapshot: PlanningSnapshot) => void; pinned: PlanningSnapshot | null }) {
  const [compare, setCompare] = useState(false);
  const [preset, setPreset] = useState<Preset>('Four-line plan');
  const [lineInputs, setLineInputs] = useState(presets['Four-line plan']);
  const [costPerFailure, setCostPerFailure] = useState(caseFacts.costPerFailure);
  const [monthlyCost, setMonthlyCost] = useState(0);
  const [setupCost, setSetupCost] = useState(0);
  const result = scenario({ lines: lineInputs, costPerFailure, monthlyCost, setupCost });

  function choose(next: Preset) {
    setPreset(next);
    if (next !== 'Custom') setLineInputs(presets[next]());
  }
  function edit(index: number, field: 'units' | 'rate', value: number) {
    setPreset('Custom');
    setLineInputs(previous => previous.map((line, i) => i === index ? { ...line, [field]: value } : line));
  }

  if (compare) return <>
    <button type="button" className="secondary view-toggle" onClick={() => { setCompare(false); requestAnimationFrame(() => document.getElementById('compare-budgets')?.focus()); }}>Back to scenario presets</button>
    <Suspense fallback={<p role="status">Loading portfolio comparison…</p>}><BudgetOptimizer onPin={onPin} pinned={pinned} /></Suspense>
  </>;
  return <>
    <section className="panel">
      <div className="panel-head"><div><h2>Intervention scenarios</h2><p>Compare against the case line summary of 4.492% at 100,000 units.</p></div><button type="button" className="primary" id="compare-budgets" onClick={() => setCompare(true)}>Compare budgets</button></div>
      <Choices values={choices} current={preset} onChange={choose} label="Scenario preset" />
      <div className="input-grid">
        {lineInputs.map((line, index) => <fieldset key={lines[index].id}><legend>{lines[index].id}</legend>
          <NumberInput label="Monthly units" value={line.units} step={1} max={1e9} onChange={value => edit(index, 'units', value)} />
          <NumberInput label="Defect rate (%)" value={line.rate} max={100} onChange={value => edit(index, 'rate', value)} />
        </fieldset>)}
      </div>
      <div className="form-row">
        <NumberInput label="Cost per failed unit (₹)" value={costPerFailure} max={1e12} onChange={setCostPerFailure} />
        <NumberInput label="Recurring intervention cost (₹/month)" value={monthlyCost} max={1e12} onChange={setMonthlyCost} />
        <NumberInput label="One-time setup cost (₹)" value={setupCost} max={1e12} onChange={setSetupCost} />
      </div>
    </section>
    <div aria-live="polite" className="view-stack">{!result ? <Note title="Check the inputs">Enter whole, nonnegative volumes, rates from 0 to 100, and nonnegative costs within the field limits.</Note>
      : result.rate === null ? <Note title="Enter production volume">A weighted defect rate and savings require at least one unit.</Note>
      : <>
        <div className="metrics">
          <Metric title="Weighted defect rate" value={percent(result.rate, 3)} detail={result.hitsTarget ? 'Meets the below-3% target' : 'Below-3% target unmet'} accent />
          <Metric title="Avoided failures" value={result.avoided === null ? '—' : number(result.avoided)} detail="Monthly · at 100,000 reference units" />
          <Metric title="Gross monthly savings" value={rupees(result.gross)} detail="Before intervention costs" />
          <Metric title="Net monthly savings" value={rupees(result.net)} detail="After recurring intervention cost" />
        </div>
        <section className="panel">
          <div className="panel-head"><div><h2>Throughput and financial assumptions</h2><p>Volume changes are shown independently of quality savings.</p></div><Tag tone={result.volumeChange < 0 ? 'amber' : 'blue'}>{result.volumeChange < 0 ? 'Lower volume' : 'Volume check'}</Tag></div>
          <dl className="facts"><div><dt>Scenario volume</dt><dd>{number(result.units)} units <small>({number(result.volumeChange)} vs. baseline)</small></dd></div>
          <div><dt>Scenario failures</dt><dd>{number(result.failures)} expected</dd></div>
          <div><dt>Year-one net value</dt><dd>{rupees(result.yearOneNet)}</dd></div>
          <div><dt>Year-one ROI</dt><dd>{percent(result.roi)}</dd></div>
          <div><dt>Payback</dt><dd>{result.payback === null ? '—' : number(result.payback) + ' months'}</dd></div></dl>
          <details><summary>How the simulator calculates value</summary><p>Weighted rate = expected failures ÷ scenario units. Apply that rate to the same 100,000-unit reference volume to calculate avoided failures and gross savings. Year-one net equals twelve months of recurring net savings minus setup cost. ROI divides that value by first-year intervention cost. Payback divides setup cost by positive monthly net savings. Volume changes can change the mix and require separate operational review.</p></details>
          <a href="#pilot" className="text-link">Plan the pilot <ArrowRight size={16} /></a>
        </section>
      </>}</div>
  </>;
}
