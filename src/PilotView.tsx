import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { defaultDesign, evaluatePilot, outcomes, powerPlan, type PilotDesign } from './pilot';
import { Choices, Metric, Note, NumberInput, Tag, number, percent, rupees } from './ui';

const outcomeNames = ['Balanced improvement', 'Uncertain effect', 'Throughput uncertain', 'Throughput loss'] as const;
const inputs = [
  ['baseline', 'Control defect rate (%)', 100], ['treatment', 'Treatment defect rate (%)', 100],
  ['power', 'Statistical power (%)', 100], ['alpha', 'Two-sided significance (%)', 50],
  ['batchSize', 'Units per batch', undefined], ['icc', 'Within-batch correlation (ICC)', 1],
] as const;

export function Pilot() {
  const [design, setDesign] = useState<PilotDesign>(defaultDesign);
  const [outcomeName, setOutcomeName] = useState<typeof outcomeNames[number]>(outcomeNames[0]);
  const plan = powerPlan(design);
  const outcome = outcomes[outcomeName];
  const { decision, reason, stats, throughput } = evaluatePilot(outcome);
  const tone = { SCALE: 'green', RETEST: 'amber', STOP: 'red' } as const;
  return <>
    <section className="panel">
      <div className="panel-head"><div><h2>Test setup verification on Complex batches</h2><p>Line 2 · Randomized matched-batch pilot proposal</p></div><Tag>Proposed protocol</Tag></div>
      <div className="protocol"><div><strong>Pair comparable batches</strong><p>Match on machine, supplier lot and shift when possible. Check whether a setup change carries over into later batches.</p></div>
      <div><strong>Randomize within each pair</strong><p>Assign one batch to standard procedures and the other to the additional setup checklist. Use the same final inspection.</p></div>
      <div><strong>Compare by assignment</strong><p>Use first-inspection failure and matched batch differences. Track throughput, severity, setup time and adherence.</p></div></div>
    </section>
    <section className="panel">
      <div className="panel-head"><div><h2>Size the pilot</h2><p>Equal-size cluster approximation · Line 2’s 7.2% is an illustrative planning baseline.</p></div>
        <button className="secondary" onClick={() => setDesign(defaultDesign)}>Reset inputs</button></div>
      <div className="form-row pilot-form">{inputs.map(([key, label, max]) => <NumberInput key={key} label={label}
        value={design[key]} max={max} step={key === 'batchSize' ? 1 : 'any'} onChange={value => setDesign(previous => ({ ...previous, [key]: value }))} />)}</div>
      <div aria-live="polite">{plan ? <dl className="facts result-strip">
        <div><dt>Design effect</dt><dd>{plan.effect.toFixed(2)}</dd></div>
        <div><dt>Batches per arm</dt><dd>{number(plan.perArm)}</dd></div>
        <div><dt>Total units</dt><dd>{number(plan.total)}</dd></div>
      </dl> : <Note title="Check the design inputs">Use 0 &lt; treatment &lt; control &lt; 100%, power above 50% and below 100%, significance between 0 and 50%, at least two whole units per batch, and ICC from 0 up to 1.</Note>}</div>
      <details><summary>Power calculation and limitations</summary><p>The two-proportion normal approximation is multiplied by 1 + (batch size − 1) × ICC, then rounded up to whole batches per arm. Before launch, verify the eligible cohort baseline, pair feasibility, batch sizes and ICC. Size the matched quality and throughput endpoints separately, take the larger requirement, and allow for loss of pairs.</p></details>
    </section>
    <section className="panel">
      <div className="panel-head"><div><h2>Evaluate illustrative outcomes</h2><p>Each fixture uses 91 complete pairs of 50-unit batches. Planner edits apply to sizing only.</p></div><Tag tone="amber">Simulated pilot</Tag></div>
      <Choices values={outcomeNames} current={outcomeName} onChange={setOutcomeName} label="Illustrative pilot outcome" />
      <div aria-live="polite">
        <div className="decision"><Tag tone={tone[decision]}>{decision}</Tag><strong>{reason}</strong></div>
        {stats && <div className="metrics compact">
          <Metric title="Control → treatment" value={percent(stats.control, 2) + ' → ' + percent(stats.treatment, 2)} detail={number(stats.unitsPerArm) + ' inspected per arm'} />
          <Metric title="Paired improvement" value={stats.effect.toFixed(2) + ' pp'} detail={'95% CI ' + stats.low.toFixed(2) + ' to ' + stats.high.toFixed(2) + ' pp'} />
          <Metric title="Good output ratio · trial / control" value={throughput ? throughput.estimate.toFixed(4) + '×' : '—'}
            detail={throughput ? '95% CI ' + throughput.low.toFixed(4) + '–' + throughput.high.toFixed(4) + ' · lower > 0.98 required' : 'Valid scheduled minutes and positive good output required'} />
          <Metric title="Monthly net value" value={rupees(outcome.monthlyNet)} detail="Illustrative financial input" />
        </div>}
      </div>
      <details><summary>Decision rules and monitoring</summary><p>SCALE requires an improvement of at least 2 percentage points with the paired 95% interval above zero, a throughput-ratio lower 95% confidence bound strictly above 0.98, positive net value, and passing quality and safety checks. STOP on harm, a throughput or guardrail breach, or nonpositive net value. RETEST when evidence is inconclusive or incomplete. Quality uses within-pair rate differences. Throughput uses paired log ratios of good units per scheduled hour, including setup and delays. Exponentiating the mean and its two-sided 95% interval returns the geometric mean ratio and bounds. Monitor inspection coverage, failure severity, downtime, setup time and checklist adherence. Factory owners must approve the thresholds before a real trial.</p></details>
      <a href="#rollout" className="text-link">See the rollout plan <ArrowRight size={16} /></a>
    </section>
  </>;
}
