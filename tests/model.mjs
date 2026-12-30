// Runs test messages through the model in Ollama on this computer: npm run test:model [model name] [unseen or practice] [region]
import { findModel, judge, release } from '../app/lib/judge.ts';
import { POLICIES } from '../app/lib/policies.ts';
import { MEANINGS } from './meanings.ts';
import { UNSEEN } from './unseen.ts';

const model = process.argv[2] || await findModel();
if (!model) { console.error('No model found. Start Ollama and run: ollama pull llama3'); process.exit(1); }
const all = (process.argv[3] === 'practice' ? MEANINGS : UNSEEN).filter(m => !process.argv[4] || m.region === process.argv[4]);
const bad = all.filter(m => m.want.length), fine = all.filter(m => !m.want.length);
let caught = 0, right = 0, alarms = 0, extra = 0;
const times = [];
for (const m of all) {
  const { found, ms } = await judge([{ where: '', text: m.text }], POLICIES[m.region], model);
  const ids = [...new Set(found.map(f => f.policy.id))], ok = m.want.length ? ids.some(i => m.want.includes(i)) : !ids.length;
  times.push(ms);
  if (m.want.length) extra += ids.filter(i => !m.want.includes(i)).length;
  if (m.want.length) { caught += !!ids.length; right += ok; } else alarms += !!ids.length;
  console.log(`${ok ? 'ok  ' : 'MISS'} ${m.region.padEnd(5)} want ${m.want.join() || 'none'}, got ${ids.join() || 'none'}${found[0] ? ` "${found[0].quote.slice(0, 40)}"` : ''} | ${m.text.slice(0, 70)}${ok ? '' : `\n       ${found.map(f => `${f.policy.id}: "${f.quote}" ${f.why}`).join('\n       ')}`}`);
}
await release(model);
times.sort((a, b) => a - b);
console.log(`\n${model}: caught ${caught} of ${bad.length} messages that break a rule (${right} with the right rule), ${alarms} false alarms in ${fine.length} harmless ones, ${extra} extra rules named, ${(times[times.length >> 1] / 1000).toFixed(1)} s for a typical message.`);
