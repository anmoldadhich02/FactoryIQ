import { useState } from 'react';
import { ArrowDownRight, ArrowRight, Info } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { caseDataset, caseFacts, products, syntheticDataset } from './data';
import { educationalComparison, expectedFailures, lineFailures, lineSummary, sharedProductMix, sources } from './calculations';
import { Choices, Metric, Note, Tag, number, percent, rupees } from './ui';

export function Baseline() {
  const pareto = [...lineSummary].sort((a, b) => b.failures - a.failures);
  const atGoalCost = expectedFailures(caseFacts.units, caseFacts.target) * caseFacts.costPerFailure;
  return <>
    <div className="metrics">
      <Metric title="Monthly production" value={number(caseFacts.units)} detail="Units across four lines" />
      <Metric title="Reported defect rate" value={percent(caseFacts.managementRate)} detail="Management estimate" />
      <Metric title="Monthly defect cost" value={rupees(sources[0].cost)} detail="₹2,000 per failed unit" accent />
      <Metric title="Savings at exactly 3%" value={rupees(sources[0].cost - atGoalCost)} detail="Monthly gross · fixed volume" />
    </div>
    <div className="split">
      <section className="panel">
        <div className="panel-head"><div><h2>Where failures concentrate</h2><p>Monthly failures implied by each line’s reported rate</p></div><Tag>Line summary</Tag></div>
        <div className="chart" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={pareto} margin={{ top: 24, right: 12, left: -9, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e7edf4" />
            <XAxis dataKey="id" axisLine={false} tickLine={false} tick={{ fill: '#526279', fontSize: 12 }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#526279', fontSize: 12 }} tickFormatter={number} />
            <Tooltip cursor={{ fill: '#eef3f9' }} formatter={(value: number) => [number(value), 'Implied failures']} />
            <Bar dataKey="failures" maxBarSize={62} radius={[5, 5, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="failures" position="top" fill="#263d55" fontSize={12} formatter={(value: unknown) => number(Number(value))} />
              {pareto.map(row => <Cell key={row.id} fill={row.id === 'Line 2' ? '#c47c2c' : '#315d85'} />)}
            </Bar>
          </BarChart></ResponsiveContainer>
        </div>
        <p className="sr-only">{pareto.map(line => line.id + ': ' + number(line.failures)).join(', ')}</p>
        <div className="callout"><ArrowDownRight size={19} /><span>Line 2 accounts for <b>{percent(1728 / lineFailures * 100)}</b> of line-derived failures.</span><a href="#investigate">Investigate <ArrowRight size={15} /></a></div>
      </section>
      <section className="panel target-panel">
        <div className="panel-head"><div><h2>One-year target</h2><p>Final inspection failure rate</p></div><Tag tone="green">Quality goal</Tag></div>
        <strong className="target-value">&lt; 3<span>%</span></strong>
        <p>At the 3% reference point, the estimated cost falls to <strong>{rupees(atGoalCost)}</strong> per month.</p>
        <hr />
        <p>Protect production throughput as quality improves.</p>
        <a className="text-link" href="#simulate">Compare scenarios <ArrowRight size={16} /></a>
      </section>
    </div>
    <section className="panel">
      <div className="panel-head"><div><h2>Reconcile the baseline</h2><p>Three calculations from the original case study</p></div><Tag tone="amber">Discrepancy</Tag></div>
      <div className="table-scroll"><table><thead><tr><th scope="col">Source</th><th scope="col">Implied failures</th><th scope="col">Defect rate</th><th scope="col">Monthly cost</th><th scope="col">vs. estimate</th></tr></thead>
        <tbody>{sources.map(source => <tr key={source.label}><th scope="row">{source.label}</th><td>{number(source.failures)}</td><td>{percent(source.rate, 3)}</td><td>{rupees(source.cost)}</td><td>{source.difference === 0 ? 'Reference' : number(source.difference)}</td></tr>)}</tbody>
      </table></div>
      <details><summary>Sources and calculation notes</summary><p>{caseDataset.provenance}. Multiply volume by each reported failure rate, then sum within the table. Cost equals failures × ₹2,000. Rounding, reporting windows and inspection coverage need verification. The simulator uses the line-based total.</p></details>
    </section>
  </>;
}

const comparisons = ['Aggregate', 'Standard', 'Complex', 'Shared mix'] as const;

export function Investigation() {
  const [group, setGroup] = useState<typeof comparisons[number]>('Aggregate');
  const [complexShare, setComplexShare] = useState(50);
  const shared = group === 'Shared mix';
  const compared = educationalComparison(shared ? 'Aggregate' : group);
  const standardized = sharedProductMix(complexShare);
  return <>
    <div className="metrics">
      <Metric title="Line 2 defect rate" value="7.2%" detail="Highest reported line rate" accent />
      <Metric title="Line 2 share of failures" value={percent(1728 / lineFailures * 100)} detail="1,728 implied failures" />
      <Metric title="Complex defect rate" value="8.5%" detail="Across the factory product summary" />
      <Metric title="Line 2 product mix" value="Complex" detail="Predominant product · Supplier B main" />
    </div>
    <section className="panel">
      <div className="panel-head"><div><h2>Compare like products</h2><p>Explore how the mix of products can reverse a line ranking.</p></div><Tag tone="amber">{syntheticDataset.label}</Tag></div>
      <Choices values={comparisons} current={group} onChange={setGroup} label="Synthetic product comparison" />
      {shared && <label className="mix-slider">
        <span>Complex share applied to both groups <output>{complexShare}%</output></span>
        <input type="range" min="0" max="100" value={complexShare} onChange={event => setComplexShare(event.currentTarget.valueAsNumber)} />
        <span className="fine">The remaining {100 - complexShare}% is Standard.</span>
      </label>}
      <div className="comparison" aria-label="Defect rate. Bars share a 0 to 15 percent scale." aria-live="polite">{compared.map((row, index) => {
        const rate = shared ? standardized?.[index] ?? null : row.rate;
        return <div key={index}>
          <div className="comparison-label"><b>{index ? 'Other lines' : 'Line 2'}</b><b>{percent(rate)}</b></div>
          <div className="track"><div className={index ? 'bar peer' : 'bar'} style={{ width: ((rate ?? 0) / 15 * 100) + '%' }} /></div>
          <small>{shared ? 'Weighted from the same product shares' : number(row.failures) + ' failures / ' + number(row.inspected) + ' inspected'}</small>
        </div>;
      })}</div>
      <Note title={shared ? 'Both groups now use the same product mix' : group === 'Aggregate' ? 'The aggregate ranking flags Line 2' : 'The same-product comparison reverses the ranking'}>
        {shared ? 'Changing the common mix changes both expected rates. A real comparison needs line-by-product inspection counts and sufficient overlap. Balancing product mix alone does not isolate equipment or supplier effects.'
          : group === 'Aggregate' ? 'Select Standard, Complex or Shared mix. In this example, Line 2 runs more of the higher-defect product.'
          : 'This example illustrates confounding. In the case study, line-by-product inspection counts are needed to make this comparison.'}
      </Note>
    </section>
    <div className="split even">
      <section className="panel">
        <div className="panel-head"><div><h2>Observed line conditions</h2><p>Reported averages and dominant groups</p></div><Tag>Case study</Tag></div>
        <div className="table-scroll"><table><thead><tr><th scope="col">Line</th><th scope="col">Mean temp.</th><th scope="col">Mean vibration</th><th scope="col">Product mix</th><th scope="col">Supplier</th></tr></thead>
        <tbody>{lineSummary.map(line => <tr key={line.id}><th scope="row">{line.id}</th><td>{line.temperature} °C</td><td>{line.vibration}</td><td>{line.mix}</td><td>{line.supplier}</td></tr>)}</tbody></table></div>
        <p className="fine">The case does not specify a vibration unit or engineering limits.</p>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Product breakdown</h2><p>Published factory-wide product rates</p></div><Tag>Case study</Tag></div>
        <div className="table-scroll"><table><thead><tr><th scope="col">Product</th><th scope="col">Volume share</th><th scope="col">Defect rate</th></tr></thead><tbody>
          {products.map(product => <tr key={product.name}><th scope="row">{product.name}</th><td>{percent(product.share, 0)}</td><td>{percent(product.rate)}</td></tr>)}
        </tbody></table></div>
      </section>
    </div>
    <section className="panel"><div className="panel-head"><div><h2>What to check first</h2><p>Use unit records to review evidence in this order.</p></div><Info size={20} /></div>
      <ol className="steps"><li><b>Validate coverage.</b> Align reporting windows, flag missing or duplicate records, and check inspection coverage.</li>
      <li><b>Locate recurring defects.</b> Rank defect types by count and cost with inspected denominators.</li>
      <li><b>Compare overlapping groups.</b> Start with line × product × supplier, then examine machine, shift, time, and sensor patterns.</li>
      <li><b>Test a specific action.</b> Use matched batches to evaluate additional machine setup verification.</li></ol>
      <a className="text-link" href="#recommend">Review the recommended action <ArrowRight size={16} /></a>
    </section>
  </>;
}
