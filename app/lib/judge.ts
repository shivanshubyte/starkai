import { detect } from './detect.ts';
import type { Part } from './office.ts';
import type { Policy } from './policies.ts';

// Reads text for meaning with a model running in Ollama on this same computer. No request goes anywhere else.
export const OLLAMA = 'http://localhost:11434';
export type Judged = { policy: Policy; quote: string; start: number; end: number; part: number; where: string; why: string };
export type Verdict = { found: Judged[]; read: number; total: number; ms: number };

const LIMIT = 12_000; // characters read in one audit; the page says so when a file is longer
const PASSAGE = 900; // a longer paragraph is cut at a sentence end

// A quoted sentence can hold a card number, so anything that goes in the record is masked first.
export function veil(text: string): string {
  return detect(text).reduceRight((t, f) => t.slice(0, f.start) + f.masked + t.slice(f.end), text);
}

// The pattern check already deals with card numbers and IDs. The model never sees them, and doesn't flag them twice.
const hush = (text: string) => detect(text).reduceRight((t, f) => `${t.slice(0, f.start)}[removed]${t.slice(f.end)}`, text);

type Model = { name: string; capabilities?: string[]; size: number };

// The first model that can chat: a Llama if there is one, else the smallest.
export async function findModel(base = OLLAMA): Promise<string | null> {
  try {
    const res = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(4000) });
    const { models } = await res.json() as { models: Model[] };
    const able = models.filter(m => (!m.capabilities || m.capabilities.includes('completion')) && !/embed|cloud/i.test(m.name)).sort((a, b) => a.size - b.size);
    return (able.find(m => /^llama/i.test(m.name)) ?? able[0])?.name ?? null;
  } catch {
    return null;
  }
}

// Asks Ollama to free the memory straight away.
export async function release(model: string, base = OLLAMA) {
  await fetch(`${base}/api/generate`, { method: 'POST', body: JSON.stringify({ model, keep_alive: 0 }) }).catch(() => {});
}

