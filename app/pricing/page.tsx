import type { Metadata } from 'next';
import Link from 'next/link';
import SmoothScroll from '../_home/SmoothScroll';
import h from '../_home/home.module.css';
import { detect, PATTERNS } from '../lib/detect';
import { POLICIES } from '../lib/policies';
import { REGIONS, RULES } from '../lib/rules';
import { OTHER, SCORE } from '../lib/score';
import { CASES } from '../../tests/cases';
import Ask from './Ask';
import Plans from './Plans';
import { HIPAA, money, SHIELD } from './data';
import s from './pricing.module.css';
import Questions from './Questions';
import { INBOX } from './request';
import Speed from './Speed';

export const metadata: Metadata = {
  title: 'StarkAI pricing: price of protection, not of a breach',
  description: 'Four plans for checking what your team gives to AI against the rules in India, the UK and the US. Starter is free.',
  openGraph: { title: 'StarkAI pricing', description: 'Price of protection. Not of a breach.', type: 'website' },
};

// Every figure on this page is either a plan price, counted from the code when the page is built, or linked to its source.
const years = Math.floor(HIPAA.most / SHIELD);
const rules = new Set([...REGIONS.flatMap(r => Object.values(RULES[r]).map(x => x.name)), ...REGIONS.flatMap(r => POLICIES[r].map(x => x.name))]).size;
const direct = !!process.env.RESEND_API_KEY; // set in the hosting settings; see the README
const passed = CASES.filter(c => detect(c.text).map(f => f.what).join() === c.want.join()).length;

const FACTS: [React.ReactNode, string][] = [
  [REGIONS.length, 'regions covered: India, the UK and the US'],
  [rules, 'rules checked, each linked to its source'],
  [PATTERNS, 'kinds of leak found by pattern'],
  [`${passed} of ${CASES.length}`, 'pattern tests passed when this page was built'],
  ['0 bytes', 'of your text uploaded'],
  [<Speed key="speed" />, 'to check our sample, timed on your device just now'],
];

const COSTS = [
  { name: 'Maximum GDPR fine', cost: '€20M or 4%', more: 'of worldwide yearly turnover, whichever is higher.', url: 'https://gdpr-info.eu/art-83-gdpr/', from: 'GDPR, Article 83' },
  { name: 'Compliance counsel, a year', cost: '$159,670', more: 'The median pay for one US lawyer in May 2025.', url: 'https://www.bls.gov/ooh/legal/lawyers.htm', from: 'US Bureau of Labor Statistics' },
  { name: 'HIPAA fine, per violation', cost: `${money(HIPAA.least)} to ${money(HIPAA.most)}`, more: 'It rises from an honest mistake to neglect nobody fixed.', url: HIPAA.url, from: '45 CFR 102.3' },
];

const FAQS = [
  { q: 'Does my data ever leave my servers?', a: 'No. StarkAI checks your text and files inside your browser. The optional check for meaning runs on your own hardware with Ollama. Nothing you check is sent to us or to any third party, and none of it is used to train AI.' },
  { q: 'How is this different from Vanta or Drata?', a: 'Vanta and Drata help a company earn and keep certificates such as SOC 2. StarkAI checks the words themselves, before they are sent to an AI. They look at how the company is run. This is the seatbelt.' },
  { q: 'Can I cancel anytime?', a: 'That is the plan: no contracts, no lock-in, cancel from your dashboard, and take a full export of your audit history with you. Paid plans aren’t on sale yet, so there is nothing to cancel today.' },
  { q: 'What laws does StarkAI cover?', a: `${rules} rules today. US: HIPAA, CCPA, COPPA, CAN-SPAM, FINRA, the FTC Safeguards Rule and PCI DSS. UK: UK GDPR, PECR, FCA and PCI DSS. India: DPDP Act, RBI, SEBI, CERT-In, Aadhaar and SPDI rules. It checks one or a few points of each, not the whole law. More are planned.` },
  { q: 'How accurate is the AI analysis?', a: `We wrote ${SCORE.bad + SCORE.fine} messages the model had never seen. ${SCORE.model} caught ${SCORE.caught} of the ${SCORE.bad} that break a rule, and wrongly flagged ${SCORE.alarms} of the ${SCORE.fine} harmless ones. ${OTHER.model} also caught ${OTHER.caught}, with ${OTHER.alarms} false alarm, but it is slower. This is a small test, not a promise, so a person should check what it finds. Sovereign is planned to include a model tuned to your own rules.` },
  { q: 'Is there a setup fee?', a: 'None. Starter is free. Growth and Shield are planned with a 14-day free trial and no credit card. Sovereign pricing is planned to be all-inclusive, with a dedicated onboarding engineer.' },
];

