import { ArrowLeft, ArrowRight, X } from 'lucide-react';

const cues = {
  baseline: 'Open with ₹90 lakh per month. Compare 4,500, 4,492 and 4,390 failures, then identify the line table as the scenario baseline.',
  investigate: 'Start at Aggregate, choose Complex, then use Shared mix. Explain why product, supplier and equipment effects need overlapping runs to be distinguished.',
  recommend: 'Ask for diagnostic work and an eligible pilot window. Explain when a reversible setup check, maintenance or a supplier check would be justified.',
  simulate: 'Compare Line 2 at 3%, Line 2 at 3.5%, and the four-line plan. Explain what ₹32.48 lakh assumes and why it is gross scenario value.',
  pilot: 'Show 91 batches per arm. Compare Balanced improvement with Throughput uncertain, then choose Throughput loss to show when the gate stops rollout.',
  rollout: 'Close with ownership, replication and the final three months below 3% at planned output. Ask the panel to approve diagnosis and the pilot window.',
};

type GuidePage = keyof typeof cues;

export function DemoGuide({ page, label, index, total, onPrevious, onNext, onExit }: {
  page: GuidePage;
  label: string;
  index: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
  onExit: () => void;
}) {
  const finished = index + 1 === total;
  return <section className="guide" aria-label="Guided demo">
    <div className="guide-copy" aria-live="polite">
      <div className="guide-label"><strong>Guided demo</strong><span>Step {index + 1} of {total} · {label}</span></div>
      <p>{cues[page]}</p>
    </div>
    <div className="guide-controls">
      <button type="button" className="secondary guide-back" onClick={onPrevious} disabled={index === 0}><ArrowLeft size={15} aria-hidden="true" /> Back</button>
      <button type="button" className="primary" onClick={finished ? onExit : onNext}>{finished ? 'Finish' : 'Next'}<ArrowRight size={15} aria-hidden="true" /></button>
      <button type="button" className="icon-button" onClick={onExit} aria-label="Exit guided demo" title="Exit guided demo"><X size={17} aria-hidden="true" /></button>
    </div>
  </section>;
}
