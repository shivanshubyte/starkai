import type { Finding } from '../lib/detect';
import s from './home.module.css';

export type Line = { start: number; end: number };

// Text with its findings highlighted. The first `cut` findings are blacked out. `lines` are sentences whose meaning
// breaks a rule: they get a red underline and stay readable, because blacking them out would not fix them.
export default function Marked({ text, findings, cut = 0, lines = [] }: { text: string; findings: Finding[]; cut?: number; lines?: Line[] }) {
  const run = (from: number, to: number) => {
    const out: React.ReactNode[] = [];
    let at = from;
    findings.forEach((f, i) => {
      if (f.start < from || f.end > to) return;
      out.push(text.slice(at, f.start), <mark key={f.start + f.what} className={s.mark} data-note data-cut={i < cut || undefined}>{text.slice(f.start, f.end)}</mark>);
      at = f.end;
    });
    return [...out, text.slice(at, to)];
  };
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const l of lines) {
    out.push(<span key={`a${at}`}>{run(at, l.start)}</span>, <span key={`l${l.start}`} className={s.wrong} data-note>{run(l.start, l.end)}</span>);
    at = l.end;
  }
  return <>{out}{run(at, text.length)}</>;
}
