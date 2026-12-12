import { useState } from 'react';
import type { Portfolio } from './optimizer';
import { Tag, number, percent } from './ui';

export function FactoryOverview({ lines }: { lines: Portfolio['nominal']['modeledLines'] }) {
  const [index, setIndex] = useState(1);
  const active = lines[index];
  const chartMax = Math.max(...lines.map(line => line.rate));
  return <section className="panel factory-overview">
    <div className="panel-head"><div><h2>Factory overview</h2><p>Compare the four published lines with the selected sensitivity scenario.</p></div><Tag tone="amber">Modeled comparison</Tag></div>
    <div className="factory-lines" role="group" aria-label="Select a production line">
      {lines.map((line, i) => <button type="button" className="factory-line" key={line.id} aria-pressed={i === index} onClick={() => setIndex(i)}>
        <strong>{line.id}</strong><span>{number(line.units)} units per month</span>
        <span className="factory-bar" aria-hidden="true"><i style={{ width: (line.rate / chartMax * 100) + '%' }} /></span>
        <span className="factory-bar scenario" aria-hidden="true"><i style={{ width: (line.modeledRate / chartMax * 100) + '%' }} /></span>
        <span>{percent(line.rate)} baseline → {percent(line.modeledRate)} scenario</span>
      </button>)}
    </div>
    <p className="fine" aria-live="polite"><b>{active.id}</b> · {active.mix} · Supplier {active.supplier} · {number(active.failures)} case-derived monthly failures versus {number(active.units * active.modeledRate / 100)} modeled failures.</p>
  </section>;
}
