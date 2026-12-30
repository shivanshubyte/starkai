'use client';
import { useState } from 'react';
import s from './pricing.module.css';

export default function Questions({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className={s.answers}>
      {items.map((x, i) => (
        <div key={x.q} data-open={i === open || undefined}>
          <h3><button aria-expanded={i === open} aria-controls={`answer-${i}`} onClick={() => setOpen(i === open ? -1 : i)}>{x.q}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14" /></svg></button></h3>
          <div id={`answer-${i}`} inert={i !== open}><p>{x.a}</p></div>
        </div>
      ))}
    </div>
  );
}
