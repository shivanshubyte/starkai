'use client';
import { useEffect, useState } from 'react';
import { detect } from '../lib/detect';
import { SAMPLES } from '../lib/rules';

// Times the real detector on the visitor's own device, over many runs because one is too quick for the browser's clock.
export default function Speed() {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const id = setTimeout(() => {
      for (let i = 0; i < 40; i++) detect(SAMPLES.India); // warm up
      const began = performance.now();
      for (let i = 0; i < 100; i++) detect(SAMPLES.India);
      setMs((performance.now() - began) / 100);
    }, 600);
    return () => clearTimeout(id);
  }, []);
  return <>{ms === null ? '…' : `${ms < 0.01 ? 'Under 0.01' : ms.toFixed(2)} ms`}</>;
}
