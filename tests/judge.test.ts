import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { detect } from '../app/lib/detect.ts';
import { findModel, judge, passages, sentences, veil } from '../app/lib/judge.ts';
import { POLICIES, STORIES } from '../app/lib/policies.ts';
import { REGIONS } from '../app/lib/rules.ts';
import { MEANINGS } from './meanings.ts';
import { UNSEEN } from './unseen.ts';

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; });

// Stands in for Ollama: `say` gets the prompt and returns the model's answer.
const seen: string[] = [];
function fake(say: (prompt: string) => object) {
  seen.length = 0;
  globalThis.fetch = (async (_: string, init: RequestInit) => {
    init.signal?.throwIfAborted();
    const prompt = JSON.parse(String(init.body)).messages[0].content;
    seen.push(prompt);
    return Response.json({ message: { content: JSON.stringify(say(prompt)) } });
  }) as typeof fetch;
}
const run = (text: string, region: 'India' | 'UK' | 'US' = 'UK') => judge([{ where: '', text }], POLICIES[region], 'llama3');

test('sentences keep their exact place in the text', () => {
  const text = 'Ask Dr. Rao first.  Then call "Tom." Pay 3.5 percent.\n\n- second para?\nYes! ok';
  for (const s of sentences(text)) assert.equal(text.slice(s.start, s.start + s.text.length), s.text);
  assert.deepEqual(sentences(text).map(s => s.text), ['Ask Dr. Rao first.', 'Then call "Tom."', 'Pay 3.5 percent.', '- second para?', 'Yes! ok']);
  assert.equal(passages(text).length, 2);
  const long = 'word '.repeat(2000);
  assert.ok(passages(long).every(p => p.every(l => l.text.length <= 900 && long.slice(l.start, l.start + l.text.length) === l.text)));
});

test('the quote is copied from the text, whatever number the model gives', async () => {
  for (const sentence of [1, 2, 0, 99, -3]) {
    fake(p => (p.startsWith('Rule:') ? { sentence } : { reason: 'r', violation: true, rule: 'UK3' }));
    const text = 'Our bond is new. It pays a guaranteed 12 percent.', { found } = await run(text);
    assert.equal(found.length, 1);
    assert.equal(text.slice(found[0].start, found[0].end), found[0].quote);
    assert.equal(found[0].policy.id, 'UK3');
  }
});

test('an unknown rule, an empty rule or no violation reports nothing', async () => {
  for (const answer of [{ violation: true, rule: 'XX9' }, { violation: true, rule: '' }, { violation: false, rule: 'UK3' }]) {
    fake(() => ({ reason: 'r', ...answer }));
    assert.equal((await run('A plain line of text.')).found.length, 0);
  }
});

test('leaked numbers never reach the model, and are not reported twice', async () => {
  fake(p => ({ reason: 'r', violation: p.includes('[removed]'), rule: 'UK1' }));
  const { found } = await run('Reply to Tom Hale. His NI number is AB 12 34 56 C and his card is 4111 1111 1111 1111. Tell him it is ready.');
  assert.equal(found.length, 0);
  assert.ok(seen.length === 2 && seen.every(p => !/4111|34 56/.test(p)));
  fake(() => ({ reason: 'r', violation: true, rule: 'UK3' })); // a different kind of rule still counts
  assert.equal((await run('Tell card 4111 1111 1111 1111 it always doubles.')).found.length, 1);
});

test('a long file says how much was read', async () => {
  fake(() => ({ reason: 'r', violation: false, rule: '' }));
  const v = await run('This is an ordinary line of work text.\n\n'.repeat(1000));
  assert.ok(v.read <= 12_000 && v.read > 11_000 && v.total > 30_000);
});

test('stopping early gives an error, never a clean result', async () => {
  fake(() => ({ reason: 'r', violation: false, rule: '' }));
  const stop = new AbortController();
  stop.abort();
  await assert.rejects(judge([{ where: '', text: 'Hello there.' }], POLICIES.UK, 'llama3', () => {}, stop.signal));
});

test('finds a Llama first, skips models that cannot chat, and copes with no Ollama', async () => {
  const list = (names: [string, string[]?][]) => { globalThis.fetch = (async () => Response.json({ models: names.map(([name, capabilities], i) => ({ name, capabilities, size: i })) })) as typeof fetch; };
  list([['nomic-embed-text', ['embedding']], ['qwen3.5:9b', ['completion']], ['llama3:latest', ['completion']]]);
  assert.equal(await findModel(), 'llama3:latest');
  list([['nomic-embed-text', ['embedding']], ['qwen3.5:9b', ['completion']]]);
  assert.equal(await findModel(), 'qwen3.5:9b');
  list([]);
  assert.equal(await findModel(), null);
  globalThis.fetch = (async () => { throw new TypeError('Failed to fetch'); }) as typeof fetch;
  assert.equal(await findModel(), null);
});

test('quotes are masked before they reach the record', () => {
  const shown = veil('Card 4111 1111 1111 1111, mail a.b@example.com, password is Tiger$991.');
  assert.ok(!/4111|a\.b@|Tiger/.test(shown), shown);
});

test('rules and test messages are complete', () => {
  const ids = REGIONS.flatMap(r => POLICIES[r].map(p => p.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const r of REGIONS) { assert.ok(POLICIES[r].every(p => p.url.startsWith('https://'))); assert.equal(detect(STORIES[r]).length, 1); }
  for (const m of [...MEANINGS, ...UNSEEN]) { assert.ok(m.want.every(w => POLICIES[m.region].some(p => p.id === w))); assert.equal(detect(m.text).length, 0, m.text); }
  assert.ok(!UNSEEN.some(u => MEANINGS.some(m => m.text === u.text)));
});
