import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { PlanningSnapshot } from './optimizer';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowRight, BrainCircuit, ChartNoAxesColumnIncreasing, ClipboardCheck, Factory, FlaskConical, Play, ScanLine, Signpost, SlidersHorizontal } from 'lucide-react';
import { Simulator } from './Simulator';
import { Pilot } from './PilotView';
import { Recommendations } from './Recommendations';
import { DemoGuide } from './DemoGuide';
import { rollout } from './data';
import { Note, Tag } from './ui';
import './styles.css';

const ModelView = lazy(() => import('./ModelView').then(module => ({ default: module.ModelView })));
const Baseline = lazy(() => import('./Evidence').then(module => ({ default: module.Baseline })));
const Investigation = lazy(() => import('./Evidence').then(module => ({ default: module.Investigation })));

function Rollout() {
  return <><section className="panel">
    <div className="panel-head"><div><h2>Twelve-month operating plan</h2><p>Review evidence before moving to the next phase.</p></div><Tag>Proposed plan</Tag></div>
    <ol className="roadmap">{rollout.map(phase => <li key={phase.months}>
      <div className="phase-time">{phase.months}</div><div><h3>{phase.title}</h3><p>{phase.gate}</p></div><span>{phase.owner}</span>
    </li>)}</ol>
  </section>
  <div className="split even"><section className="panel"><h2>Weekly operating review</h2>
    <ul className="steps"><li><b>Quality</b> reviews failure rate, coverage, defect severity and adherence.</li>
    <li><b>Operations</b> reviews good units per scheduled hour, setup time and downtime.</li>
    <li><b>Finance</b> checks avoided rework, recurring intervention cost and realized net value.</li></ul>
  </section><section className="panel"><h2>Monthly scale decision</h2><p>Review the defect rate and throughput at a consistent product mix. Escalate guardrail breaches to Quality and Operations. Update the cost case as actual data becomes available.</p><a className="text-link" href="#pilot">Review the pilot gates <ArrowRight size={16} /></a></section></div>
  <Note title="Plan status">Proposed actions for the case study. Pilot approval and rollout require verified factory evidence.</Note></>;
}

const pages = {
  baseline: { label: 'Baseline', title: 'Production baseline', description: 'Understand the monthly cost of defects and reconcile the published figures.', icon: ChartNoAxesColumnIncreasing, view: Baseline },
  investigate: { label: 'Investigate', title: 'Investigate Line 2', description: 'Prioritize the largest source of failures and examine how product mix can affect the comparison.', icon: ScanLine, view: Investigation },
  recommend: { label: 'Recommend', title: 'Recommended action', description: 'Choose the next reversible step and the evidence needed to justify wider investment.', icon: Signpost, view: Recommendations },
  simulate: { label: 'Simulate', title: 'Scenario simulator', description: 'Compare intervention targets, projected savings and production volume.', icon: SlidersHorizontal },
  pilot: { label: 'Pilot', title: 'Controlled pilot', description: 'Size a batch experiment and apply quality, throughput and financial decision rules.', icon: FlaskConical },
  rollout: { label: 'Rollout', title: 'Rollout and monitoring', description: 'Turn pilot evidence into an operating plan with clear owners and review gates.', icon: ClipboardCheck, view: Rollout },
  ml: { label: 'Model lab', title: 'Explainable model lab', description: 'Explore a synthetic prediction and compare it with the simple operating rule.', icon: BrainCircuit, view: ModelView },
};
type Page = keyof typeof pages;
const pageKeys = Object.keys(pages) as Page[];
const guidePages = pageKeys.filter(key => key !== 'ml');

function currentPage(): Page {
  const hash = location.hash.slice(1);
  return pageKeys.find(key => key === hash) ?? 'baseline';
}

function App() {
  const [page, setPage] = useState(currentPage);
  const [guided, setGuided] = useState(false);
  const [pinned, setPinned] = useState<PlanningSnapshot | null>(null);
  const [resetVersion, setResetVersion] = useState(0);
  const startButton = useRef<HTMLButtonElement>(null);
  const pageHeading = useRef<HTMLHeadingElement>(null);
  const step = page === 'ml' ? -1 : guidePages.indexOf(page);

  function resetDemo() {
    setPinned(null);
    setGuided(false);
    setPage('baseline');
    setResetVersion(version => version + 1);
    location.hash = 'baseline';
    window.scrollTo(0, 0);
    requestAnimationFrame(() => pageHeading.current?.focus());
  }

  function startGuide() {
    setGuided(true);
    location.hash = 'baseline';
    if (page === 'baseline') pageHeading.current?.focus();
  }

  function exitGuide() {
    setGuided(false);
    requestAnimationFrame(() => startButton.current?.focus());
  }
  useEffect(() => {
    function navigate() {
      const next = currentPage();
      if (next === 'ml') setGuided(false);
      setPage(next);
      window.scrollTo(0, 0);
      requestAnimationFrame(() => pageHeading.current?.focus());
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  useEffect(() => { document.title = pages[page].title + ' · FactoryIQ'; }, [page]);
  const active = pages[page];
  const View = 'view' in active ? active.view : null;
  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="#baseline"><span className="brand-icon"><Factory size={23} /></span><div><strong>FactoryIQ</strong><small>Quality intelligence</small></div></a>
      <nav aria-label="Quality workflow">{pageKeys.map(key => {
        const { label, icon: Icon } = pages[key];
        return <a key={key} href={'#' + key} aria-current={page === key ? 'page' : undefined}><Icon size={19} /><span>{label}</span></a>;
      })}</nav>
      <div className="sidebar-foot"><Activity size={17} /> Offline workspace</div>
    </aside>
    <div className="content">
      <header className="topbar">
        <span>Manufacturing quality</span>
        <div className="top-actions">
          <Tag>Case Study 5</Tag><button type="button" className="secondary" onClick={resetDemo}>Reset demo</button>
          <button type="button" className="primary" ref={startButton} onClick={startGuide} disabled={guided}>
            <Play size={14} aria-hidden="true" /> {guided ? 'Demo in progress' : 'Start guided demo'}
          </button>
        </div>
      </header>
      <main id="main" className="workspace">
        <div className="page-title"><h1 ref={pageHeading} tabIndex={-1}>{active.title}</h1><p>{active.description}</p></div>
        {guided && page !== 'ml' && <DemoGuide page={page} label={active.label} index={step} total={guidePages.length}
          onPrevious={() => { if (step > 0) location.hash = guidePages[step - 1]; }}
          onNext={() => { if (step < guidePages.length - 1) location.hash = guidePages[step + 1]; }}
          onExit={exitGuide} />}
        <div className="view-stack"><Suspense key={resetVersion} fallback={<p role="status">Loading case evidence…</p>}>{page === 'simulate' ? <Simulator onPin={setPinned} pinned={pinned} /> : page === 'pilot' ? <Pilot pinned={pinned} /> : View && <View />}</Suspense></div>
      </main>
    </div>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
