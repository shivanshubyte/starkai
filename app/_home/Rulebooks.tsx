'use client';
import { useEffect, useRef, useState } from 'react';
import type { Kind } from '../lib/detect';
import { LAND } from '../lib/land';
import { LEAKS, RULES, type Region } from '../lib/rules';
import s from './home.module.css';

// In map order, west to east, so each signal drops straight onto its screen.
const PLACES: { region: Region; lon: number; lat: number }[] = [
  { region: 'US', lon: -98, lat: 39 }, { region: 'UK', lon: -1.5, lat: 53 }, { region: 'India', lon: 78, lat: 22 },
];
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOISE = '0123456789ABCDEF#%&/<>=+';

// Text that decodes from left to right. Undecoded letters keep their space, so nothing moves.
function Decode({ text, wait, live }: { text: string; wait: number; live: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const [done, hot, rest] = [...ref.current!.children] as HTMLElement[];
    const show = (n: number) => {
      done.textContent = text.slice(0, n);
      hot.textContent = [...text.slice(n, n + 9)].map(c => (c === ' ' ? c : NOISE[Math.floor(Math.random() * NOISE.length)])).join('');
      rest.textContent = text.slice(n + 9);
    };
    if (calm() || !live) return show(calm() ? text.length : 0);
    let frame = 0;
    const began = performance.now() + wait;
    const tick = (now: number) => {
      const n = Math.max(0, Math.floor((now - began) / 9));
      show(Math.min(n, text.length));
      if (n < text.length) frame = requestAnimationFrame(tick);
    };
    show(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, wait, live]);
  return <span ref={ref} aria-hidden="true"><span>{text}</span><span className={s.hot} /><span className={s.unread} /></span>;
}

