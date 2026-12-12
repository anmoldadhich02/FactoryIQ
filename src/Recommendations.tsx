import { ArrowRight, ClipboardCheck, Search, Wrench } from 'lucide-react';
import { caseFacts } from './data';
import { lineFailures, lineSummary, presets, scenario } from './calculations';
import { Tag, number, percent, rupees } from './ui';

const options = ['Line 2 at 3.5%', 'Line 2 at 3%', 'Four-line plan'] as const;

export function Recommendations() {
  const line = lineSummary.find(item => item.id === 'Line 2')!;
  const projections = options.map(option => ({
    option,
    result: scenario({ lines: presets[option](), costPerFailure: caseFacts.costPerFailure, monthlyCost: 0, setupCost: 0 })!,
  }));

  return <>
    <section className="decision-brief">
      <div>
        <Tag tone="amber">Decision requested</Tag>
        <h2>Approve diagnosis and reserve a Line 2 pilot window</h2>
        <p>Reconcile first-final inspections and identify one recurring Complex-product failure. If Engineering traces it to a setup discrepancy, test an extra recipe check during the existing changeover.</p>
      </div>
      <a className="primary" href="#pilot">Review the pilot <ArrowRight size={16} /></a>
    </section>
    <div className="decision-columns">
      <section className="panel">
        <div className="decision-icon"><Search size={19} aria-hidden="true" /></div>
        <h2>What the evidence supports</h2>
        <p>Line 2 contributes <strong>{number(line.failures)} failures</strong>, {percent(line.failures / lineFailures * 100)} of the line summary. That makes it the first place to investigate.</p>
        <a className="text-link" href="#investigate">Inspect the evidence <ArrowRight size={15} /></a>
      </section>
      <section className="panel">
        <div className="decision-icon"><Wrench size={19} aria-hidden="true" /></div>
        <h2>What remains uncertain</h2>
        <p>Product mix, supplier lot, machine, shift and recipe can move together. If failures track a specific asset or lot across comparable runs, test targeted maintenance or a supplier check.</p>
      </section>
      <section className="panel">
        <div className="decision-icon"><ClipboardCheck size={19} aria-hidden="true" /></div>
        <h2>What earns investment</h2>
        <p>Quality confirms inspection coverage. Engineering runs concurrent matched batches. Operations checks throughput and safety. Finance verifies positive net value before wider rollout.</p>
      </section>
    </div>
    <section className="panel">
      <div className="panel-head">
        <div><h2>What the targets could be worth</h2><p>Fixed case volumes and ₹2,000 per avoided failure. Gross values include recovered production time.</p></div>
        <Tag tone="amber">Planning scenarios</Tag>
      </div>
      <div className="table-scroll"><table>
        <thead><tr><th scope="col">Planning target</th><th scope="col">Plant defect rate</th><th scope="col">Avoided failures / month</th><th scope="col">Gross value / month</th></tr></thead>
        <tbody>{projections.map(({ option, result }) => <tr key={option}><th scope="row">{option}</th>
          <td>{percent(result.rate, 3)}</td><td>{number(result.avoided ?? 0)}</td><td>{rupees(result.gross)}</td></tr>)}</tbody>
      </table></div>
      <p className="fine">The pilot estimates the setup check’s effect only for the eligible cohort. Finance must deduct incremental costs and count recovered production time once.</p>
      <a className="text-link" href="#simulate">Compare and edit the scenarios <ArrowRight size={15} /></a>
    </section>
  </>;
}
