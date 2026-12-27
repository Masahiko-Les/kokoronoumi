import type { CreatureShape } from '../types';
import {
  drawClione,
  drawFace,
  drawHalo,
  enterCreatureSpace,
  paletteFor,
  type CreatureDrawParams,
} from './clione';
import { drawPenguin, drawSeahorse, drawSeal, drawTurtle as drawTurtleBody } from './friends';
import { outlineAll, paintBody, ribbonPath, TAU, type Ctx, type Pt } from './paint';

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
  const white = p.kind === 'white';
  // 口の向き。1 は右、-1 は左、0 は正面
  const face = Math.max(-1, Math.min(1, p.face ?? 1));
  // 足が短いぶん、全体を少し大きくして他の生物と大きさをそろえる
  ctx.translate(-face * 5, 14);
  ctx.scale(1.12, 1.12);
  const breath = 1 + Math.sin(p.t * 1.1) * 0.025;
  // 足は全体がそろって、ゆっくり揺れる（6秒ほどで一往復）
  const slow = p.t * 1.05;

  // 8本の足。先は外側へくるんと巻く
  const arms = [-1, 1, -0.7, 0.7, -0.42, 0.42, -0.14, 0.14].map((u) => {
    const side = Math.sign(u);
    const a = Math.abs(u);
    let x = u * 19;
    let y = -6;
    // 0 が真下、正の値で外側を向く
    let dir = 0.02 + a * 0.62 + Math.sin(slow - a * 0.5) * 0.07;
    const drift = Math.sin(slow * 0.8 + 1) * 0.05 * side;
    const pts: Pt[] = [[x, y]];
    for (let k = 1; k <= 12; k++) {
      const v = k / 12;
      dir += (0.02 + v * v * 0.36) * (0.35 + a * 0.65) + drift * v * 0.4;
      x += Math.sin(dir) * side * 3.1;
      y += Math.cos(dir) * 3.1;
      pts.push([x, y]);
    }
    return pts;
  });
  const armPath = (pts: Pt[]) => ribbonPath(ctx, pts, 13, 6);

  // 丸く大きな頭。首のところで細くくびれる
  const headPath = () => {
    const b = breath;
    ctx.beginPath();
    ctx.moveTo(0, -66);
    ctx.bezierCurveTo(23 * b, -66, 37 * b, -53, 36 * b, -36);
    ctx.bezierCurveTo(35 * b, -22, 24, -15, 23, -4);
    ctx.bezierCurveTo(19, 5, -19, 5, -23, -4);
    ctx.bezierCurveTo(-24, -15, -35 * b, -22, -36 * b, -36);
    ctx.bezierCurveTo(-37 * b, -53, -23 * b, -66, 0, -66);
    ctx.closePath();
  };

  // 前へ突き出た、筒のような長い口。息をするように、わずかに伸び縮みする
  const reach = 1 + Math.sin(p.t * 1.1 + 0.8) * 0.03;
  const tip: Pt = [face * 44 * reach, -14 + Math.sin(slow) * 0.8];
  const base: Pt = [face * 9, -17];
  // 根元は太く、先へ向かってすぼまる
  const side = (s: number) => {
    const w0 = 11.5;
    const w1 = 6.6;
    ctx.lineTo(base[0], base[1] + s * w0);
    ctx.bezierCurveTo(base[0] + face * 9, base[1] + s * w0, tip[0] - face * 13, tip[1] + s * w1, tip[0], tip[1] + s * w1);
  };
  const ring = (r: number) => {
    ctx.beginPath();
    ctx.ellipse(tip[0], tip[1], r * (1 - 0.48 * Math.abs(face)), r, face * 0.1, 0, TAU);
  };
  // 根元は顔に溶けこませて、境目を見せない
  const fadeIn = (color: string) => {
    const g = ctx.createLinearGradient(base[0], 0, base[0] + (tip[0] - base[0] || 1), 0);
    g.addColorStop(0.12, color.replace(/[\d.]+\)$/, '0)'));
    g.addColorStop(0.55, color);
    return g;
  };

  // 先に輪郭だけをまとめて描き、上から塗る。頭と足の境目に線が出ず、ひと続きに見える
  outlineAll(ctx, pal, [...arms.map((pts) => () => armPath(pts)), headPath]);

  const g = ctx.createLinearGradient(0, -6, 0, 30);
  g.addColorStop(0, pal.body[1]);
  g.addColorStop(1, pal.body[2]);
  ctx.fillStyle = g;
  for (const pts of arms) {
    armPath(pts);
    ctx.fill();
  }
  // 吸盤
  ctx.fillStyle = white ? 'rgba(120,196,232,0.34)' : 'rgba(150,205,255,0.2)';
  for (const pts of arms) {
    for (const [k, r] of [[7, 1.5], [10, 1.1]]) {
      ctx.beginPath();
      ctx.arc(pts[k][0], pts[k][1], r, 0, TAU);
      ctx.fill();
    }
  }
  paintBody(ctx, p, pal, headPath, -34, 42, false);

  if (Math.abs(face) > 0.05) {
    ctx.beginPath();
    side(-1);
    ctx.lineTo(tip[0], tip[1] + 6.6);
    ctx.bezierCurveTo(tip[0] - face * 13, tip[1] + 6.6, base[0] + face * 9, base[1] + 11.5, base[0], base[1] + 11.5);
    ctx.closePath();
    ctx.fillStyle = fadeIn(pal.body[1]);
    ctx.fill();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = fadeIn(pal.rim);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      side(s);
      ctx.stroke();
    }
  }
  // ふっくらした口先
  ring(8.8);
  ctx.fillStyle = pal.body[white ? 0 : 1];
  ctx.fill();
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // 口の穴
  ring(4.2);
  ctx.fillStyle = white ? 'rgba(72,128,170,0.62)' : 'rgba(4,8,22,0.95)';
  ctx.fill();

  ctx.translate(face * 7, 0);
  drawFace(ctx, p, pal, -35, { gap: 10.5, scale: 1.2, mouth: false });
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
  seahorse: drawSeahorse,
};

/** 遠くの海へ連れていってくれる亀。登録できるいきものとは別に描く */
export function drawTurtle(ctx: Ctx, p: CreatureDrawParams) {
  ctx.save();
  enterCreatureSpace(ctx, p);
  drawHalo(ctx, p, paletteFor(p.kind));
  drawTurtleBody(ctx, p);
  ctx.restore();
}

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
