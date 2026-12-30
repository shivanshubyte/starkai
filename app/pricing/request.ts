// The request form's questions, and the checks shared by the page and the server.
export const INBOX = 'stark.ai.shield@gmail.com';

export type Question = { id: string; label: string; type?: 'email'; hint?: string; options?: string[] };
export const QUESTIONS: Question[] = [
  { id: 'company', label: 'Company or institution name', hint: 'Acme Financial Services Ltd.' },
  { id: 'volume', label: 'Annual data volume processed', options: ['Under 1TB', '1–10TB', '10–100TB', '100TB+', 'Classified'] },
  { id: 'jurisdictions', label: 'Primary regulatory jurisdictions', options: ['United States', 'United Kingdom', 'India', 'European Union', 'Multi-jurisdiction (3+)', 'Global'] },
  { id: 'industry', label: 'Industry sector', options: ['Financial Services', 'Healthcare', 'Legal', 'Technology', 'Government / Defence', 'Other regulated industry'] },
  { id: 'exposure', label: 'Estimated annual regulatory exposure', options: ['Under $1M', '$1M–$10M', '$10M–$100M', '$100M+', 'Prefer not to disclose'] },
  { id: 'email', label: 'Decision-maker email', type: 'email', hint: 'cto@institution.com' },
];
const PLANS = ['Growth', 'Shield', 'Sovereign'];

export type Answers = Record<string, string>;

// Only the choices we offer, one line each and a sensible length, so nobody can bend the email into something else.
export function check(plan: unknown, answers: unknown): Answers | null {
  if (!PLANS.includes(plan as string) || typeof answers !== 'object' || !answers) return null;
  const out: Answers = {};
  for (const q of QUESTIONS) {
    const raw = (answers as Record<string, unknown>)[q.id];
    if (typeof raw !== 'string') return null;
    const value = raw.replace(/[\p{Cc}\p{Cf}\u2028\u2029]+/gu, ' ').trim();
    if (!value || value.length > 200) return null;
    if (q.options && !q.options.includes(value)) return null;
    if (q.type === 'email' && !/^[^\s@,;<>()"]{1,64}@[^\s@,;<>()"]{1,100}\.[^\s@.,;<>()"]{2,24}$/.test(value)) return null;
    out[q.id] = value;
  }
  return out;
}

export const subject = (plan: string, a: Answers) => `StarkAI request: ${plan}, ${a.company}`;
export const letter = (plan: string, a: Answers) => [`Plan: ${plan}`, ...QUESTIONS.map(q => `${q.label}: ${a[q.id] ?? ''}`)].join('\n');

// Ready-written emails, for when the site can't send one by itself.
export const mailto = (plan: string, a: Answers) => `mailto:${INBOX}?subject=${encodeURIComponent(subject(plan, a))}&body=${encodeURIComponent(letter(plan, a).replace(/\n/g, '\r\n'))}`; // mail apps expect this line ending
export const gmail = (plan: string, a: Answers) => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(INBOX)}&su=${encodeURIComponent(subject(plan, a))}&body=${encodeURIComponent(letter(plan, a))}`;
