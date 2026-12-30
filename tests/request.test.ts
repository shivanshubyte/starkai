import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { POST } from '../app/api/request/route.ts';
import { check, gmail, INBOX, letter, mailto } from '../app/pricing/request.ts';

const good = { company: 'Test & Sons Bank', volume: '1–10TB', jurisdictions: 'India', industry: 'Healthcare', exposure: '$1M–$10M', email: 'cto@example.com' };
const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; delete process.env.RESEND_API_KEY; });

let ip = 0;
const send = (body: unknown, headers: Record<string, string> = {}) => POST(new Request('https://stark.test/api/request', { method: 'POST', headers: { origin: 'https://stark.test', host: 'stark.test', 'x-forwarded-for': `10.0.0.${ip++}`, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
const ask = (more = {}) => ({ plan: 'Growth', answers: good, id: 'abcdef-123456', ...more });
type Sent = { to: string[]; reply_to: string; subject: string; text: string };
function resend(status = 200) {
  const calls: { url: string; headers: Record<string, string>; body: Sent }[] = [];
  process.env.RESEND_API_KEY = 're_test';
  globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) }); return Response.json({}, { status }); }) as typeof fetch;
  return calls;
}

test('a good request reaches the StarkAI inbox, and a reply goes to the person who asked', async () => {
  const calls = resend(), res = await send(ask());
  assert.deepEqual([res.status, await res.json()], [200, { sent: true }]);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body.to, ['stark.ai.shield@gmail.com']);
  assert.equal(calls[0].body.reply_to, 'cto@example.com');
  assert.match(calls[0].body.subject, /Growth, Test & Sons Bank/);
  assert.equal(calls[0].headers['Idempotency-Key'], 'abcdef-123456');
  for (const v of Object.values(good)) assert.ok(calls[0].body.text.includes(v));
});

test('nobody can change where it goes, or slip extra lines in', async () => {
  const calls = resend();
  await send(ask({ to: 'someone@else.com', answers: { ...good, to: 'someone@else.com', company: 'Acme\r\nBcc: x@y.com\u2028hello' } }));
  assert.deepEqual(calls[0].body.to, [INBOX]);
  assert.ok(!/[\r\n\u2028]/.test(calls[0].body.subject));
  assert.equal(calls[0].body.text.split('\n').length, letter('Growth', good).split('\n').length + 2);
});

test('bad requests are refused and send nothing', async () => {
  const calls = resend();
  const cases: [unknown, number, Record<string, string>?][] = [
    ['not json', 400], ['null', 400], [ask({ plan: 'Gold' }), 400], [ask({ id: 5 }), 400], [ask({ answers: { ...good, volume: 'lots' } }), 400], [ask({ answers: { ...good, email: 'a@b.com, c@d.com' } }), 400],
    [ask({ answers: { ...good, company: ' ' } }), 400], [ask({ answers: { ...good, company: 'x'.repeat(300) } }), 400], ['x'.repeat(5000), 413], [ask(), 403, { origin: 'https://evil.test' }], [ask(), 403, { origin: 'null' }],
  ];
  for (const [body, status, headers] of cases) assert.equal((await send(body, headers)).status, status, JSON.stringify(body).slice(0, 90));
  assert.equal((await send(ask({ website: 'http://spam' }))).status, 200); // a bot is told it worked
  assert.equal(calls.length, 0);
});

test('the same address cannot send again and again', async () => {
  const calls = resend(), from = { 'x-forwarded-for': '10.9.9.9' };
  const all = [];
  for (let i = 0; i < 7; i++) all.push((await send(ask(), from)).status);
  assert.deepEqual(all, [200, 200, 200, 200, 200, 429, 429]);
  assert.equal(calls.length, 5);
});

test('it never claims to have sent when it did not', async () => {
  assert.equal((await send(ask())).status, 503); // no key yet
  const log = console.error, lines: string[] = [];
  console.error = (...a) => lines.push(a.join(' '));
  resend(401);
  const res = await send(ask());
  console.error = log;
  assert.deepEqual([res.status, await res.json()], [502, { sent: false }]);
  assert.ok(lines.length === 1 && !/cto@|Sons|re_test/.test(lines[0]));
});

test('the ready-written email carries every answer', () => {
  const a = check('Shield', good)!, m = new URL(mailto('Shield', a)), g = new URL(gmail('Shield', a));
  assert.equal(m.pathname, INBOX);
  assert.equal(m.searchParams.get('body'), letter('Shield', a).replace(/\n/g, '\r\n'));
  assert.equal(g.searchParams.get('to'), INBOX);
  assert.equal(g.searchParams.get('body'), letter('Shield', a));
});
