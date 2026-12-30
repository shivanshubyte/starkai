'use client';
import { useEffect, useId, useRef, useState } from 'react';
import h from '../_home/home.module.css';
import s from './pricing.module.css';

type Question = { id: string; label: string; type?: 'email'; hint?: string; options?: string[] };
const QUESTIONS: Question[] = [
  { id: 'company', label: 'Company or institution name', hint: 'Acme Financial Services Ltd.' },
  { id: 'volume', label: 'Annual data volume processed', options: ['Under 1TB', '1–10TB', '10–100TB', '100TB+', 'Classified'] },
  { id: 'jurisdictions', label: 'Primary regulatory jurisdictions', options: ['United States', 'United Kingdom', 'India', 'European Union', 'Multi-jurisdiction (3+)', 'Global'] },
  { id: 'industry', label: 'Industry sector', options: ['Financial Services', 'Healthcare', 'Legal', 'Technology', 'Government / Defence', 'Other regulated industry'] },
  { id: 'exposure', label: 'Estimated annual regulatory exposure', options: ['Under $1M', '$1M–$10M', '$10M–$100M', '$100M+', 'Prefer not to disclose'] },
  { id: 'email', label: 'Decision-maker email', type: 'email', hint: 'cto@institution.com' },
];

// A button that opens the six-question request. Nothing is sent: there is no inbox behind it yet, and it says so.
export default function Ask({ plan, className, children }: { plan: string; className: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <><button className={className} onClick={() => setOpen(true)}>{children}</button>{open && <Request plan={plan} close={() => setOpen(false)} />}</>;
}

function Request({ plan, close }: { plan: string; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), title = useId();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<'' | 'yes' | 'no'>('');
  useEffect(() => { box.current!.showModal(); }, []);
  useEffect(() => { box.current!.querySelector<HTMLElement>('input, [data-first]')?.focus(); }, [step]);

  const q = QUESTIONS[step], value = q ? answers[q.id] ?? '' : '';
  const trial = plan !== 'Sovereign';
  const summary = [`Plan: ${plan}`, ...QUESTIONS.map(x => `${x.label}: ${answers[x.id] ?? ''}`)].join('\n');
  const answer = (v: string) => setAnswers({ ...answers, [q.id]: v });

  return (
    <dialog ref={box} className={s.ask} aria-labelledby={title} onClose={close} onClick={e => { if (e.target === box.current) box.current!.close(); }} data-lenis-prevent>
      <div>
        <button className={s.shut} aria-label="Close" onClick={() => box.current!.close()}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button>
        <p className={s.which}>{plan}</p>
        {q ? (
          <form onSubmit={e => { e.preventDefault(); if (value.trim()) setStep(step + 1); }}>
            <h2 id={title}>{trial ? 'Request a 14-day trial' : 'Request Governance Audit'}</h2>
            <p className={s.soft}>{trial ? 'Six questions about your rules and your setup.' : 'Sovereign access is granted by application. Six questions describe your regulatory environment.'} This is a preview, so nothing you type is sent or saved.</p>
            <div className={s.progress} role="img" aria-label={`Question ${step + 1} of ${QUESTIONS.length}`}>{QUESTIONS.map((x, i) => <i key={x.id} data-on={i <= step || undefined} />)}</div>
            {q.options ? (
              <fieldset key={q.id}>
                <legend>{q.label}</legend>
                <div className={s.options}>{q.options.map((o, i) => <button type="button" key={o} data-first={i === 0 || undefined} aria-pressed={value === o} onClick={() => answer(o)}>{o}</button>)}</div>
              </fieldset>
            ) : (
              <label key={q.id}>{q.label}<input type={q.type ?? 'text'} required autoComplete={q.type ? 'email' : 'organization'} placeholder={q.hint} value={value} onChange={e => answer(e.target.value)} /></label>
            )}
            <div className={s.buttons}>
              <button className={h.run} disabled={!value.trim()}>{step < QUESTIONS.length - 1 ? 'Continue' : 'Finish'}</button>
              {step > 0 && <button type="button" className={h.plain} onClick={() => setStep(step - 1)}>Back</button>}
            </div>
          </form>
        ) : (
          <>
            <h2 id={title}>Your request is ready, but not sent.</h2>
            <p className={s.soft}>StarkAI has no inbox for requests yet, so your answers are only on this screen. Copy them if you want to keep them.</p>
            <pre>{summary}</pre>
            <div className={s.buttons}>
              <button className={h.run} data-first onClick={() => navigator.clipboard.writeText(summary).then(() => setCopied('yes'), () => setCopied('no'))}>{copied === 'yes' ? 'Copied' : 'Copy my answers'}</button>
              <button className={h.plain} onClick={() => setStep(QUESTIONS.length - 1)}>Back</button>
              <span role="status">{copied === 'no' && 'The browser blocked copying. Select the text instead.'}</span>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
