import { useEffect, useRef } from 'react';
import { drawCreature, drawTurtle } from '../ocean/creatures';
import type { CreatureKind, CreatureShape } from '../types';

interface Props {
  kind: CreatureKind;
  shape: CreatureShape | 'turtle';
  size?: number;
  seed?: string;
  /** 動かさずに1枚だけ描く */
  still?: boolean;
}

/** 一覧などで使う小さな生物。その場でゆっくり動く */
export function CreatureIcon({ kind, shape, size = 48, seed = '', still = false }: Props) {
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
    const reduce = still || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const draw = (now: number) => {
      const t = (now - start) / 1000 + phase;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const pose = {
        x: size / 2,
        y: size / 2 + 1 + Math.sin(t * 0.9) * size * 0.02,
        size: size * 0.8,
        angle: Math.sin(t * 0.5) * 0.06,
        t,
        flapPhase: t * 0.25 * Math.PI * 2,
        flap: 0.35,
        kind,
        alpha: 1,
        // 揺れても枠からはみ出さない大きさ
        haloLimit: 66,
      };
      if (shape === 'turtle') drawTurtle(ctx, pose);
      else drawCreature(ctx, shape, pose);
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [kind, shape, size, seed, still]);

  return (
    <canvas
      ref={ref}
      className="creature-icon"
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
