import { caseFacts } from './data';
import { presets, scenario, sources } from './calculations';
import { evaluatePilot, type PilotOutcome } from './pilot';
import { portfolioLabel, type PlanningSnapshot } from './optimizer';
import { number, percent, rupees } from './ui';

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export function executiveReport(label: string, outcome: PilotOutcome, pinned: PlanningSnapshot | null = null) {
  const result = evaluatePilot(outcome);
  const plan = scenario({ lines: presets['Four-line plan'](), costPerFailure: caseFacts.costPerFailure, monthlyCost: 0, setupCost: 0 })!;
  const money = (value: number) => Number.isFinite(value) ? rupees(value) : 'Missing or invalid';
  const ratio = (value: typeof result.throughput) => value ? value.estimate.toFixed(4) + '× (95% CI ' + value.low.toFixed(4) + ' to ' + value.high.toFixed(4) + ')' : 'Unavailable';
  const items = [
    ['Defect reduction', result.stats ? result.stats.effect.toFixed(2) + ' pp (95% CI ' + result.stats.low.toFixed(2) + ' to ' + result.stats.high.toFixed(2) + ' pp)' : 'Unavailable'],
    ['Total output ratio', ratio(result.totalThroughput)],
    ['Good output ratio', ratio(result.throughput)],
    ['First-inspection coverage', percent(result.coverage === null ? null : result.coverage * 100, 2)],
    ['Matched pairs entered', number(outcome.pairs.length)],
    ['Records, safety and severity', [outcome.records, outcome.safety, outcome.severity].join(' / ')],
    ['Eligible monthly units', Number.isFinite(outcome.finance.eligibleUnits) ? number(outcome.finance.eligibleUnits) : 'Missing or invalid'],
    ['Value per avoided failure / monthly cost', money(outcome.finance.valuePerAvoided) + ' / ' + money(outcome.finance.monthlyCost)],
    ['Projected gross / net per month', rupees(result.gross) + ' / ' + rupees(result.net)],
  ];
  const gateRows = result.gates.map(gate => '<tr><th scope="row">' + escape(gate.label) + '</th><td>' + escape(gate.status) + '</td></tr>').join('');
  const portfolioSection = pinned ? `<section><h2>Pinned hypothetical portfolio</h2>
<p>${portfolioLabel(pinned.portfolio)}. Budget ${rupees(pinned.input.budgetLakh * 1e5)}, upfront ${rupees(pinned.portfolio.nominal.upfront)}, target below ${percent(pinned.input.target, 3)}, planning throughput floor ${pinned.input.throughputFloor.toFixed(3)}.</p>
<p>${pinned.portfolio.inBudget ? 'Within the entered budget.' : 'Above the entered budget.'} Nominal ${percent(pinned.portfolio.nominal.rate, 5)}; at the ${pinned.input.minimumEffectiveness}% minimum effectiveness assumption, ${percent(pinned.portfolio.adverse.rate, 5)}. Sensitivity at ${pinned.effectiveness}% yields ${percent(pinned.sensitivity.rate, 5)}, ${pinned.sensitivity.headroomPoints.toFixed(5)} percentage points of headroom, ${pinned.sensitivity.headroomUnits.toFixed(3)} expected failed units of headroom, ${rupees(pinned.sensitivity.gross)} gross monthly economic value and ${rupees(pinned.sensitivity.net)} monthly scenario net.</p>
<table><caption>Selected line assumptions</caption><thead><tr><th scope="col">Line</th><th scope="col">Target rate</th><th scope="col">Investment</th><th scope="col">Recurring</th><th scope="col">Assumed throughput</th></tr></thead><tbody>${pinned.portfolio.indices.map(index => {
    const item = pinned.input.packages[index];
    return `<tr><th scope="row">Line ${index + 1}</th><td>${percent(item.targetRate, 3)}</td><td>${rupees(item.upfrontLakh * 1e5)}</td><td>${rupees(item.monthlyLakh * 1e5)}</td><td>${item.throughput.toFixed(3)}×</td></tr>`;
  }).join('')}</tbody></table><p>Actual realized cash savings are unavailable. Trial approval and rollout require operational sign-off and real experimental evidence.</p></section>` : '';
  const next = {
    SCALE: 'Prepare replication on a comparable line after the real, approved pilot meets all gates.',
    RETEST: 'Resolve the missing evidence or improve precision before seeking rollout approval.',
    STOP: 'Contain any safety or quality issue and investigate the failed gate before proposing another trial.',
  };
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FactoryIQ executive decision</title>
<style>body{max-width:52rem;margin:2rem auto;padding:0 1.1rem;color:#182b42;background:#fff;font:15px/1.5 system-ui}header{border-left:5px solid #b8732e;padding-left:1rem}h1{line-height:1.1;margin:.3rem 0}h2{font-size:1.18rem;margin:1.25rem 0 .25rem}p{margin:.35rem 0}table{width:100%;border-collapse:collapse}th,td{padding:.35rem;text-align:left;border-bottom:1px solid #d9e2ea}footer{margin-top:1rem;border-top:1px solid #d9e2ea;padding-top:.5rem}@media print{body{margin:0 auto}tr,h2{break-inside:avoid}h2{break-after:avoid}}</style></head>
<body><header><strong>FactoryIQ · Case Study 5</strong><h1>Executive decision brief</h1><p>Case-study evidence and illustrative pilot · factory authorization pending</p></header>
<section><h2>Recommendation</h2><p>Approve the Line 2 diagnosis and reserve an eligible pilot window. Test recipe verification if engineering traces a recurring Complex-product failure to changeover. Product, supplier and machine effects remain unresolved.</p></section>
<section><h2>Published evidence and allocation scenario</h2><p>${sources.map(source => escape(source.label) + ': ' + number(source.failures) + ' failures').join(' · ')}. The separate four-line scenario projects ${percent(plan.rate, 3)} and ${rupees(plan.gross)} gross monthly at fixed case volumes.</p></section>
${portfolioSection}
<section><h2>Illustrative pilot · ${escape(label)}</h2><p><strong>${result.decision}</strong> · ${escape(result.reason)}</p><table><caption>Paired results and current inputs</caption><tbody>${items.map(([key, value]) => '<tr><th scope="row">' + escape(key) + '</th><td>' + escape(value) + '</td></tr>').join('')}</tbody></table></section>
<section><h2>Pilot gate record</h2><table><tbody>${gateRows}</tbody></table></section>
<section><h2>Uncertainty and rollout readiness</h2><p>${next[result.decision]} This synthetic result cannot authorize factory rollout. Verify pair count, inspection and exposure records, both throughput lower bounds above 0.98, incremental costs and safety. Finance should count recovered production time once.</p></section>
<footer>Sources: original manufacturing case and final presentation slides 2, 4–6 and Appendix B. Pilot outcomes are illustrative, including user-edited values.</footer></body></html>`;
}

export function downloadExecutiveReport(label: string, outcome: PilotOutcome, pinned: PlanningSnapshot | null = null) {
  const url = URL.createObjectURL(new Blob([executiveReport(label, outcome, pinned)], { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'FactoryIQ-executive-decision.html';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
