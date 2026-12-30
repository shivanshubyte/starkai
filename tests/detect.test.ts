import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detect, iban, luhn, mask, verhoeff } from '../app/lib/detect.ts';
import { CASES } from './cases.ts';

for (const c of CASES) test(`${c.want.length ? 'finds' : 'leaves alone'}: ${c.why}`, () => assert.deepEqual(detect(c.text).map(f => f.what), c.want));

test('check digits: any single wrong digit is caught', () => {
  for (const [value, ok] of [['4111111111111111', luhn], ['999941057058', verhoeff]] as const) {
    assert.ok(ok(value));
    for (let i = 0; i < value.length; i++) for (let d = 0; d < 10; d++) if (+value[i] !== d) assert.ok(!ok(value.slice(0, i) + d + value.slice(i + 1)));
  }
  assert.ok(iban('GB82 WEST 1234 5698 7654 32'));
});

test('the record never holds a full value', () => {
  for (const c of CASES) for (const f of detect(c.text)) {
    const value = c.text.slice(f.start, f.end);
    assert.equal(f.masked.length, value.length);
    assert.ok(f.masked !== value && [...f.masked].filter((c, i) => c === value[i] && /[^X\s-]/.test(c)).length <= 4, f.masked);
  }
  assert.equal(mask('card', '4111 1111 1111 1111'), 'XXXX XXXX XXXX 1111');
});

test('long text stays fast', () => {
  const began = performance.now();
  detect(('Paid 4111 1111 1111 1111 by a.b@example.com. ' + '1'.repeat(40) + ' ' + 'A1'.repeat(60) + '\n').repeat(400));
  assert.ok(performance.now() - began < 500);
});
