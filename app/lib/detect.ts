// Finds sensitive values in text. Runs in the browser: nothing is sent anywhere.
// Where a number has a built-in check digit we test it, so an order number is not mistaken for a card.

export type Kind = 'card' | 'cvv' | 'aadhaar' | 'pan' | 'ssn' | 'nino' | 'bank' | 'secret' | 'contact';
export type Finding = { kind: Kind; what: string; start: number; end: number; line: number; masked: string };

export function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = +digits[digits.length - 1 - i];
    if (i % 2) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return sum % 10 === 0;
}

// Verhoeff, the check digit scheme Aadhaar uses.
const D = ['0123456789', '1234067895', '2340178956', '3401289567', '4012395678', '5987604321', '6598710432', '7659821043', '8765932104', '9876543210'];
const P = ['0123456789', '1576283094', '5803796142', '8916043527', '9453126870', '4286573901', '2793806415', '7046913258'];
export function verhoeff(digits: string): boolean {
  let c = 0;
  for (let i = 0; i < digits.length; i++) c = +D[c][+P[i % 8][+digits[digits.length - 1 - i]]];
  return c === 0;
}

export function iban(value: string): boolean {
  const s = value.replace(/\s/g, '');
  let rest = 0;
  for (const ch of s.slice(4) + s.slice(0, 4)) for (const d of String(parseInt(ch, 36))) rest = (rest * 10 + +d) % 97;
  return rest === 1;
}

type Rule = { kind: Kind; what: string; find: RegExp; ok?: (value: string) => boolean };
const only = (s: string) => s.replace(/\D/g, '');
const varied = (s: string) => new Set(s).size > 1;

// Order matters: when two overlap, the earlier rule wins. A group named `v` marks the value inside a longer match.
const RULES: Rule[] = [
  { kind: 'secret', what: 'Private key', find: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g },
  { kind: 'secret', what: 'Access key', find: /\b(?:(?:AKIA|ASIA)[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9]{36,}|sk-[A-Za-z0-9_-]{20,}|sk_(?:live|test)_[A-Za-z0-9]{16,})\b/g },
  { kind: 'secret', what: 'Password', find: /\b(?:password|passwd|passcode|pwd)\b\s*(?:is|=|:)\s*["'“]?(?<v>[^\s"'”,;]{6,})/gi, ok: v => /[\d@#$%^&*!_~+=]/.test(v.replace(/[.!?]+$/, '')) },
  { kind: 'bank', what: 'IBAN', find: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g, ok: iban },
  { kind: 'card', what: 'Card number', find: /(?<![\d-])[2-6](?:[ -]?\d){12,18}(?![\d-])/g, ok: v => luhn(only(v)) && varied(only(v)) },
  { kind: 'cvv', what: 'Card security code', find: /\b(?:cvv2?|cvc2?|security code)\b[^\d\n]{0,12}(?<v>\d{3,4})\b/gi },
  { kind: 'aadhaar', what: 'Aadhaar number', find: /(?<![\d-])[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?![\d-])/g, ok: v => verhoeff(only(v)) },
  { kind: 'pan', what: 'PAN', find: /\b[A-Z]{3}[ABCFGHJLPT][A-Z]\d{4}[A-Z]\b/g },
  { kind: 'ssn', what: 'Social Security number', find: /(?<![\d-])(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?![\d-])/g },
  { kind: 'nino', what: 'National Insurance number', find: /\b(?!BG|GB|KN|NK|NT|TN|ZZ)[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z] ?\d{2} ?\d{2} ?\d{2} ?[A-D]\b/g },
  { kind: 'bank', what: 'Bank account', find: /\b(?:a\/c|acct|account)\b(?: (?:number|no\.?))?[^\d\n]{0,6}(?<v>\d{9,18})\b/gi },
  { kind: 'contact', what: 'Email address', find: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63}){0,8}\.[A-Za-z]{2,24}\b/g },
  { kind: 'contact', what: 'Phone number', find: /(?<![\d+-])(?:\+91[ -]?[6-9]\d{4}[ -]?\d{5}|[6-9]\d{4} ?\d{5}|\+44 ?\d{4} ?\d{6}|\+44 ?\d{2} ?\d{4} ?\d{4}|\+1[ -.]?\(?\d{3}\)?[ -.]?\d{3}[ -.]?\d{4}|\(\d{3}\) ?\d{3}-\d{4})(?![\d-])/g },
];

export const PATTERNS = RULES.length;

// The same length as the original, so the page does not jump. Only the last few characters of long numbers stay.
export function mask(kind: Kind, value: string): string {
  const keep = kind === 'cvv' || kind === 'secret' || kind === 'contact' ? 0 : value.replace(/[\s-]/g, '').length >= 12 ? 4 : 2;
  let left = value.replace(/[\s-]/g, '').length - keep;
  return [...value].map(c => (/[\s-]/.test(c) && kind !== 'secret' ? c : left-- > 0 ? 'X' : c)).join('');
}

export function detect(text: string): Finding[] {
  const found: Finding[] = [];
  const taken = new Uint8Array(text.length);
  for (const rule of RULES) for (const m of text.matchAll(rule.find)) {
    let value = m.groups?.v ?? m[0];
    const start = m.index + (m.groups?.v ? m[0].lastIndexOf(value) : 0);
    if (rule.what === 'Password') value = value.replace(/[.!?]+$/, '');
    const end = start + value.length;
    if (rule.ok && !rule.ok(value)) continue;
    if (taken.subarray(start, end).includes(1)) continue;
    taken.fill(1, start, end);
    found.push({ kind: rule.kind, what: rule.what, start, end, line: 0, masked: mask(rule.kind, value) });
  }
  found.sort((a, b) => a.start - b.start);
  let line = 1, at = 0;
  for (const f of found) {
    for (; at < f.start; at++) if (text.charCodeAt(at) === 10) line++;
    f.line = line;
  }
  return found;
}
