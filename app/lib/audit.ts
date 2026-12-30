import { detect, type Finding } from './detect.ts';
import type { Part } from './office.ts';

export type Located = Finding & { where: string; part: number };

const CHUNK = 200_000;

// Audits every part of a file. Long parts go in pieces cut at line ends, with a pause between so the page stays smooth.
export async function auditParts(parts: Part[], pause: () => Promise<void> = async () => {}): Promise<{ findings: Located[]; ms: number }> {
  const findings: Located[] = [];
  let ms = 0;
  for (const [part, { where, text, unit = 'line' }] of parts.entries()) {
    let lines = 0;
    for (let at = 0; at < text.length;) {
      const cut = text.length - at <= CHUNK ? -1 : text.lastIndexOf('\n', at + CHUNK);
      const end = cut > at ? cut + 1 : cut < 0 ? text.length : Math.min(text.length, at + CHUNK);
      const piece = text.slice(at, end);
      const began = performance.now();
      for (const f of detect(piece)) findings.push({ ...f, start: f.start + at, end: f.end + at, line: f.line + lines, part, where: `${where ? `${where}, ` : ''}${where ? unit : unit[0].toUpperCase() + unit.slice(1)} ${f.line + lines}` });
      ms += performance.now() - began;
      lines += piece.split('\n').length - 1;
      at = end;
      if (at < text.length || parts.length > 20) await pause();
    }
  }
  return { findings, ms };
}

// What the sheet shows for a file: all of a short one, or the lines with leaks from a long one, so the result fits on one screen.
export function preview(parts: Part[], findings: Pick<Located, 'part' | 'start' | 'end'>[], rows = 12): string {
  const all = parts.map(p => p.text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()).filter(Boolean);
  const height = all.reduce((n, t) => n + 1 + t.split('\n').reduce((m, l) => m + 1 + Math.floor(l.length / 50), 0), 0);
  if (height <= rows) return all.join('\n\n');
  if (!findings.length) return `${all.join('\n\n').slice(0, 50 * rows).split('\n').slice(0, rows - 1).join('\n')} …`;
  const out: string[] = [];
  let part = -1, until = -1, used = 0;
  for (const f of findings) {
    if (f.part === part && f.start < until) continue;
    const text = parts[f.part].text, title = f.part === part ? '' : parts[f.part].where;
    const from = Math.max(text.lastIndexOf('\n', f.start - 1) + 1, f.start - 50), eol = text.indexOf('\n', f.end);
    until = Math.min(eol < 0 ? text.length : eol, f.end + 50);
    const line = text.slice(from, until).trim(), cost = 1 + Math.floor(line.length / 50) + (title ? 2 : 0);
    if (out.length && used + cost > rows) break;
    if (title) out.push(`${out.length ? '\n' : ''}[${title}]`);
    out.push(line);
    used += cost;
    part = f.part;
  }
  return out.join('\n');
}
