'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';

// Smooth scrolling that settles on whole pages. A section taller than the screen scrolls freely inside.
export default function SmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.09, allowNestedScroll: true });
    let timer = 0, held = false, from = scrollY;

    const settle = (y: number) => {
      const way = Math.sign(y - from), view = innerHeight;
      from = y;
      if (held) return;
      const frames = [...document.querySelectorAll<HTMLElement>('[data-frame]')].map(f => ({ top: Math.round(f.getBoundingClientRect().top + scrollY), height: f.offsetHeight }));
      const i = frames.findLastIndex(f => f.top <= y + 1), next = frames[i + 1];
      if (!next) return;
      const leave = frames[i].top + Math.max(0, frames[i].height - view); // where this page starts to slide away
      const gone = (y - leave) / (next.top - leave);
      if (gone <= 0.004 || gone >= 0.996) return;
      const goal = gone > (way < 0 ? 0.9 : 0.1) ? next.top : leave;
      from = goal;
      lenis.scrollTo(goal, { duration: 0.95, easing: t => 1 - (1 - t) ** 4 });
    };
    const wait = (ms: number, y: () => number) => { clearTimeout(timer); timer = window.setTimeout(() => settle(y()), ms); };

    // A wheel or trackpad: settle as soon as the hand stops, from where the glide would have ended.
    lenis.on('virtual-scroll', ({ event }) => { if (event.type === 'wheel') wait(120, () => lenis.targetScroll); });
    // Touch, keys and the scrollbar.
    const native = () => { if (lenis.isScrolling !== 'smooth') wait(200, () => scrollY); };
    const hold = () => { held = true; };
    const free = () => { held = false; native(); };
    addEventListener('scroll', native, { passive: true });
    addEventListener('touchstart', hold, { passive: true });
    addEventListener('touchend', free, { passive: true });
    addEventListener('touchcancel', free, { passive: true });
    return () => {
      clearTimeout(timer);
      removeEventListener('scroll', native);
      removeEventListener('touchstart', hold);
      removeEventListener('touchend', free);
      removeEventListener('touchcancel', free);
      lenis.destroy();
    };
  }, []);
  return null;
}
