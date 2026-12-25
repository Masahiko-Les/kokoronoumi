import type { CreatureShape } from '../types';
import {
  drawClione,
  drawFace,
  drawHalo,
  enterCreatureSpace,
  paletteFor,
  type CreatureDrawParams,
} from './clione';
import { drawPenguin, drawSeahorse, drawSeal, drawTurtle } from './friends';
import { paintBody, ribbonPath, TAU, type Ctx, type Pt } from './paint';

/**
 * クラゲ・タコ・ヒトデの描画と、姿ごとの振り分け。
 * 色・光・顔はクリオネと共通にして、同じ海の仲間に見えるようにしている。
 * 座標系もクリオネと同じ（全高およそ125）。
 */

// ------------------------------------------------------------------ クラゲ

function drawJellyfish(ctx: Ctx, p: CreatureDrawParams) {
  const pal = paletteFor(p.kind);
  const white = p.kind === 'white';
  // かさをゆっくり閉じたり開いたりする
  const pulse = Math.sin(p.flapPhase * 0.75);
  const w = 39 * (1 + pulse * (0.04 + 0.04 * p.flap));
  const top = -57 - pulse * -2.4;
  const rim = -7;

  // 触手：細く長く、少し遅れて揺れる
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const u = i / 5 - 0.5;
    const len = 50 + (i % 2) * 13;
    ctx.beginPath();
    for (let k = 0; k <= 12; k++) {
      const v = k / 12;
      const x = u * w * 1.55 * (1 - v * 0.12) + Math.sin(p.t * 1.5 - v * 4 + i * 1.3) * 5.5 * v;
      const y = rim - 3 + len * v;
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    if (pal.rimGlow) {
      ctx.strokeStyle = pal.rimGlow;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.strokeStyle = white ? 'rgba(222,247,255,0.72)' : 'rgba(112,158,226,0.6)';
    ctx.lineWidth = 1.7;
    ctx.stroke();
  }
  // 中央のやわらかな口腕
  for (const side of [-1, 1]) {
    const pts: Pt[] = Array.from({ length: 13 }, (_, k) => {
      const v = k / 12;
      return [side * (8 + v * 3) + Math.sin(p.t * 1.2 - v * 5 + side) * 4.5 * v, rim - 4 + 44 * v];
    });
    ribbonPath(ctx, pts, 11, 3);
    ctx.fillStyle = pal.wingFill[1];
    ctx.fill();
    ctx.strokeStyle = pal.wingRim;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-w, rim - 4);
    ctx.bezierCurveTo(-w - 1, -36, -w * 0.62, top, 0, top);
    ctx.bezierCurveTo(w * 0.62, top, w + 1, -36, w, rim - 4);
    // 波打つふち
    const n = 5;
    const step = (w * 2) / n;
    for (let i = 0; i < n; i++) {
      const x0 = w - step * i;
      ctx.quadraticCurveTo(x0 - step / 2, rim + 7, x0 - step, rim - 4);
    }
    ctx.closePath();
  };
  paintBody(ctx, p, pal, path, -30, 42);
  drawFace(ctx, p, pal, -25);
}

// ------------------------------------------------------------------ タコ

