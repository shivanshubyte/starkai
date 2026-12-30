import type { Finding } from '../lib/detect';
import s from './home.module.css';

// Text with its findings highlighted. The first `cut` findings are blacked out.
export default function Marked({ text, findings, cut = 0 }: { text: string; findings: Finding[]; cut?: number }) {
  const out: React.ReactNode[] = [];
  let at = 0;
  findings.forEach((f, i) => {
    out.push(text.slice(at, f.start), <mark key={f.start + f.what} className={s.mark} data-cut={i < cut || undefined}>{text.slice(f.start, f.end)}</mark>);
    at = f.end;
  });
  return <>{out}{text.slice(at)}</>;
}
