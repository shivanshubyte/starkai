'use client';
import { useEffect, useRef, useState } from 'react';
import s from './home.module.css';

const STEPS = [
  ['Read', 'Every file becomes plain text inside your browser tab. Nothing is uploaded.'],
  ['Find', 'One pass cuts through every page. Anything shaped like a card, an ID or a password lights up.'],
  ['Prove', 'Two numbers, both 16 digits. Double every second digit, take 9 off anything above 9, and turn the dial by the result. A valid card always lands on 0.'],
  ['Black out', 'The card is sealed, all but its last four digits. The order number is left alone.'],
  ['Record', 'The text collapses into a fingerprint that proves what was checked, with one line for each leak.'],
];

export default function Steps({ hash }: { hash: string }) {
  const section = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), bar = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = section.current!, view = canvas.current!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let scene: import('./scene').Scene | null = null, frame = 0, alive = true, near = false, now = -1, last = 0;
    const point: [number, number] = [0, 0], aim: [number, number] = [0, 0];

    const target = () => {
      const r = el.getBoundingClientRect();
      return -r.top / (r.height - innerHeight);
    };
    const tick = (time: number) => {
      const dt = Math.min(0.05, (time - last) / 1000 || 0.016), goal = Math.min(1, Math.max(-0.2, target()));
      last = time;
      const at = Math.min(STEPS.length - 1, Math.max(0, Math.floor(goal * STEPS.length)));
      setStep(at);
      // With reduced motion the scene shows one still picture for each step.
      now = calm ? [0.17, 0.3, 0.585, 0.79, 1][at] : now < -0.5 ? goal : now + (goal - now) * (1 - Math.exp(-dt * 9));
      for (const i of [0, 1]) point[i] += (aim[i] - point[i]) * (1 - Math.exp(-dt * 4));
      if (bar.current) bar.current.style.transform = `scaleY(${Math.max(0, calm ? (at + 1) / STEPS.length : now)})`;
      scene?.draw(now, calm ? 1 : time / 1000, point);
      frame = near ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => { if (!calm && e.pointerType === 'mouse') { aim[0] = e.clientX / innerWidth * 2 - 1; aim[1] = e.clientY / innerHeight * 2 - 1; } };
    const size = new ResizeObserver(() => scene?.resize());
    const start = async () => {
      const { createScene } = await import('./scene');
      const made = alive ? await createScene(view, hash).catch(() => null) : null;
      if (!alive) return;
      scene = made;
      scene?.resize();
      size.observe(view);
    };
    let begun = false;
    const watch = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (near && !begun) { begun = true; start(); }
      if (near && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    }, { rootMargin: '60% 0px' });
    const lost = (e: Event) => { e.preventDefault(); scene = null; };
    const back = () => { if (alive) start(); };
    view.addEventListener('webglcontextlost', lost);
    view.addEventListener('webglcontextrestored', back);
    watch.observe(el);
    addEventListener('pointermove', move);
    return () => {
      alive = false;
      near = false;
      cancelAnimationFrame(frame);
      watch.disconnect();
      size.disconnect();
      removeEventListener('pointermove', move);
      view.removeEventListener('webglcontextlost', lost);
      view.removeEventListener('webglcontextrestored', back);
    };
  }, [hash]);

  return (
    <section className={s.how} id="how" ref={section} data-frame>
      <div className={s.stage}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className={s.telling}>
          <h2>How an audit runs</h2>
          <div className={s.steps}>
            <i ref={bar} aria-hidden="true" />
            <ol>{STEPS.map(([name, text], i) => <li key={name} data-on={i === step || undefined}><h3>{name}</h3><p><span>{text}</span></p></li>)}</ol>
          </div>
        </div>
      </div>
    </section>
  );
}
