'use client';
import { useState } from 'react';
import Link from 'next/link';
import h from '../_home/home.module.css';
import Ask from './Ask';
import { money, PLANS, type Plan } from './data';
import s from './pricing.module.css';

const Mark = ({ today }: { today?: boolean }) => (
  <svg viewBox="0 0 20 20" role="img" aria-label={today ? 'Works today' : 'Planned'} data-today={today || undefined}>{today ? <path d="M3 11l5 5L17 4" /> : <circle cx="10" cy="10" r="6" />}</svg>
);

function Price({ plan, annual }: { plan: Plan; annual: boolean }) {
  if (!plan.price) return <div className={s.cost}><p className={s.price}>Custom</p><p className={s.billed}>{plan.note}</p></div>;
  if (!plan.price.monthly) return <div className={s.cost}><p className={s.price}>Free</p><p className={s.billed}>No card needed</p></div>;
  const now = annual ? plan.price.annual : plan.price.monthly;
  return (
    <div className={s.cost}>
      <p className={s.price}>
        <span className={h.hidden}>{money(now)} a month</span>
        <span aria-hidden="true">$<span className={s.roll} data-annual={annual || undefined}><span>{plan.price.monthly}</span><span>{plan.price.annual}</span></span></span>
      </p>
      <p className={s.billed}>a month, {annual ? `billed ${money(plan.price.annual * 12)} a year` : 'billed monthly'}</p>
    </div>
  );
}

export default function Plans({ direct }: { direct: boolean }) {
  const [annual, setAnnual] = useState(false);
  return (
    <section className={s.plans} id="plans" data-frame>
      <div className={s.head}>
        <h2>Four plans. The first is free.</h2>
        <p>Paid plans aren’t on sale yet. <span><Mark today /> Works today</span> <span><Mark /> Planned</span></p>
        <div className={s.billing} role="group" aria-label="Billing">
          <button aria-pressed={!annual} onClick={() => setAnnual(false)}>Monthly</button>
          <button aria-pressed={annual} onClick={() => setAnnual(true)}>Annual <small>Save up to 20%</small></button>
        </div>
      </div>
      <div className={s.files}>
        {PLANS.map(plan => (
          <article key={plan.name} data-dark={!plan.price || undefined}>
            <header><h3>{plan.name}</h3>{plan.badge && <span>{plan.badge}</span>}</header>
            <div className={s.sheet}>
              <Price plan={plan} annual={annual} />
              <p className={s.about}>{plan.about}</p>
              {!plan.price ? <Ask plan={plan.name} direct={direct} className={h.primary}>Request Governance Audit</Ask>
                : plan.price.monthly ? <Ask plan={plan.name} direct={direct} className={h.run}>Request 14-day trial</Ask>
                : <Link className={h.run} href="/">Start free</Link>}
              <ul>
                {plan.features.map(f => <li key={f.name}><Mark today={f.today} /><div><b>{f.name}</b><span>{f.detail}</span></div></li>)}
              </ul>
              <p className={s.small}>{plan.without.length > 0 && <>Not included: {plan.without.join(', ')}. </>}Planned around {plan.around.join(', ')}.</p>
            </div>
          </article>
        ))}
      </div>
      <p className={s.foot}>“Planned around” names the standards a plan is meant to help with. StarkAI is not certified to any of them yet.</p>
    </section>
  );
}
