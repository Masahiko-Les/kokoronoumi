import type { CreatureKind } from '../types';

/**
 * クリオネをモチーフにしたオリジナル生物の描画。
 * 参考デザイン：丸い頭と小さな2本の突起、点の目、楕円の翼状のひれ、
 * しずく型に細くなる半透明の胴体、内側からの淡い発光。
 *
 * 座標系はデザイン単位（頭の突起の先端 y≈-61 〜 尾の先端 y≈64、高さ約125）。
 */

export interface CreatureDrawParams {
  x: number;
  y: number;
  /** 画面上の全高(px) */
  size: number;
  /** 傾き(rad) */
  angle: number;
  /** 時間(秒)。個体ごとの位相込み */
  t: number;
  /**
   * 羽ばたきの位相(rad)。速さが変わっても動きが飛ばないよう、
   * 「時間×周波数」ではなく、毎フレーム少しずつ足し込んだ値を渡す
   */
  flapPhase: number;
  /** 羽ばたきの強さ 0..1 */
  flap: number;
  kind: CreatureKind;
  /** 全体の不透明度 0..1 */
  alpha: number;
  /** 光の広がりの上限。小さな枠に描くとき、光が縁で四角く切れないようにする */
  haloLimit?: number;
  /** 寄り添いの光に包まれている度合い 0..1 */
  embrace?: number;
  /** 進行方向に向けて顔を少しずらす (-1..1) */
  look?: number;
  /** 横向きに泳ぐ生物の向き。1 は右、-1 は左、0 は正面 */
  face?: number;
}

const DESIGN_H = 125;

type P = [number, number];

// 右半分の輪郭（頭頂中央 → 突起 → 頭 → 首 → 胴 → 尾の先端）
// 各要素は [c1, c2, p] の3次ベジェ
const RIGHT_HALF: [P, P, P][] = [
  [[5, -47.4], [8.8, -47.3], [11, -48.2]],
  [[12.4, -51.2], [13.6, -56], [16.2, -56.6]],
  [[19, -57.2], [20.8, -52.4], [22.4, -45.4]],
  [[27.4, -38], [28.6, -22], [20.6, -13.2]],
  [[17.8, -10.6], [17.4, -8], [19.4, -4]],
  [[25.6, 6], [24.4, 20], [18.4, 32]],
  [[12.4, 44], [4.6, 57.6], [0, 64]],
];
const TOP: P = [0, -47.4];

function bodyPath(ctx: CanvasRenderingContext2D, sway: number, breath: number) {
  // 下に行くほど左右に揺れる（ゼリーのようなしなり）
  const w = (p: P): P => {
    const k = Math.max(0, (p[1] + 8) / 72);
    return [p[0] * breath + sway * k * k, p[1]];
  };
  const wl = (p: P): P => {
    const k = Math.max(0, (p[1] + 8) / 72);
    return [-p[0] * breath + sway * k * k, p[1]];
  };
  ctx.beginPath();
  const top = w(TOP);
  ctx.moveTo(top[0], top[1]);
  for (const [c1, c2, p] of RIGHT_HALF) {
    const a = w(c1), b = w(c2), c = w(p);
    ctx.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]);
  }
  // 左半分は逆順にたどる
  for (let i = RIGHT_HALF.length - 1; i >= 0; i--) {
    const [c1, c2] = RIGHT_HALF[i];
    const prev = i > 0 ? RIGHT_HALF[i - 1][2] : TOP;
    const a = wl(c2), b = wl(c1), c = wl(prev);
    ctx.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]);
  }
  ctx.closePath();
}

function wingPath(ctx: CanvasRenderingContext2D) {
  // 付け根 (0,0) から外側へ伸びる、丸い葉のような形
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.bezierCurveTo(8, -12, 30, -13.5, 38.5, -5.5);
  ctx.bezierCurveTo(44, -0.5, 41, 8.5, 31, 10);
  ctx.bezierCurveTo(18, 12.5, 6, 8, 0, 3.5);
  ctx.closePath();
}

export interface Palette {
  halo: [string, string];
  wingFill: [string, string];
  wingRim: string;
  body: [string, string, string, string];
  core: string;
  coreMid: string;
  rim: string;
  rimGlow: string | null;
  highlight: string;
  eye: string;
  eyeShine: string | null;
  mouth: string | null;
}

