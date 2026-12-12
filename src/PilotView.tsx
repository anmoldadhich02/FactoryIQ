import { useRef, useState } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { defaultDesign, evaluatePilot, outcomes, powerPlan, type PilotDesign, type PilotOutcome } from './pilot';
import { downloadExecutiveReport } from './report';
import type { PlanningSnapshot } from './optimizer';
import { PilotInputs } from './PilotInputs';
import { Choices, Metric, Note, NumberInput, Tag, number, percent, rupees } from './ui';

const outcomeNames = ['Balanced improvement', 'Uncertain effect', 'Throughput uncertain', 'Throughput loss'] as const;
const inputs = [
  ['baseline', 'Control defect rate (%)', 100], ['treatment', 'Treatment defect rate (%)', 100],
  ['power', 'Statistical power (%)', 100], ['alpha', 'Two-sided significance (%)', 50],
  ['batchSize', 'Units per batch', undefined], ['icc', 'Within-batch correlation (ICC)', 1],
] as const;

export function Pilot({ pinned = null }: { pinned?: PlanningSnapshot | null }) {
  const results = useRef<HTMLElement>(null);
  const [design, setDesign] = useState<PilotDesign>(defaultDesign);
  const [outcomeName, setOutcomeName] = useState<typeof outcomeNames[number]>(outcomeNames[0]);
  const plan = powerPlan(design);
  const [edited, setEdited] = useState<PilotOutcome | null>(null);
  const outcome = edited ?? outcomes[outcomeName];
  const { decision, reason, stats, throughput, totalThroughput, coverage, net, gross, gates } = evaluatePilot(outcome);
  const tone = { SCALE: 'green', RETEST: 'amber', STOP: 'red' } as const;
  return <>
    <section className="panel">
      <div className="panel-head"><div><h2>Test setup verification on Complex batches</h2><p>Line 2 · Randomized matched-batch pilot proposal</p></div><button type="button" className="secondary" onClick={() => results.current?.focus()}>Jump to evaluation</button></div>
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
    <section className="panel" ref={results} tabIndex={-1}>
      <div className="panel-head"><div><h2>Evaluate illustrative outcomes</h2><p>Each preset starts with 91 matched pairs. Sizing assumptions and illustrative outcome edits are separate.</p></div><Tag tone="amber">Simulated pilot</Tag></div>
      <Choices values={outcomeNames} current={outcomeName} onChange={value => { setOutcomeName(value); setEdited(null); }} label="Illustrative pilot outcome" />
      <div aria-live="polite">
        <div className={'decision decision-' + tone[decision]}><Tag tone={tone[decision]}>{decision}</Tag><strong>{reason}</strong></div>
        <div className="metrics compact">
          <Metric title="Paired defect improvement" value={stats ? stats.effect.toFixed(2) + ' pp' : '—'}
            detail={stats ? percent(stats.control, 2) + ' → ' + percent(stats.treatment, 2) + ' · 95% CI ' + stats.low.toFixed(2) + ' to ' + stats.high.toFixed(2) + ' pp' : 'Equal-size batches with full coverage required'} />
          {([
            ['Total output · trial / control', totalThroughput],
            ['Good output · trial / control', throughput],
          ] as const).map(([title, ratio]) => <Metric key={title} title={title} value={ratio ? ratio.estimate.toFixed(4) + '×' : '—'}
            detail={ratio ? '95% CI ' + ratio.low.toFixed(4) + '–' + ratio.high.toFixed(4) + ' · lower > 0.98' : 'Valid paired counts and scheduled time required'} />)}
          <Metric title="Projected monthly net" value={rupees(net)} detail={gross === null ? 'Complete outcomes and inputs required' : rupees(gross) + ' gross · eligible cohort only'} />
        </div>
        <dl className="facts pilot-checks">
          <div><dt>First-inspection coverage</dt><dd>{percent(coverage === null ? null : coverage * 100, 2)} <small>100% per batch required</small></dd></div>
          <div><dt>Assignment and batch records</dt><dd>{outcome.records}</dd></div>
          <div><dt>Safety</dt><dd>{outcome.safety}</dd></div>
          <div><dt>Critical defects and escapes</dt><dd>{outcome.severity}</dd></div>
        </dl>
      </div>
      <details open className="gate-ledger"><summary>Individual pilot gates</summary>
        <ul>{gates.map(gate => <li key={gate.label}>{gate.label} <Tag tone={gate.status === 'Pass' ? 'green' : gate.status === 'Fail' ? 'red' : 'amber'}>{gate.status}</Tag></li>)}</ul>
      </details>
      <PilotInputs key={outcomeName} outcome={outcome} onChange={setEdited} />
      {edited && <button className="secondary pilot-reset" onClick={() => setEdited(null)}>Restore preset values</button>}
      <details><summary>Decision rules and monitoring</summary><p>SCALE requires at least 91 complete equal-size pairs, 100% first-inspection coverage in each batch, a reduction of at least 2 points with a paired 95% interval above zero, positive projected net value and documented checks. Both paired 95% throughput lower bounds must exceed 0.98. Total counts all produced units. Good counts first-inspection passes. Both divide by scheduled time including setup and delays. We back-transform a paired log-ratio interval. Monthly value applies the defect point estimate to illustrative eligible volume and subtracts incremental cost. Factory owners must validate thresholds, coverage and sample requirements before launch.</p></details>
      {pinned && <p className="fine">Decision brief includes the pinned hypothetical portfolio. Pilot gates use the illustrative batch data.</p>}
      <div className="pilot-actions">
        <button type="button" className="secondary download-button" onClick={() => downloadExecutiveReport(outcomeName + (edited ? ' · edited' : ''), outcome, pinned)}>
          <Download size={15} aria-hidden="true" /> Download decision brief
        </button>
        <a href="#rollout" className="text-link">See the rollout plan <ArrowRight size={16} /></a>
      </div>
    </section>
  </>;
}
