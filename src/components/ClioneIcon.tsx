import { useEffect, useRef } from 'react';
import { drawClione } from '../ocean/clione';
import type { CreatureKind } from '../types';

interface Props {
  kind: CreatureKind;
  size?: number;
  seed?: string;
}

/** 一覧などで使う小さなクリオネ。ゆっくりひれを動かす */
export function ClioneIcon({ kind, size = 48, seed = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    let phase = 0;
    for (let i = 0; i < seed.length; i++) phase += seed.charCodeAt(i) * 0.37;
    let raf = 0;
    const start = performance.now();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const draw = (now: number) => {
      const t = (now - start) / 1000 + phase;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      drawClione(ctx, {
        x: size / 2,
        y: size / 2 + 1 + Math.sin(t * 0.9) * size * 0.02,
        size: size * 0.8,
        angle: Math.sin(t * 0.5) * 0.06,
        t,
        flapHz: 0.6,
        flap: 0.35,
        kind,
        alpha: 1,
      });
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [kind, size, seed]);

  return (
    <canvas
      ref={ref}
      className="clione-icon"
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