const WHITE: Palette = {
  halo: ['rgba(200,245,255,0.42)', 'rgba(170,235,255,0)'],
  wingFill: ['rgba(232,250,255,0.78)', 'rgba(168,224,246,0.5)'],
  wingRim: 'rgba(120,196,232,0.55)',
  body: [
    'rgba(255,255,255,0.98)',
    'rgba(226,247,255,0.92)',
    'rgba(178,228,249,0.86)',
    'rgba(140,206,238,0.82)',
  ],
  core: 'rgba(255,255,248,0.34)',
  coreMid: 'rgba(240,252,255,0.16)',
  rim: 'rgba(104,182,226,0.6)',
  rimGlow: null,
  highlight: 'rgba(255,255,255,0.75)',
  eye: '#2b3c55',
  eyeShine: 'rgba(255,255,255,0.7)',
  mouth: '#2b3c55',
};

const BLACK: Palette = {
  halo: ['rgba(70,130,210,0.16)', 'rgba(40,90,170,0)'],
  wingFill: ['rgba(30,44,82,0.82)', 'rgba(12,20,46,0.7)'],
  wingRim: 'rgba(120,190,250,0.5)',
  body: [
    'rgba(58,76,122,0.97)',
    'rgba(30,42,80,0.96)',
    'rgba(16,24,52,0.96)',
    'rgba(8,14,34,0.96)',
  ],
  core: 'rgba(110,140,230,0.3)',
  coreMid: 'rgba(90,120,210,0.1)',
  rim: 'rgba(150,210,255,0.62)',
  rimGlow: 'rgba(110,180,255,0.16)',
  highlight: 'rgba(170,205,255,0.22)',
  eye: 'rgba(196,228,255,0.92)',
  eyeShine: null,
  mouth: null,
};

export function paletteFor(kind: CreatureKind): Palette {
  return kind === 'white' ? WHITE : BLACK;
}

/** デザイン単位の座標系へ移す（呼び出し側で save / restore する） */
export function enterCreatureSpace(ctx: CanvasRenderingContext2D, p: CreatureDrawParams) {
  const s = p.size / DESIGN_H;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.scale(s, s);
  ctx.globalAlpha = p.alpha;
}

