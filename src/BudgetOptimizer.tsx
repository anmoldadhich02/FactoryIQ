import { useEffect, useRef, useState } from 'react';
import { FactoryOverview } from './FactoryOverview';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { lineSummary } from './calculations';
import { optimize, optimizerDefaults, portfolioLabel, portfolioResult, type PlanningSnapshot, type Portfolio } from './optimizer';
import { Metric, Note, NumberInput, Tag, number, percent, rupees } from './ui';

const packageFields = [
  ['targetRate', 'Proposed rate (%)'], ['upfrontLakh', 'Investment (₹ lakh)'],
  ['monthlyLakh', 'Recurring (₹ lakh/month)'], ['throughput', 'Assumed throughput ratio'],
] as const;

function Strategy({ title, portfolio, adverse = false }: { title: string; portfolio?: Portfolio; adverse?: boolean }) {
  return <section className="portfolio-strategy"><h3>{title}</h3>
    {portfolio ? <><strong>{portfolioLabel(portfolio)}</strong><span>{percent(adverse ? portfolio.adverse.rate : portfolio.nominal.rate, adverse ? 5 : 3)} {adverse ? 'at minimum effectiveness' : 'nominal'} · {rupees(portfolio.nominal.upfront)} upfront</span>
      <span>{portfolio.inBudget ? 'Within current budget' : 'Above current budget'}</span></> : <span>No qualifying portfolio</span>}
  </section>;
}

const headroomUnits = (units: number) => {
  if (Math.abs(units) < 1e-7) return 'At the target boundary';
  return Math.abs(units).toLocaleString('en-IN', { maximumFractionDigits: 3 }) + ' expected failures ' + (units > 0 ? 'below' : 'above') + ' target';
};

