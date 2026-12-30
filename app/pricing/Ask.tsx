'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import h from '../_home/home.module.css';
import s from './pricing.module.css';
import { check, gmail, INBOX, letter, mailto, QUESTIONS } from './request';

// A button that opens the six-question request. With `direct` the site emails it to StarkAI's inbox. Without it, or if that
// fails, the person gets the same email ready to send themselves, so a request is never lost without them knowing.
export default function Ask({ plan, direct, className, children }: { plan: string; direct: boolean; className: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <><button className={className} onClick={() => setOpen(true)}>{children}</button>{open && <Request plan={plan} direct={direct} close={() => setOpen(false)} />}</>;
}

function Request({ plan, direct, close }: { plan: string; direct: boolean; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), title = useId();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [state, setState] = useState<'' | 'sending' | 'sent' | 'failed'>('');
  const id = useMemo(() => crypto.randomUUID(), [answers]); // new answers make a new email; the same ones are sent once
  const trap = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState<'' | 'yes' | 'no'>('');
  useEffect(() => { box.current!.showModal(); }, []);
  useEffect(() => { box.current!.querySelector<HTMLElement>('input, [data-first]')?.focus(); }, [step]);

  const q = QUESTIONS[step], value = q ? answers[q.id] ?? '' : '';
  const trial = plan !== 'Sovereign';
  const last = step === QUESTIONS.length - 1;
  const answer = (v: string) => { setState(''); setAnswers({ ...answers, [q.id]: v }); };

  async function next() {
    if (!value.trim() || state === 'sending') return;
    if (!last) return setStep(step + 1);
    if (!check(plan, answers)) return setState('failed');
    if (direct) {
      setState('sending');
      const res = await fetch('/api/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan, answers, id, website: trap.current?.value }) }).catch(() => null);
      setState(res?.ok ? 'sent' : 'failed');
    }
    setStep(step + 1);
  }

  return (
    <dialog ref={box} className={s.ask} aria-labelledby={title} onClose={close} onClick={e => { if (e.target === box.current) box.current!.close(); }} data-lenis-prevent>
      <div>
        <button className={s.shut} aria-label="Close" onClick={() => box.current!.close()}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button>
        <p className={s.which}>{plan}</p>
        {q ? (
          <form onSubmit={e => { e.preventDefault(); next(); }}>
            <h2 id={title}>{trial ? 'Request a 14-day trial' : 'Request Governance Audit'}</h2>
            <p className={s.soft}>{trial ? 'Six questions about your rules and your setup.' : 'Sovereign access is granted by application. Six questions describe your regulatory environment.'} {direct ? 'Your answers go to StarkAI by email, so we can reply.' : 'At the end you get an email to StarkAI, already written, and you press send.'}</p>
            <div className={s.progress} role="img" aria-label={`Question ${step + 1} of ${QUESTIONS.length}`}>{QUESTIONS.map((x, i) => <i key={x.id} data-on={i <= step || undefined} />)}</div>
            {q.options ? (
              <fieldset key={q.id}>
                <legend>{q.label}</legend>
                <div className={s.options}>{q.options.map((o, i) => <button type="button" key={o} data-first={i === 0 || undefined} aria-pressed={value === o} onClick={() => answer(o)}>{o}</button>)}</div>
              </fieldset>
            ) : (
              <label key={q.id}>{q.label}<input type={q.type ?? 'text'} required maxLength={200} autoComplete={q.type ? 'email' : 'organization'} placeholder={q.hint} value={value} onChange={e => answer(e.target.value)} /></label>
            )}
            <input ref={trap} className={h.hidden} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <div className={s.buttons}>
              <button className={h.run} disabled={!value.trim() || state === 'sending'}>{!last ? 'Continue' : state === 'sending' ? 'Sending' : direct ? 'Send request' : 'Write my email'}</button>
              {step > 0 && <button type="button" className={h.plain} onClick={() => setStep(step - 1)}>Back</button>}
              {last && state === 'failed' && <span role="alert">Please check this email address.</span>}
            </div>
          </form>
        ) : state === 'sent' ? (
          <>
            <h2 id={title}>Request sent.</h2>
            <p className={s.soft} role="status">It is on its way to StarkAI’s inbox. The reply will go to {answers.email}.</p>
            <pre>{letter(plan, answers)}</pre>
            <div className={s.buttons}><button className={h.run} data-first onClick={() => box.current!.close()}>Close</button></div>
          </>
        ) : (
          <>
            <h2 id={title}>{state === 'failed' ? 'It didn’t send from here.' : 'Your email is ready.'}</h2>
            <p className={s.soft} role="status">{state === 'failed' ? 'Please send it yourself. It is already written.' : 'It reaches StarkAI when you press send in your email.'} It goes to <b>{INBOX}</b></p>
            <pre>{letter(plan, answers)}</pre>
            <div className={s.buttons}>
              <a className={h.run} data-first href={mailto(plan, answers)}>Open my email app</a>
              <a className={h.plain} href={gmail(plan, answers)} target="_blank" rel="noreferrer">Open in Gmail</a>
              <button className={h.plain} onClick={() => navigator.clipboard.writeText(`To: ${INBOX}\n${letter(plan, answers)}`).then(() => setCopied('yes'), () => setCopied('no'))}>{copied === 'yes' ? 'Copied' : 'Copy it'}</button>
              <button className={h.plain} onClick={() => { setState(''); setStep(QUESTIONS.length - 1); }}>Back</button>
              <span role="status">{copied === 'no' && 'The browser blocked copying. Select the text instead.'}</span>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