export default function Pricing() {
  return (
    <div className={h.desk}>
      <SmoothScroll />
      <header className={h.top}>
        <Link href="/" className={h.logo}>StarkAI</Link>
        <nav aria-label="Main">
          <a href="#plans" data-wide>Plans</a>
          <a href="#compare" data-wide>Compare</a>
          <a href="#questions" data-mid>Questions</a>
          <Link href="/">Run an audit</Link>
        </nav>
      </header>
      <main>
        <section className={s.hero} id="top" data-frame>
          <div className={h.pitch}>
            <h1>Price of protection. Not of a breach.</h1>
            <p>One compliance fine can cost more than ten years of StarkAI. The largest fine for one HIPAA violation is {money(HIPAA.most)}. Shield, our top listed plan, costs {money(SHIELD)} a year. The math isn’t complicated.</p>
            <div className={h.actions}><a className={h.primary} href="#plans">See the plans</a><Link className={h.quiet} href="/">Start free</Link></div>
          </div>
          <figure className={s.math}>
            <div className={s.grid} style={{ '--n': years } as React.CSSProperties} role="img" aria-label={`${years} boxes, one for each year of Shield that a ${money(HIPAA.most)} fine would pay for. One box is lit.`}>
              {Array.from({ length: years }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}
              <span className={s.beam} />
            </div>
            <figcaption>
              <p><b>{money(HIPAA.most)}</b><span>The most one HIPAA violation can cost. <a href={HIPAA.url} target="_blank" rel="noreferrer">See the rule</a></span></p>
              <p><b>{years} years</b><span>of Shield for the same money. The yellow box is one year.</span></p>
            </figcaption>
          </figure>
        </section>

        <Plans direct={direct} />

        <section className={`${h.books} ${s.compare}`} id="compare" data-frame>
          <h2>What you’re comparing against</h2>
          <div className={`${h.screens} ${s.costs}`}>
            {COSTS.map(c => (
              <article key={c.name}>
                <h3>{c.name}</h3>
                <b>{c.cost}</b>
                <p>{c.more}</p>
                <a href={c.url} target="_blank" rel="noreferrer">{c.from}</a>
              </article>
            ))}
            <article data-ours>
              <h3>StarkAI Sovereign, a year</h3>
              <b>Custom</b>
              <p>Planned to cost a fraction of the fines it helps you avoid.</p>
              <a href="#plans">See what’s in it</a>
            </article>
          </div>
          <dl className={s.facts}>{FACTS.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </section>

        <section className={s.questions} id="questions" data-frame>
          <h2>Questions we get asked</h2>
          <Questions items={FAQS} />
        </section>
      </main>
      <footer className={`${h.end} ${s.end}`} data-frame>
        <h2>Shield your company.</h2>
        <p className={s.last}>Start free. Upgrade when you’re ready. Catch the problem before it becomes a fine.</p>
        <div className={h.actions}>
          <Link className={h.primary} href="/">Start for free</Link>
          <Ask plan="Sovereign" direct={direct} className={h.quiet}>Request Governance Audit</Ask>
        </div>
        <p>No credit card. The 14-day trial and paid plans are planned, not on sale. Not legal advice. Write to <a href={`mailto:${INBOX}`}>{INBOX}</a> or go <Link href="/">back to the audit</Link>.</p>
      </footer>
    </div>
  );
}
