import { detect } from '../lib/detect';
import { SCORE } from '../lib/score';
import { CASES } from '../../tests/cases';
import Marked from './Marked';
import s from './home.module.css';

const METHODS = [
  ['Proven with maths', 'Card numbers, Aadhaar and IBANs. Each has a check digit, so we do the sum.'],
  ['Matched by shape', 'PANs, Social Security and NI numbers, access keys, emails and phones.'],
  ['Read from the words around it', 'Passwords, card security codes and bank accounts.'],
  ['Read for meaning, if you turn it on', `${SCORE.model} on your own computer caught ${SCORE.caught} of ${SCORE.bad} messages it had never seen, with ${SCORE.alarms} false alarms in ${SCORE.fine} harmless ones.`],
];

// Every line here is run through the real detector when the page is built.
export default function Proof() {
  const lines = CASES.map(c => {
    const found = detect(c.text);
    return { ...c, found, pass: found.map(f => f.what).join() === c.want.join() };
  });
  const passed = lines.filter(l => l.pass).length;
  const list = (title: string, some: typeof lines) => (
    <div>
      <h3>{title}</h3>
      <ul>{some.map(l => (
        <li key={l.text}>
          <svg viewBox="0 0 20 20" role="img" aria-label={l.pass ? 'Passed' : 'Failed'} data-pass={l.pass || undefined}><path d={l.pass ? 'M3 11l5 5L17 4' : 'M4 4l12 12M16 4L4 16'} /></svg>
          <div><code><Marked text={l.text} findings={l.found} /></code><small>{l.why[0].toUpperCase() + l.why.slice(1)}</small></div>
        </li>
      ))}</ul>
    </div>
  );
  return (
    <section className={s.proof} id="tests" data-frame>
      <div className={s.why}>
        <h2>We audit the auditor too.</h2>
        <p className={s.lead}>A tool that flags everything is as useless as one that misses everything. {passed} of these {lines.length} test lines pass, and they ran on the same code you just used.</p>
        <div>
          {METHODS.map(([name, text]) => <div key={name}><h3>{name}</h3><p>{text}</p></div>)}
          <div className={s.limits}>
            <h3>What it can’t do yet</h3>
            <p>Names, addresses, audio and video. It can misread handwriting, and the model can be wrong. A clean sheet means nothing was found, not that you are compliant.</p>
          </div>
        </div>
      </div>
      <div className={s.cases}>
        {list('Must catch', lines.filter(l => l.want.length))}
        {list('Must leave alone', lines.filter(l => !l.want.length))}
      </div>
    </section>
  );
}
