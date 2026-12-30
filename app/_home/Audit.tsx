'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, useInView } from 'framer-motion';
import { auditParts, preview, type Located } from '../lib/audit';
import { detect } from '../lib/detect';
import { readFiles, Unreadable, type Source } from '../lib/extract';
import { LEAKS, REGIONS, RULES, SAMPLES, type Region } from '../lib/rules';
import Marked from './Marked';
import s from './home.module.css';

type Result = { findings: Located[]; hash: string; at: Date; ms: number; id: number; file: Source | null };
type Phase = 'typing' | 'draft' | 'reading' | 'failed' | 'scanning' | 'done';

const CHECKS = ['private keys', 'access keys', 'passwords', 'IBANs', 'card numbers', 'security codes', 'Aadhaar numbers', 'PANs', 'Social Security numbers', 'NI numbers', 'bank accounts', 'emails and phones'];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const leaks = (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'leak' : 'leaks'}`;

const breathe = () => new Promise<void>(done => setTimeout(done));
const SHOWN = 100;

async function sha256(text: string) {
  if (!crypto.subtle) return 'Needs a secure (https) page';
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export default function Audit() {
  const [region, setRegion] = useState<Region>('India');
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>('typing');
  const [cut, setCut] = useState(0);
  const [check, setCheck] = useState(0);
  const [notes, setNotes] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const own = useRef(false);
  const auto = useRef(true);
  const runs = useRef(0);
  const [file, setFile] = useState<Source | null>(null);
  const [reading, setReading] = useState({ name: '', step: '', share: 0 });
  const [problem, setProblem] = useState('');
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const scan = useRef<{ stop: () => void } | null>(null);
  const findings = useMemo(() => detect(text), [text]);

  const run = useCallback(async (value: string, source: Source | null = null) => {
    if (!value.trim()) return box.current?.focus({ preventScroll: true });
    const id = ++runs.current;
    auto.current = false;
    const { findings: found, ms } = await auditParts(source?.parts ?? [{ where: '', text: value }], breathe);
    const hash = source?.hash ?? await sha256(value);
    if (id !== runs.current) return;
    if (source) {
      setText(preview(source.parts, found));
      await new Promise(requestAnimationFrame);
      await breathe();
      if (id !== runs.current) return;
    }
    const finish = () => {
      setCut(Infinity);
      setResult({ findings: found, hash, at: new Date(), ms, id, file: source });
      setPhase('done');
    };
    if (calm() || !layer.current) return finish();
    setCut(0);
    setPhase('scanning');
    const sheet = layer.current;
    const line = parseFloat(getComputedStyle(sheet).lineHeight);
    const mids = [...sheet.querySelectorAll('mark')].map(m => m.offsetTop + line * 0.4);
    const view = page.current!;
    scan.current?.stop();
    scan.current = animate(0, 1, {
      duration: Math.min(4, 1.8 + sheet.offsetHeight / 500),
      ease: [0.45, 0.05, 0.55, 0.95],
      onUpdate: p => {
        const y = p * (sheet.offsetHeight + 40) - 20;
        if (view.scrollHeight > view.clientHeight) view.scrollTop = y - view.clientHeight * 0.55; // a long text scrolls along with the scanner
        if (bar.current) bar.current.style.transform = `translateY(${y}px)`;
        setCut(mids.filter(m => m < y).length);
        setCheck(Math.min(CHECKS.length - 1, Math.floor(p * CHECKS.length)));
      },
      onComplete: finish,
    });
  }, []);

  // Stop whatever is running: an edit or a new sample always wins.
  const halt = () => { runs.current++; scan.current?.stop(); setCut(0); };

  useEffect(() => {
    if (phase !== 'typing') return;
    const full = SAMPLES[region];
    if (calm()) { setText(full); setPhase('draft'); return; }
    let frame = 0, began = 0, shown = 0;
    const tick = (now: number) => {
      began ||= now;
      const n = Math.min(full.length, Math.floor((now - began) / 12));
      if (n !== shown) setText(full.slice(0, shown = n));
      if (n >= full.length) setPhase('draft');
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, region]);

  useEffect(() => {
    if (phase !== 'draft' || !auto.current) return;
    const id = setTimeout(() => { if (auto.current) run(SAMPLES[region]); }, 700);
    return () => clearTimeout(id);
  }, [phase, region, run]);

  useEffect(() => () => scan.current?.stop(), []);

  // Margin notes sit beside their line, and move down if two would overlap.
  useEffect(() => {
    const el = layer.current;
    if (!el) return;
    const place = () => {
      const gap = parseFloat(getComputedStyle(el).lineHeight) * 0.9;
      let last = -99;
      setNotes([...el.querySelectorAll('mark')].map(m => (last = Math.max(m.offsetTop, last + gap))));
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(el);
    return () => watch.disconnect();
  }, [findings]);

  function pick(next: Region) {
    if (next === region) return;
    setRegion(next);
    if (file || phase === 'reading' || (own.current && text.trim())) return; // their text stays; only the rulebook changes
    own.current = false;
    halt();
    auto.current = true;
    setText('');
    setPhase('typing');
  }

  function edit(value: string) {
    setFile(null);
    own.current = true;
    auto.current = false;
    halt();
    setText(value);
    setPhase('draft');
  }

  function blank() {
    edit('');
    box.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
  }

  const drop = useCallback(async (files: File[]) => {
    if (!files.length) return;
    own.current = true;
    auto.current = false;
    const id = ++runs.current;
    scan.current?.stop();
    setCut(0);
    setText('');
    setFile(null);
    const name = files.length > 1 ? `${files.length} files` : files[0].name;
    setReading({ name, step: 'Opening', share: 0 });
    setPhase('reading');
    if (scrollY > innerHeight * 0.6) document.getElementById('top')?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
    try {
      // A short file is read in a blink; hold the reading view long enough to be seen.
      const work = readFiles(files, (step, share) => { if (id === runs.current) setReading({ name, step, share }); });
      await Promise.allSettled([work, new Promise(done => setTimeout(done, calm() ? 0 : 900))]);
      const source = await work;
      if (id !== runs.current) return;
      setFile(source);
      await run(source.parts.map(p => p.text).join('\n'), source);
    } catch (e) {
      if (id !== runs.current) return;
      setProblem(e instanceof Unreadable ? e.message : 'Something went wrong while reading this file, so it wasn’t audited.');
      setPhase('failed');
    }
  }, [run]);

  async function sample() {
    const got = await fetch('/sample-loan-file.pdf').catch(() => null);
    if (got?.ok) drop([new File([await got.blob()], 'sample-loan-file.pdf')]);
  }

  // The whole window takes a drop, so nobody has to aim.
  useEffect(() => {
    let timer = 0;
    const carries = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
    const hover = (e: DragEvent) => {
      if (!carries(e)) return;
      e.preventDefault();
      setOver(true);
      clearTimeout(timer);
      timer = window.setTimeout(() => setOver(false), 250); // dragover repeats until the file leaves
    };
    const land = (e: DragEvent) => {
      if (!carries(e)) return;
      e.preventDefault();
      clearTimeout(timer);
      setOver(false);
      drop([...e.dataTransfer!.files]);
    };
    addEventListener('dragenter', hover);
    addEventListener('dragover', hover);
    addEventListener('drop', land);
    return () => { clearTimeout(timer); removeEventListener('dragenter', hover); removeEventListener('dragover', hover); removeEventListener('drop', land); };
  }, [drop]);

  function touch() {
    if (phase === 'typing' && !own.current) { auto.current = false; setText(SAMPLES[region]); setPhase('draft'); }
  }

  const total = phase === 'done' && result ? result.findings.length : findings.length;
  const missed = file?.skipped.length ?? 0;
  const status = phase === 'scanning' ? `Checking for ${CHECKS[check]}`
    : phase === 'reading' ? 'Your file stays in this browser.'
    : phase === 'failed' ? 'Not audited. Drop another file, or type here.'
    : phase === 'done' ? `${total ? `${leaks(total)} blacked out.` : 'None of the patterns we check were found.'}${missed ? ` ${missed} ${missed === 1 ? 'item' : 'items'} couldn’t be read; see the record.` : file && total > findings.length ? ' The rest are in the record.' : !file && total ? ' Click the sheet to edit it.' : ''}`
    : !text ? 'Paste a prompt, a chat or a log.'
    : findings.length ? `${leaks(findings.length)} spotted so far` : 'Nothing spotted so far';

  return (
    <>
      <section className={s.hero} id="top" data-frame>
        <div className={s.pitch}>
          <h1>Catch what your AI leaks.</h1>
          <p>StarkAI audits what your team gives to AI. It finds card numbers, IDs and passwords, blacks them out, and checks them against the rules in India, the UK and the US.</p>
          <button className={s.tray} onClick={() => picker.current?.click()}>
            <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 4h22l12 12v26H16z" /><path d="M38 4v12h12M23 24h20M23 31h20" /><path d="M6 40v18h52V40" /></svg>
            <span><b>Drop any file here</b>or click to choose one. PDF, Word, Excel, PowerPoint, photos, CSV, ZIP and code.</span>
          </button>
          <input ref={picker} type="file" multiple hidden onChange={e => { drop([...e.target.files ?? []]); e.target.value = ''; }} />
          <div className={s.actions}>
            <button className={s.quiet} onClick={blank}>Type or paste instead</button>
            <button className={s.quiet} onClick={sample}>Try a sample PDF</button>
          </div>
        </div>

        <div className={s.folder}>
          <div className={s.tabs} role="group" aria-label="Rulebook">
            {REGIONS.map(r => <button key={r} aria-pressed={r === region} onClick={() => pick(r)}>{r}</button>)}
          </div>
          <div className={s.sheet} data-phase={phase}>
            <div className={s.page} ref={page}>
              <div className={s.stack}>
                <div className={s.layer} ref={layer} aria-hidden="true">
                  <Marked text={text} findings={findings} cut={cut} />{'\u200b'}
                </div>
                <textarea ref={box} value={text} maxLength={20000} spellCheck={false} autoCapitalize="off" autoComplete="off"
                  readOnly={phase === 'reading'} aria-label="Text to audit" placeholder={phase === 'reading' || phase === 'failed' ? '' : 'Type or paste here. Try: my card is 4111 1111 1111 1111'}
                  onFocus={touch} onChange={e => edit(e.target.value)} />
              </div>
              <div className={s.margin} aria-hidden="true">
                {phase !== 'reading' && phase !== 'failed' && findings.map((f, i) => <span key={f.start + f.what} style={{ top: notes[i] ?? 0 }} data-on={i < cut || undefined}>{f.what}</span>)}
              </div>
              {phase === 'scanning' && <div className={s.scanner} ref={bar} />}
              {phase === 'reading' && (
                <div className={s.reading}>
                  <b>{reading.name}</b>
                  <span role="status">{reading.step}</span>
                  <div className={s.meter}><i style={{ transform: `scaleX(${reading.share})` }} /></div>
                  <div className={s.feed} aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--i': i, '--w': `${[92, 78, 96, 64, 88, 71, 94, 42][i]}%` } as React.CSSProperties} />)}</div>
                </div>
              )}
              {phase === 'failed' && <div className={s.reading} role="alert"><b>{reading.name} wasn’t audited</b><p>{problem}</p></div>}
            </div>
            {phase === 'done' && result && (
              <div className={s.stamp} data-clean={!result.findings.length || undefined} key={result.id} aria-hidden="true">
                <b>{result.findings.length ? `${leaks(result.findings.length)} found` : 'Nothing found'}</b>
                <span>Audited {result.at.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              </div>
            )}
            <div className={s.foot}>
              <button className={s.run} disabled={phase === 'scanning' || phase === 'reading' || !text.trim()} onClick={() => run(text, file)}>
                {phase === 'reading' ? 'Reading' : phase === 'scanning' ? 'Auditing' : phase === 'done' ? 'Run audit again' : 'Run audit'}
              </button>
              <span className={s.status}>{status}</span>
              <span className={s.hidden} role="status">{phase === 'done' ? status : ''}</span>
            </div>
          </div>
        </div>
      </section>
      <Record result={result} region={region} pick={setRegion} />
      <div className={s.catch} data-over={over || undefined} aria-hidden="true"><div><b>Let go to audit it</b><span>It never leaves this browser</span></div></div>
    </>
  );
}

// Holds the record's space before the first audit ends, so the page never jumps while someone scrolls. Never visible.
const BLANK = { findings: detect(SAMPLES.India).map(f => ({ ...f, where: 'Line 1', part: 0 })), hash: '0'.repeat(64), ms: 0, at: null, file: null };

function Record({ result, region, pick }: { result: Result | null; region: Region; pick: (r: Region) => void }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { amount: 0.25 });
  const [printed, setPrinted] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = list.current;
    if (!el) return setMore(false);
    const look = () => setMore(el.scrollHeight > el.clientHeight + 4);
    look();
    const watch = new ResizeObserver(look);
    watch.observe(el);
    return () => watch.disconnect();
  }, [result]);
  useEffect(() => { if (seen && result) setPrinted(result.id); }, [seen, result]);

  function download() {
    if (!result) return;
    const row = (cells: (string | number)[]) => cells.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',');
    const lines = [
      row(['No.', 'Found', 'Value (masked)', 'Where', 'Rule in India', 'Rule in the UK', 'Rule in the US', 'Risk', 'What to do']),
      ...result.findings.map((f, i) => row([i + 1, f.what, f.masked, f.where, ...REGIONS.map(r => RULES[r][f.kind].name), LEAKS[f.kind].risk, LEAKS[f.kind].fix])),
      '', ...(result.file ? [row(['File', result.file.name]), row(['Not read', result.file.skipped.join('; ') || 'Nothing was skipped'])] : []),
      row([`Fingerprint of the ${result.file ? 'file' : 'text'} (SHA-256)`, result.hash]), row(['Audited at', result.at.toISOString()]),
    ];
    const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `starkai-audit-${result.at.toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const shown = result ?? BLANK;
  return (
    <section className={s.record} id="record" ref={ref} data-frame>
      <div className={s.recordHead}>
        <h2>Every audit leaves a record.</h2>
        <button className={s.primary} disabled={!result} onClick={download}>Download the record</button>
      </div>
      <div className={s.slot} />
      <div className={s.printer}>
        <div className={s.paper} data-out={!!result && printed === result.id || undefined} key={result?.id ?? 0}>
          <dl className={s.facts}>
            {!!shown.file?.skipped.length && <div className={s.skipped}><dt>Not read, so not audited</dt><dd>{shown.file.skipped.slice(0, 12).join('; ')}{shown.file.skipped.length > 12 && ` and ${shown.file.skipped.length - 12} more`}</dd></div>}
            <div><dt>Audited</dt><dd>{shown.at ? shown.at.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'medium' }) : '30 Dec 2026, 00:00:00'}</dd></div>
            <div><dt>Rulebook</dt><dd className={s.switch}>{REGIONS.map(r => <button key={r} aria-pressed={r === region} onClick={() => pick(r)}>{r}</button>)}</dd></div>
            <div><dt>Time to check</dt><dd>{shown.ms < 0.1 ? 'Under 0.1' : shown.ms.toFixed(1)} ms</dd></div>
            <div><dt>Sent to a server</dt><dd>Nothing</dd></div>
            {shown.file && <div className={s.half}><dt>File</dt><dd>{shown.file.name}, {shown.file.readAs.toLowerCase()}</dd></div>}
            <div className={shown.file ? s.half : s.wide}><dt>Fingerprint of the {shown.file ? 'file' : 'text'} (SHA-256)</dt><dd>{shown.hash}</dd></div>
          </dl>
          {shown.findings.length ? (
            <><div className={s.list} ref={list} tabIndex={more ? 0 : undefined}><table>
              <thead><tr><th>No.</th><th>Found</th><th>Where</th><th>Rule to check</th><th>Risk</th><th>What to do</th></tr></thead>
              <tbody>
                {shown.findings.slice(0, SHOWN).map((f, i) => (
                  <tr key={`${f.part} ${f.start}`}>
                    <td>{i + 1}</td>
                    <td><strong>{f.what}</strong><code>{f.masked}</code></td>
                    <td>{f.where}</td>
                    <td><a href={RULES[region][f.kind].url} target="_blank" rel="noreferrer">{RULES[region][f.kind].name}</a></td>
                    <td data-risk={LEAKS[f.kind].risk}>{LEAKS[f.kind].risk}</td>
                    <td>{LEAKS[f.kind].fix}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>{(more || shown.findings.length > SHOWN) && <p className={s.more}>{more && 'Scroll this list to see more. '}{shown.findings.length > SHOWN && `It has the first ${SHOWN} of ${shown.findings.length.toLocaleString('en-GB')}; the download has them all.`}</p>}</>
          ) : <p className={s.none}>Nothing to report. None of the patterns we check were in this text. That is not proof of compliance.</p>}
        </div>
        {!result && <p className={s.waiting}>The record prints here when the audit finishes.</p>}
      </div>
    </section>
  );
}