/** 外側の光（ハロー）と、寄り添いの光 */
export function drawHalo(ctx: CanvasRenderingContext2D, p: CreatureDrawParams, pal: Palette) {
  const embrace = p.embrace ?? 0;
  {
    const r = Math.min(p.haloLimit ?? Infinity, p.kind === 'white' ? 92 : 78);
    const g = ctx.createRadialGradient(0, -6, 4, 0, -6, r);
    g.addColorStop(0, pal.halo[0]);
    g.addColorStop(1, pal.halo[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -6, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (embrace > 0) {
    const r = 70 + embrace * 30;
    const g = ctx.createRadialGradient(0, -2, 0, 0, -2, r);
    g.addColorStop(0, `rgba(240,252,255,${0.55 * embrace})`);
    g.addColorStop(0.5, `rgba(210,244,255,${0.22 * embrace})`);
    g.addColorStop(1, 'rgba(200,240,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -2, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

interface FaceOptions {
  /** 中心から目までの距離 */
  gap?: number;
  /** 目の大きさ */
  scale?: number;
  /** 口を描くか */
  mouth?: boolean;
}

/** 目・まばたき・口。y は目の高さ */
export function drawFace(
  ctx: CanvasRenderingContext2D,
  p: CreatureDrawParams,
  pal: Palette,
  y: number,
  { gap = 8.6, scale = 1, mouth = true }: FaceOptions = {},
) {
  const look = p.look ?? 0;
  const fx = look * 2.2;
  const blink = blinkAmount(p.t);
  ctx.fillStyle = pal.eye;
  for (const ex of [-gap, gap]) {
    ctx.beginPath();
    ctx.ellipse(ex + fx, y, 2.1 * scale, 2.7 * scale * (1 - blink * 0.85), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pal.eyeShine && blink < 0.3) {
    ctx.fillStyle = pal.eyeShine;
    for (const ex of [-gap, gap]) {
      ctx.beginPath();
      ctx.arc(ex + fx - 0.6 * scale, y - scale, 0.6 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (pal.mouth && mouth) {
    ctx.beginPath();
    ctx.arc(fx, y + 2.6, 3.6, Math.PI * 0.2, Math.PI * 0.8);
    ctx.strokeStyle = pal.mouth;
    ctx.globalAlpha = p.alpha * 0.85;
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.globalAlpha = p.alpha;
  }
}

export function drawClione(ctx: CanvasRenderingContext2D, p: CreatureDrawParams) {
  const pal = paletteFor(p.kind);
  const embrace = p.embrace ?? 0;

  const breath = 1 + Math.sin(p.t * 1.1) * 0.025;
  const sway = Math.sin(p.t * 1.35) * 3.2 + Math.sin(p.t * 0.6) * 1.2;
  const phase = p.flapPhase;
  const flapAmp = 0.22 + 0.3 * p.flap;

  ctx.save();
  enterCreatureSpace(ctx, p);

  drawHalo(ctx, p, pal);

  // ---- ひれ（胴体の後ろ） ----
  for (const side of [1, -1]) {
    const a =
      0.6 + Math.sin(phase + (side > 0 ? 0 : 0.18)) * flapAmp - 0.06;
    ctx.save();
    ctx.translate(15.5 * side * breath, -1.5);
    ctx.scale(side, 1);
    ctx.rotate(a);
    // ひれの付け根側をわずかに膨らませる（柔らかさ）
    const stretch = 1 + Math.sin(phase + 0.9) * 0.05;
    ctx.scale(stretch, 1 / stretch);
    wingPath(ctx);
    const g = ctx.createRadialGradient(12, 0, 1, 18, 0, 32);
    g.addColorStop(0, pal.wingFill[0]);
    g.addColorStop(1, pal.wingFill[1]);
    ctx.fillStyle = g;
    ctx.fill();
    if (pal.rimGlow) {
      ctx.strokeStyle = pal.rimGlow;
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }
    ctx.strokeStyle = pal.wingRim;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // ひれの中の淡い筋
    ctx.beginPath();
    ctx.moveTo(3, 0.8);
    ctx.quadraticCurveTo(19, -2, 34, -1.5);
    ctx.strokeStyle =
      p.kind === 'white' ? 'rgba(255,255,255,0.2)' : 'rgba(140,190,255,0.08)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // ---- 胴体 ----
  bodyPath(ctx, sway, breath);
  {
    const g = ctx.createRadialGradient(-5, -6, 2, 0, 6, 66);
    g.addColorStop(0, pal.body[0]);
    g.addColorStop(0.32, pal.body[1]);
    g.addColorStop(0.7, pal.body[2]);
    g.addColorStop(1, pal.body[3]);
    ctx.fillStyle = g;
    ctx.fill();
  }
  // 下の方ほど透ける（半透明感）
  ctx.save();
  ctx.clip();
  {
    const g = ctx.createLinearGradient(0, 18, 0, 66);
    if (p.kind === 'white') {
      g.addColorStop(0, 'rgba(120,200,235,0)');
      g.addColorStop(1, 'rgba(110,190,230,0.32)');
    } else {
      g.addColorStop(0, 'rgba(60,110,190,0)');
      g.addColorStop(1, 'rgba(60,120,210,0.18)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(-40, 14, 80, 56);

    // 胸の奥の灯り
    const coreY = 4 + Math.sin(p.t * 1.1) * 0.8;
    const cg = ctx.createRadialGradient(0, coreY, 0, 0, coreY, 26);
    cg.addColorStop(0, pal.core);
    cg.addColorStop(0.45, pal.coreMid);
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = cg;
    ctx.fillRect(-30, coreY - 28, 60, 56);
    if (embrace > 0) {
      const eg = ctx.createRadialGradient(0, -6, 0, 0, -6, 50);
      eg.addColorStop(0, `rgba(190,230,255,${0.32 * embrace})`);
      eg.addColorStop(1, 'rgba(190,230,255,0)');
      ctx.fillStyle = eg;
      ctx.fillRect(-40, -64, 80, 130);
    }
    ctx.globalCompositeOperation = 'source-over';

    // 頭のつや
    const hg = ctx.createRadialGradient(-8, -36, 0, -8, -36, 9);
    hg.addColorStop(0, pal.highlight);
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(-20, -48, 24, 24);
    // 胴のつや
    const bg = ctx.createRadialGradient(-8, 8, 0, -8, 8, 12);
    bg.addColorStop(0, p.kind === 'white' ? 'rgba(255,255,255,0.45)' : 'rgba(160,200,255,0.12)');
    bg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(-22, -6, 28, 30);
  }
  ctx.restore();

  // 輪郭
  bodyPath(ctx, sway, breath);
  if (pal.rimGlow) {
    ctx.strokeStyle = pal.rimGlow;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110,180,255,0.1)';
    ctx.lineWidth = 9;
    ctx.stroke();
  }
  ctx.strokeStyle =
    embrace > 0 && p.kind === 'black'
      ? `rgba(${150 + 80 * embrace},${210 + 35 * embrace},255,${0.62 + 0.2 * embrace})`
      : pal.rim;
  ctx.lineWidth = 0.9;
  ctx.stroke();

  drawFace(ctx, p, pal, -28);

  ctx.restore();
}

/** 数秒に一度、ゆっくりまばたきする */
export function blinkAmount(t: number): number {
  const period = 5.3;
  const x = ((t % period) + period) % period;
  if (x > 0.22) return 0;
  return Math.sin((x / 0.22) * Math.PI);
}