function drawOctopus(ctx: Ctx, p: CreatureDrawParams) {
  const pal = paletteFor(p.kind);
  // 足が短いぶん、全体を少し大きくして他の生物と大きさをそろえる
  ctx.translate(0, 13);
  ctx.scale(1.14, 1.14);
  const breath = 1 + Math.sin(p.t * 1.1) * 0.025;
  // 足は全体がそろって、ゆっくり揺れる（6秒ほどで一往復）
  const slow = p.t * 1.05;

  const arms = [-1, 1, -0.6, 0.6, -0.2, 0.2].map((u) => {
    const side = Math.sign(u);
    const a = Math.abs(u);
    let x = u * 22;
    let y = -5;
    // 0 が真下、正の値で外側を向く
    let dir = 0.02 + a * 0.5 + Math.sin(slow - a * 0.5) * 0.07;
    const drift = Math.sin(slow * 0.8 + 1) * 0.05 * side;
    const pts: Pt[] = [[x, y]];
    const seg = 3.3 - a * 0.2;
    for (let k = 1; k <= 10; k++) {
      const v = k / 10;
      dir += 0.005 + v * 0.13 * a + drift * v * 0.4;
      x += Math.sin(dir) * side * seg;
      y += Math.cos(dir) * seg;
      pts.push([x, y]);
    }
    return pts;
  });
  const armPath = (pts: Pt[]) => ribbonPath(ctx, pts, 15, 9.5);

  const headPath = () => {
    const b = breath;
    ctx.beginPath();
    ctx.moveTo(0, -60);
    ctx.bezierCurveTo(22 * b, -60, 36 * b, -46, 34 * b, -27);
    ctx.bezierCurveTo(33 * b, -15, 28, -9, 27, -2);
    ctx.bezierCurveTo(22, 6, -22, 6, -27, -2);
    ctx.bezierCurveTo(-28, -9, -33 * b, -15, -34 * b, -27);
    ctx.bezierCurveTo(-36 * b, -46, -22 * b, -60, 0, -60);
    ctx.closePath();
  };

  // 先に輪郭だけをまとめて描き、上から塗る。頭と足の境目に線が出ず、ひと続きに見える
  const outline = (style: string, width: number) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    for (const pts of arms) {
      armPath(pts);
      ctx.stroke();
    }
    headPath();
    ctx.stroke();
  };
  if (pal.rimGlow) outline(pal.rimGlow, 4.5);
  outline(pal.rim, 1.7);

  const g = ctx.createLinearGradient(0, -6, 0, 30);
  g.addColorStop(0, pal.body[1]);
  g.addColorStop(1, pal.body[2]);
  ctx.fillStyle = g;
  for (const pts of arms) {
    armPath(pts);
    ctx.fill();
  }
  paintBody(ctx, p, pal, headPath, -28, 42, false);
  drawFace(ctx, p, pal, -21);
}

// ------------------------------------------------------------------ ヒトデ

function drawStarfish(ctx: Ctx, p: CreatureDrawParams) {
  const pal = paletteFor(p.kind);
  ctx.rotate(Math.sin(p.t * 0.55) * 0.14);
  const breath = 1 + Math.sin(p.t * 1.1) * 0.02;

  // 腕の先だけが、それぞれ少しずつ揺れる
  const at = (theta: number): Pt => {
    const c = (Math.cos(theta * 5) + 1) / 2;
    const arm = Math.round((theta / TAU) * 5) % 5;
    const r = (27 + 34 * Math.pow(c, 1.25)) * breath;
    const bend = Math.sin(p.t * 0.9 + arm * 1.9) * 0.09 * c;
    return [Math.sin(theta + bend) * r, -Math.cos(theta + bend) * r + 2];
  };
  const path = () => {
    ctx.beginPath();
    for (let i = 0; i < 120; i++) {
      const [x, y] = at((i / 120) * TAU);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
  };
  paintBody(ctx, p, pal, path, 2, 54);

  // 腕に沿った小さな粒
  ctx.fillStyle = p.kind === 'white' ? 'rgba(120,196,232,0.5)' : 'rgba(150,205,255,0.42)';
  for (let i = 0; i < 5; i++) {
    const [x, y] = at((i / 5) * TAU);
    for (const [k, r] of [[0.56, 2], [0.7, 1.6], [0.82, 1.2]]) {
      ctx.beginPath();
      ctx.arc(x * k, (y - 2) * k + 2, r, 0, TAU);
      ctx.fill();
    }
  }
  drawFace(ctx, p, pal, 1);
}

// ------------------------------------------------------------------ 振り分け

const DRAWERS: Record<Exclude<CreatureShape, 'clione'>, (ctx: Ctx, p: CreatureDrawParams) => void> = {
  jellyfish: drawJellyfish,
  octopus: drawOctopus,
  starfish: drawStarfish,
  seal: drawSeal,
  penguin: drawPenguin,
  turtle: drawTurtle,
  seahorse: drawSeahorse,
};

export function drawCreature(ctx: Ctx, shape: CreatureShape, p: CreatureDrawParams) {
  if (shape === 'clione') {
    drawClione(ctx, p);
    return;
  }
  ctx.save();
  enterCreatureSpace(ctx, p);
  drawHalo(ctx, p, paletteFor(p.kind));
  DRAWERS[shape](ctx, p);
  ctx.restore();
}
