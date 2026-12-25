import type { CreatureDrawParams, Palette } from './clione';

/** 生物の描画で共通に使う塗り方 */

export type Ctx = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;

/** 半透明の体を塗り、内側の灯り・つや・輪郭を重ねる */
export function paintBody(
  ctx: Ctx,
  p: CreatureDrawParams,
  pal: Palette,
  path: () => void,
  cy: number,
  r: number,
  outline = true,
) {
  const embrace = p.embrace ?? 0;
  path();
  const g = ctx.createRadialGradient(-r * 0.12, cy - r * 0.15, 2, 0, cy, r * 1.15);
  g.addColorStop(0, pal.body[0]);
  g.addColorStop(0.35, pal.body[1]);
  g.addColorStop(0.75, pal.body[2]);
  g.addColorStop(1, pal.body[3]);
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  const core = ctx.createRadialGradient(0, cy + r * 0.2, 0, 0, cy + r * 0.2, r * 0.7);
  core.addColorStop(0, pal.core);
  core.addColorStop(0.45, pal.coreMid);
  core.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = core;
  ctx.fillRect(-70, -70, 140, 140);
  if (embrace > 0) {
    const eg = ctx.createRadialGradient(0, cy, 0, 0, cy, r);
    eg.addColorStop(0, `rgba(190,230,255,${0.32 * embrace})`);
    eg.addColorStop(1, 'rgba(190,230,255,0)');
    ctx.fillStyle = eg;
    ctx.fillRect(-70, -70, 140, 140);
  }
  ctx.globalCompositeOperation = 'source-over';
  const hx = -r * 0.36;
  const hy = cy - r * 0.5;
  const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 0.32);
  hg.addColorStop(0, pal.highlight);
  hg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(-70, -70, 140, 140);
  ctx.restore();
  if (!outline) return;

  path();
  if (pal.rimGlow) {
    ctx.strokeStyle = pal.rimGlow;
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

export type Pt = [number, number];

/** 根元が太く先が細い、しなやかな帯。pts は中心線 */
export function ribbonPath(ctx: Ctx, pts: Pt[], w0: number, w1: number) {
  const left: Pt[] = [];
  const right: Pt[] = [];
  const n = pts.length - 1;
  pts.forEach(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = (w0 + (w1 - w0) * (i / n)) / 2;
    const nx = (-(b[1] - a[1]) / d) * w;
    const ny = ((b[0] - a[0]) / d) * w;
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
  });
  const [ex, ey] = pts[n];
  const [px, py] = pts[n - 1];
  const dir = Math.atan2(ey - py, ex - px);
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (const [x, y] of left) ctx.lineTo(x, y);
  ctx.arc(ex, ey, w1 / 2, dir + Math.PI / 2, dir - Math.PI / 2, true);
  for (let i = n; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
}

/**
 * いくつかの部品を、境目に線の出ないひと続きの体に見せる。
 * 先に輪郭だけをまとめて描き、このあと上から塗る。
 */
export function outlineAll(ctx: Ctx, pal: Palette, paths: (() => void)[]) {
  const pass = (style: string, width: number) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    for (const path of paths) {
      path();
      ctx.stroke();
    }
  };
  ctx.lineJoin = 'round';
  if (pal.rimGlow) pass(pal.rimGlow, 4.5);
  pass(pal.rim, 1.7);
}
