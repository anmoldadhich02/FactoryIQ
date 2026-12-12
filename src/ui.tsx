import type { ReactNode } from 'react';

const indian = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });
export const number = (value: number) => indian.format(value);
export const percent = (value: number | null, digits = 1) => value === null ? '—' : value.toFixed(digits) + '%';
export const rupees = (value: number | null) => {
  if (value === null) return '—';
  const magnitude = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  return sign + (magnitude >= 100000 ? '₹' + (magnitude / 100000).toFixed(2) + ' lakh' : '₹' + number(magnitude));
};

export function Tag({ children, tone = 'blue' }: { children: ReactNode; tone?: 'blue' | 'amber' | 'green' | 'red' }) {
  return <span className={'tag ' + tone}>{children}</span>;
}

export function Metric({ title, value, detail, accent = false }: { title: string; value: string; detail: string; accent?: boolean }) {
  return <div className={'metric' + (accent ? ' accent' : '')}><div>{title}</div><strong>{value}</strong><small>{detail}</small></div>;
}

export function Note({ title, children }: { title: string; children: ReactNode }) {
  return <aside className="note"><strong>{title}</strong><div>{children}</div></aside>;
}

export function NumberInput({ label, value, onChange, min = 0, max, step = 'any' }: {
  label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number | 'any';
}) {
  return <label className="field"><span>{label}</span><input type="number" min={min} max={max} step={step}
    value={Number.isNaN(value) ? '' : value} onChange={event => onChange(event.currentTarget.valueAsNumber)} /></label>;
}

export function Choices<T extends string>({ values, current, onChange, label }: {
  values: readonly T[]; current: T; onChange: (value: T) => void; label: string;
}) {
  return <div className="choices" role="group" aria-label={label}>{values.map(value =>
    <button key={value} type="button" aria-pressed={current === value} onClick={() => onChange(value)}>{value}</button>,
  )}</div>;
}