export default function Rulebooks() {
  const [kind, setKind] = useState<Kind>('card');
  const [live, setLive] = useState(false);
  const map = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), keys = useRef<HTMLDivElement>(null);
  const sent = useRef(0);

  useEffect(() => { sent.current = performance.now(); }, [kind, live]);

  useEffect(() => {
    const el = canvas.current!, box = map.current!, g = el.getContext('2d')!;
    const still = calm();
    const dots: [number, number][] = [];
    LAND.rows.forEach((hex, r) => { for (let c = 0; c < LAND.cols; c++) if (parseInt(hex[c >> 2], 16) & (8 >> (c & 3))) dots.push([c, r]); });
    const base = document.createElement('canvas'), ink = base.getContext('2d')!;
    let w = 0, h = 0, up = 0, side = 0, rows = 0, step = 0, big = 1, foot = 0, frame = 0, near = false;
    const spot = (lon: number, lat: number) => [side + ((lon - LAND.west) / LAND.step + 0.5) * step, ((LAND.north - lat) / LAND.step + 0.5) * step * 1.12] as const;

    const size = () => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      w = box.clientWidth;
      if (innerWidth > 960) { // the page gives the map its height; fit the land inside it
        box.style.height = '';
        h = box.clientHeight;
        foot = h * 0.12;
        rows = 42; // stops just south of India, so the countries that matter are larger
        step = Math.min(w / LAND.cols, (h - foot) / rows / 1.12);
      } else {
        step = w / LAND.cols;
        foot = 20;
        rows = LAND.rows.length;
        h = rows * step * 1.12 + foot;
        box.style.height = `${h}px`;
      }
      side = (w - LAND.cols * step) / 2;
      big = w < 700 ? 2 : 1; // small screens get fewer, larger dots
      up = keys.current!.offsetHeight + 18; // the canvas also covers the keys, so a signal can start at one
      el.style.top = `${-up}px`;
      el.style.height = `${h + up}px`;
      for (const c of [el, base]) { c.width = w * ratio; c.height = (h + (c === el ? up : 0)) * ratio; c.getContext('2d')!.setTransform(ratio, 0, 0, ratio, 0, c === el ? up * ratio : 0); }
      ink.fillStyle = '#4f8f76';
      for (const [c, r] of dots) { if (c % big || r % big || r >= rows) continue; ink.beginPath(); ink.arc(side + (c + 0.5) * step, (r + 0.5) * step * 1.12, step * 0.27 * big, 0, 7); ink.fill(); }
    };

    const draw = (time: number) => {
      const t = still ? 9 : (time - sent.current) / 1000;
      g.clearRect(0, -up, w, h + up);
      g.globalAlpha = 0.62;
      g.drawImage(base, 0, 0, w, h);
      g.globalAlpha = 1;
      const spots = PLACES.map(p => spot(p.lon, p.lat));

      // Rings of light spread over the land from each country
      const reach = (t - 0.5) * w * 0.3, fade = Math.max(0, 1 - (t - 0.5) / 1.5), core = w * 0.05;
      for (const [c, r] of dots) {
        if (c % big || r % big || r >= rows) continue;
        const x = side + (c + 0.5) * step, y = (r + 0.5) * step * 1.12;
        let glow = 0;
        spots.forEach(([sx, sy], i) => {
          const d = Math.hypot(x - sx, y - sy), arrived = smooth((t - 0.42 - i * 0.06) * 5);
          glow = Math.max(glow, arrived * Math.max(0, 1 - d / core) ** 1.2, reach > 0 ? fade * Math.max(0, 1 - Math.abs(d - reach) / (w * 0.035)) * 0.85 : 0);
        });
        if (glow < 0.03) continue;
        g.globalAlpha = glow;
        g.fillStyle = '#ffe14d';
        g.beginPath();
        g.arc(x, y, step * (0.27 + glow * 0.17) * big, 0, 7);
        g.fill();
      }

      // The signal: from the chosen leak, to each country, down to its screen
      const key = keys.current?.querySelector('[aria-pressed=true]')?.getBoundingClientRect(), at = box.getBoundingClientRect();
      const x0 = key ? key.left + key.width / 2 - at.left : w / 2, y0 = key ? key.bottom - at.top : 0;
      const wide = innerWidth > 960;
      spots.forEach(([x1, y1], i) => {
        const go = smooth((t - i * 0.06) / 0.55), mx = (x0 + x1) / 2, my = Math.min(y0, y1) + Math.abs(x1 - x0) * 0.04;
        const on = (u: number) => [(1 - u) ** 2 * x0 + 2 * u * (1 - u) * mx + u * u * x1, (1 - u) ** 2 * y0 + 2 * u * (1 - u) * my + u * u * y1] as const;
        const line = (from: number, to: number, width: number, color: string) => {
          if (to <= from) return;
          g.beginPath();
          for (let n = 0; n <= 40; n++) { const [x, y] = on(from + (to - from) * (n / 40)); if (n) g.lineTo(x, y); else g.moveTo(x, y); }
          g.lineWidth = width;
          g.strokeStyle = color;
          g.stroke();
        };
        g.globalAlpha = 1;
        g.lineCap = 'round';
        line(0, go, 1.2, 'rgba(255,225,77,.42)');
        if (go < 1) line(Math.max(0, go - 0.22), go, 3, '#ffe14d');
        const beat = still ? 0.4 : (time / 1900 + i / 3) % 1, live = smooth((go - 0.8) * 5);
        if (!still && go >= 1) { const u = (time / 2300 + i * 0.31) % 1, [x, y] = on(u); g.fillStyle = '#fff6c4'; g.globalAlpha = Math.sin(u * Math.PI); g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
        g.strokeStyle = '#ffe14d';
        g.lineWidth = 1.5;
        g.globalAlpha = live * (1 - beat);
        g.beginPath(); g.arc(x1, y1, 6 + beat * 26, 0, 7); g.stroke();
        g.globalAlpha = live;
        g.beginPath(); g.arc(x1, y1, 9, 0, 7); g.stroke();
        g.fillStyle = '#ffe14d';
        g.beginPath(); g.arc(x1, y1, 4, 0, 7); g.fill();
        if (!wide) return;
        const fall = smooth((t - 0.5 - i * 0.06) / 0.35), x2 = w * (i * 2 + 1) / 6, bend = h - foot * 0.55;
        const legs = [bend - y1, Math.abs(x2 - x1), h - bend];
        let left = fall * (legs[0] + legs[1] + legs[2]);
        g.beginPath();
        g.moveTo(x1, y1 + 9);
        const a = Math.min(left, legs[0]); g.lineTo(x1, Math.max(y1 + 9, y1 + a)); left -= a;
        if (left > 0) { const b = Math.min(left, legs[1]); g.lineTo(x1 + Math.sign(x2 - x1) * b, bend); left -= b; }
        if (left > 0) g.lineTo(x2, Math.min(h, bend + left));
        g.lineWidth = 1.5;
        g.stroke();
      });
      g.globalAlpha = 1;
      frame = near && !still ? requestAnimationFrame(draw) : 0;
    };
    const redraw = () => { if (!frame) frame = requestAnimationFrame(draw); };

    size();
    const grow = new ResizeObserver(() => { if (box.clientWidth !== w || (innerWidth > 960 && box.clientHeight !== h) || keys.current!.offsetHeight + 18 !== up) { size(); redraw(); } });
    grow.observe(box);
    const watch = new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) redraw(); });
    watch.observe(box);
    const begin = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLive(true); begin.disconnect(); } }, { threshold: 0.45 });
    begin.observe(box);
    const click = () => requestAnimationFrame(redraw);
    const row = keys.current!;
    row.addEventListener('click', click);
    return () => { cancelAnimationFrame(frame); grow.disconnect(); watch.disconnect(); begin.disconnect(); row.removeEventListener('click', click); };
  }, []);

  return (
    <section className={s.books} id="rules" data-frame>
      <h2>One leak, three rulebooks.</h2>
      <p className={s.lead}>The same mistake can break a different rule in each country. Pick a leak to send it to all three.</p>
      <div className={s.index} role="group" aria-label="Type of leak" ref={keys}>
        {(Object.keys(LEAKS) as Kind[]).map(k => <button key={k} aria-pressed={k === kind} onClick={() => setKind(k)}>{LEAKS[k].label}</button>)}
      </div>
      <div className={s.map} ref={map} aria-hidden="true"><canvas ref={canvas} /></div>
      <div className={s.screens} aria-live="polite">
        {PLACES.map(({ region }, i) => {
          const rule = RULES[region][kind];
          return (
            <article key={region}>
              <header><h3>{region}</h3><a href={rule.url} target="_blank" rel="noreferrer">Read the source</a></header>
              <h4>{rule.name}</h4>
              <p><span className={s.hidden}>{rule.says}</span><Decode text={rule.says} wait={620 + i * 90} live={live} /></p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