export function BudgetOptimizer({ onPin, pinned }: { onPin: (snapshot: PlanningSnapshot) => void; pinned: PlanningSnapshot | null }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const [input, setInput] = useState(optimizerDefaults);
  const [effectiveness, setEffectiveness] = useState(100);
  const [selection, setSelection] = useState<number | null>(null);
  const [comparison, setComparison] = useState<number | null>(null);
  const result = optimize(input);
  const available = result?.portfolios.filter(item => item.throughputPassed && (item.id === 0 || item.nominal.net! > 0)) ?? [];
  const selected = available.find(item => item.id === selection) ?? result?.maximum ?? result?.closest;
  const alternative = available.find(item => item.id === comparison)
    ?? [result?.robust, result?.minimum, ...available.slice().reverse()].find(item => item && item.id !== selected?.id) ?? selected;
  const sensitivity = selected ? portfolioResult(input, selected.indices, effectiveness) : null;
  const select = (title: string, value: number | undefined, change: (id: number) => void) => <label className="field">
    <span>{title}</span><select value={value ?? ''} onChange={event => change(Number(event.currentTarget.value))}>
      {available.map(item => <option key={item.id} value={item.id}>{portfolioLabel(item)} · {rupees(item.nominal.upfront)}{item.inBudget ? '' : ' · above budget'}</option>)}
    </select></label>;

  return <div className="view-stack">
    <section className="panel optimizer-controls">
      <div className="panel-head"><div><h2 ref={heading} tabIndex={-1}>Which improvements fit the budget?</h2><p>16 portfolios across four lines at fixed case volumes.</p></div><Tag tone="amber">Hypothetical planning</Tag></div>
      <div className="form-row optimizer-inputs">
        <NumberInput label="Budget (₹ lakh)" value={input.budgetLakh} max={1e6} onChange={budgetLakh => setInput({ ...input, budgetLakh })} />
        <NumberInput label="Defect target (%)" value={input.target} max={100} onChange={target => setInput({ ...input, target })} />
        <NumberInput label="Minimum effectiveness (%)" value={input.minimumEffectiveness} max={100} onChange={minimumEffectiveness => setInput({ ...input, minimumEffectiveness })} />
        <NumberInput label="Planning throughput floor" value={input.throughputFloor} max={2} onChange={throughputFloor => setInput({ ...input, throughputFloor })} />
      </div>
      <details><summary>Edit four intervention packages</summary>
        <p>Target rates are editable case scenarios. Costs and throughput ratios are illustrative assumptions.</p>
        <div className="input-grid">{input.packages.map((item, index) => <fieldset key={index}><legend>{lineSummary[index].id}</legend>
          {packageFields.map(([key, label]) => <NumberInput key={key} label={label} value={item[key]}
            max={key === 'targetRate' ? lineSummary[index].rate : key === 'throughput' ? 2 : 1e6}
            onChange={value => setInput({ ...input, packages: input.packages.map((line, i) => i === index ? { ...line, [key]: value } : line) })} />)}
        </fieldset>)}</div>
      </details>
    </section>

    {!result || !selected || !sensitivity ? <Note title="Check the planning inputs">Enter numbers within each field’s limits. Proposed rates cannot exceed their published baselines.</Note> : <>
      <section className="panel" aria-live="polite">
        <div className="panel-head"><div><h2>{result.maximum ? 'Target qualifies at full effectiveness' : 'Target infeasible under these assumptions'}</h2>
          <p>{result.infeasibility ?? (result.robust ? 'A strategy also qualifies at the configured minimum effectiveness.' : 'No within-budget strategy qualifies at the configured minimum effectiveness.')}</p></div>
          <Tag tone={result.maximum ? 'green' : 'amber'}>{result.maximum ? 'Nominal result' : 'Constraint unmet'}</Tag></div>
        <div className="optimizer-headline">
          <div><small>Selected nominal rate</small><strong>{percent(selected.nominal.rate, 3)}</strong></div>
          <div><small>At {input.minimumEffectiveness}% effectiveness</small><strong>{percent(selected.adverse.rate, 5)}</strong></div>
          <div><small>Nominal headroom</small><strong>{selected.nominal.headroomPoints.toFixed(3)} pp</strong><span>{headroomUnits(selected.nominal.headroomUnits)}</span></div>
        </div>
        <div className="optimizer-strategies">
          <Strategy title="Minimum qualifying investment" portfolio={result.minimum} />
          <Strategy title="Maximum monthly net within budget" portfolio={result.maximum} />
          <Strategy title="Greatest adverse-case headroom" portfolio={result.robust} adverse />
        </div>
        {!result.maximum && result.closest && <p className="fine">Closest within budget: {portfolioLabel(result.closest)}, {percent(result.closest.nominal.rate, 3)} projected defects.</p>}
      </section>

      <section className="panel">
        <div className="panel-head"><div><h2>Compare portfolios and stress-test the selection</h2><p>Vary realized defect reduction. Volume and costs stay fixed.</p></div><Tag tone="amber">Deterministic sensitivity</Tag></div>
        <div className="split even">
          {select('Portfolio to stress-test', selected.id, setSelection)}
          {select('Comparison portfolio', alternative?.id, setComparison)}
        </div>
        <div className="table-scroll"><table><thead><tr><th scope="col">Monthly planning measure</th><th scope="col">{portfolioLabel(selected)}</th><th scope="col">{alternative ? portfolioLabel(alternative) : '—'}</th></tr></thead>
          <tbody>{([
            ['Nominal defect rate', (item: Portfolio) => percent(item.nominal.rate, 3)],
            ['Rate at ' + input.minimumEffectiveness + '% effectiveness', (item: Portfolio) => percent(item.adverse.rate, 5)],
            ['Gross economic value', (item: Portfolio) => rupees(item.nominal.gross)],
            ['Scenario net value', (item: Portfolio) => rupees(item.nominal.net)],
            ['Upfront investment', (item: Portfolio) => rupees(item.nominal.upfront)],
            ['Simple payback', (item: Portfolio) => item.nominal.payback === null ? 'Unavailable' : number(item.nominal.payback) + ' months'],
          ] as const).map(([label, display]) => <tr key={label}><th scope="row">{label}</th><td>{display(selected)}</td><td>{alternative ? display(alternative) : '—'}</td></tr>)}</tbody></table></div>
        <label className="mix-slider sensitivity-slider"><span>Realized effectiveness <output>{effectiveness}%</output></span>
          <input type="range" min={0} max={100} value={effectiveness} onChange={event => setEffectiveness(event.currentTarget.valueAsNumber)} /></label>
        <div className="metrics compact" aria-live="polite">
          <Metric title="Stress-tested rate" value={percent(sensitivity.rate, 5)} detail={sensitivity.headroomUnits > 1e-7 ? 'Below defect target' : 'Defect target unmet'} accent />
          <Metric title="Defect headroom" value={sensitivity.headroomPoints.toFixed(5) + ' pp'} detail={headroomUnits(sensitivity.headroomUnits)} />
          <Metric title="Scenario net per month" value={rupees(sensitivity.net)} detail={rupees(sensitivity.gross) + ' gross economic value'} />
          <Metric title="Expected failures" value={number(sensitivity.failures)} detail="At 100,000 monthly units" />
        </div>
        <p className="fine">{selected.inBudget ? '' : 'This portfolio exceeds the current budget. '}{selected.effectivenessToTie === null ? 'The baseline is already below this target.'
          : selected.effectivenessToTie >= 100 ? 'The selected portfolio cannot finish strictly below this target at up to 100% effectiveness.'
          : 'Effectiveness must exceed ' + selected.effectivenessToTie.toFixed(4) + '% to finish strictly below the target.'} Actual realized cash savings are unavailable.</p>
        <div className="pilot-actions">
          <button type="button" className="primary" onClick={() => onPin({ input, portfolio: selected, effectiveness, sensitivity })}>Include in decision brief</button>
          <a href="#pilot" className="text-link">Pilot and decision brief</a><a href="#ml" className="text-link">Model Lab</a>
        </div>
        {pinned && <p role="status" className="fine">Brief snapshot saved for {portfolioLabel(pinned.portfolio)} at {pinned.effectiveness}% effectiveness.</p>}
      </section>

      <section className="panel">
        <div className="panel-head"><div><h2>Budget versus achievable defect rate</h2><p>Lowest projected rate at each spend, after the assumed throughput and net-value screens.</p></div></div>
        <div className="frontier-chart" aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><LineChart data={result.frontier} margin={{ left: -8, right: 25, top: 9, bottom: 6 }}>
          <CartesianGrid vertical={false} stroke="#dce6ef" />
          <XAxis type="number" domain={[0, 'dataMax']} allowDataOverflow dataKey="budgetLakh" unit="L" tick={{ fill: '#304b66', fontSize: 12 }} />
          <YAxis domain={[Math.min(input.target, ...result.frontier.map(point => point.nominal)), Math.max(input.target, 4.492)]} tickFormatter={value => percent(Number(value))} tick={{ fill: '#304b66', fontSize: 12 }} />
          <ReferenceLine y={input.target} stroke="#92501f" strokeDasharray="4 4" />
          <Tooltip labelFormatter={value => 'Budget ₹' + value + ' lakh'} formatter={(value: number) => percent(value, 5)} />
          <Line type="stepAfter" dataKey="nominal" name="Full effectiveness" stroke="#285785" strokeWidth={3} isAnimationActive={false} />
          <Line type="stepAfter" dataKey="adverse" name="Minimum effectiveness" stroke="#a15b23" strokeWidth={3} strokeDasharray="5 3" isAnimationActive={false} />
        </LineChart></ResponsiveContainer></div>
        <div className="frontier-key"><span>━ Full effectiveness</span><span>┄ Minimum effectiveness</span><span>Target {percent(input.target, 3)}</span></div>
        <details><summary>Read frontier values</summary><div className="table-scroll"><table><thead><tr><th scope="col">Budget</th><th scope="col">Nominal</th><th scope="col">Adverse case</th></tr></thead>
          <tbody>{result.frontier.map(point => <tr key={point.budgetLakh}><th scope="row">₹{number(point.budgetLakh)} lakh</th><td>{percent(point.nominal, 5)}</td><td>{percent(point.adverse, 5)}</td></tr>)}</tbody></table></div></details>
      </section>
      <FactoryOverview lines={sensitivity.modeledLines} />
    </>}
  </div>;
}