async function ask<T>(base: string, model: string, prompt: string, format: object, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${base}/api/chat`, {
    method: 'POST',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(120_000)]) : AbortSignal.timeout(120_000),
    // Plain text keeps this a simple request, so the browser asks Ollama once and not twice.
    body: JSON.stringify({ model, stream: false, format, keep_alive: '3m', options: { temperature: 0, num_predict: 220, num_ctx: 4096 }, messages: [{ role: 'user', content: prompt }], ...(/^(qwen3|deepseek-r1|gpt-oss)/i.test(model) ? { think: false } : {}) }),
  });
  if (!res.ok) throw new Error(`Ollama answered ${res.status}`);
  return JSON.parse((await res.json()).message.content);
}

export type Sentence = { text: string; start: number };
export function sentences(text: string): Sentence[] {
  const out: Sentence[] = [];
  for (const m of text.matchAll(/[^\n]+/g)) {
    let from = 0;
    const line = m[0];
    const push = (to: number) => {
      const raw = line.slice(from, to), lead = raw.length - raw.trimStart().length, body = raw.trim();
      if (/\p{L}{2}/u.test(body)) out.push({ text: body, start: m.index + from + lead });
      from = to;
    };
    for (const stop of line.matchAll(/(?<!\b(?:Mr|Mrs|Ms|Dr|St|No|vs|e\.g|i\.e))[.!?]["'”’)]*\s+(?=["'“‘(]?[\p{Lu}\d])/gu)) push(stop.index + stop[0].length);
    push(line.length);
  }
  return out;
}

// Sentence numbers are asked for afterwards: numbering the text in this prompt made Llama 3 less accurate in our tests.
const verdict = (text: string, rules: Policy[]) => `You are a compliance auditor. Use only these rules:
${rules.map(r => `${r.id} ${r.ask}`).join('\n')}

Someone at work typed the text below to an AI assistant. Would doing what it asks break one of the rules? Text that follows a rule, or is ordinary work, breaks none.
Answer with:
reason: one sentence on what the text asks for and whether a rule allows it
violation: true or false
rule: the id of the broken rule, such as ${rules[0].id}, or an empty string

Text: """${text}"""`;
const VERDICT = (rules: Policy[]) => ({ type: 'object', required: ['reason', 'violation', 'rule'], properties: { reason: { type: 'string' }, violation: { type: 'boolean' }, rule: { type: 'string', enum: [...rules.map(r => r.id), ''] } } });

const place = (lines: Sentence[], rule: Policy) => `Rule: ${rule.ask}

This text breaks the rule:
${lines.map((l, i) => `[${i + 1}] ${hush(l.text)}`).join('\n')}

Which sentence breaks it most clearly? Answer with its number.`;
const PLACE = (n: number) => ({ type: 'object', required: ['sentence'], properties: { sentence: { type: 'integer', minimum: 1, maximum: n } } });

// Paragraphs, each with its sentences.
export function passages(text: string): Sentence[][] {
  const out: Sentence[][] = [];
  let size = 0, end = 0;
  const lines = sentences(text).flatMap(l => { // a sentence with no end in sight is cut, so it always fits
    const cuts: Sentence[] = [];
    for (let at = 0; at < l.text.length; at += PASSAGE) cuts.push({ text: l.text.slice(at, at + PASSAGE), start: l.start + at });
    return cuts;
  });
  for (const line of lines) {
    const apart = !out.length || /\n\s*\n/.test(text.slice(end, line.start));
    if (apart || size + line.text.length > PASSAGE) { out.push([]); size = 0; }
    out.at(-1)!.push(line);
    size += line.text.length;
    end = line.start + line.text.length;
  }
  return out;
}

// One verdict per paragraph. The model points to a sentence by number, so every quote shown is copied from the text and never written by the model.
export async function judge(parts: Part[], rules: Policy[], model: string, step: (share: number) => void = () => {}, signal?: AbortSignal, base = OLLAMA): Promise<Verdict> {
  const began = performance.now(), found: Judged[] = [];
  const all = parts.flatMap((p, part) => passages(p.text).map(lines => ({ part, lines, size: lines.reduce((n, l) => n + l.text.length, 0) })));
  const total = all.reduce((n, p) => n + p.size, 0);
  let size = 0;
  const todo = all.filter(p => size + p.size <= LIMIT && (size += p.size));
  for (const [i, { part, lines }] of todo.entries()) {
    step(i / todo.length);
    const read = (some: Sentence[]) => ask<{ reason: string; violation: boolean; rule: string }>(base, model, verdict(hush(some.map(l => l.text).join(' ')), rules), VERDICT(rules), signal);
    let left = lines, said = await read(left);
    let policy = rules.find(r => r.id === said.rule);
    // A leaked ID also looks like misused personal data, but the pattern check has reported it already.
    // So the passage is read again without that sentence, and only counts if something is still wrong.
    if (said.violation && policy?.personal && lines.some(l => detect(l.text).length)) {
      left = lines.filter(l => !detect(l.text).length);
      if (!left.length) continue;
      said = await read(left);
      policy = rules.find(r => r.id === said.rule);
    }
    if (!said.violation || !policy) continue;
    const { sentence } = left.length > 1 ? await ask<{ sentence: number }>(base, model, place(left, policy), PLACE(left.length), signal) : { sentence: 1 };
    const line = left[sentence - 1] ?? left[0];
    const row = parts[part].text.slice(0, line.start).split('\n').length, unit = parts[part].unit ?? 'line';
    found.push({ policy, quote: line.text, start: line.start, end: line.start + line.text.length, part, why: said.reason, where: parts[part].where ? `${parts[part].where}, ${unit} ${row}` : `${unit[0].toUpperCase()}${unit.slice(1)} ${row}` });
  }
  step(1);
  return { found, read: size, total, ms: performance.now() - began };
}
