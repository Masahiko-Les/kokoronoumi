import { blinkAmount, drawFace, paletteFor, type CreatureDrawParams, type Palette } from './clione';
import { outlineAll, paintBody, ribbonPath, TAU, type Ctx, type Pt } from './paint';

/**
 * アザラシ・ペンギン・ウミガメ・タツノオトシゴの描画。
 * 座標系・色・顔は他の生物と共通。動きは、どれもゆっくりにそろえる。
 */

const isWhite = (p: CreatureDrawParams) => p.kind === 'white';

/** 手足など、体より少し濃い部分の塗り */
function limbFill(ctx: Ctx, pal: Palette, y0: number, y1: number) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, pal.body[1]);
  g.addColorStop(1, pal.body[2]);
  return g;
}

/** 左右対称の輪郭。右半分のベジェだけを渡す(上の中央から下の中央まで) */
function mirrored(ctx: Ctx, top: Pt, half: [Pt, Pt, Pt][], b = 1) {
  ctx.beginPath();
  ctx.moveTo(top[0], top[1]);
  for (const [c1, c2, e] of half) ctx.bezierCurveTo(c1[0] * b, c1[1], c2[0] * b, c2[1], e[0] * b, e[1]);
  for (let i = half.length - 1; i >= 0; i--) {
    const [c1, c2] = half[i];
    const e = i > 0 ? half[i - 1][2] : top;
    ctx.bezierCurveTo(-c2[0] * b, c2[1], -c1[0] * b, c1[1], -e[0] * b, e[1]);
  }
  ctx.closePath();
}

/** 付け根から先へ伸びる、丸い葉のようなひれ。angle は真下が 0、外向きが正 */
function finPath(ctx: Ctx, side: number, x: number, y: number, angle: number, len: number, w: number) {
  const dx = Math.sin(angle) * side;
  const dy = Math.cos(angle);
  // 進む向きに対して、左右へのふくらみ
  const nx = dy;
  const ny = -dx;
  const at = (l: number, n: number): Pt => [x + dx * len * l + nx * w * n, y + dy * len * l + ny * w * n];
  const curve = (a: Pt, b: Pt, c: Pt) => ctx.bezierCurveTo(...a, ...b, ...c);
  ctx.beginPath();
  ctx.moveTo(...at(0, 0.42));
  curve(at(0.35, 0.78), at(0.95, 0.72), at(1, 0.05));
  curve(at(1.02, -0.45), at(0.4, -0.68), at(0, -0.42));
  ctx.closePath();
}

// ------------------------------------------------------------------ アザラシ

export function drawSeal(ctx: Ctx, p: CreatureDrawParams) {
  const pal = paletteFor(p.kind);
  const breath = 1 + Math.sin(p.t * 1.1) * 0.022;
  const wave = Math.sin(p.flapPhase);
  const tail = Math.sin(p.t * 0.95) * 0.12;
  // ふっくらしているぶん、少し小さくして他の生物と大きさをそろえる
  ctx.scale(0.92, 0.92);

  const body = () =>
    mirrored(
      ctx,
      [0, -50],
      [
        [[21, -50], [33, -38], [33.5, -22]],
        [[34, -13], [43, -4], [44, 14]],
        [[45, 37], [24, 48], [0, 48]],
      ],
      breath,
    );
  const fins = [-1, 1].flatMap((s) => [
    () => finPath(ctx, s, s * 34, 6, 0.95 + wave * 0.2, 27, 15),
    () => finPath(ctx, s, s * 6, 42, 0.62 + tail * s, 24, 14),
  ]);
  outlineAll(ctx, pal, [...fins, body]);
  ctx.fillStyle = limbFill(ctx, pal, -4, 60);
  for (const fin of fins) {
    fin();
    ctx.fill();
  }
  paintBody(ctx, p, pal, body, -4, 52, false);

  const look = (p.look ?? 0) * 2.2;
  drawFace(ctx, p, pal, -22, { gap: 12.5, scale: 1.5, mouth: false });
  // ふっくらした口もとと鼻、ひげ
  const white = isWhite(p);
  ctx.fillStyle = white ? 'rgba(255,255,255,0.9)' : 'rgba(84,108,164,0.75)';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 4.6 + look, -11.5, 6, 4.9, 0, 0, TAU);
    ctx.fill();
  }
  const ink = pal.mouth ?? 'rgba(196,228,255,0.8)';
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.ellipse(look, -15.6, 3, 2.1, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const s of [-1, 1]) {
    ctx.moveTo(look, -13.6);
    ctx.quadraticCurveTo(look + s * 0.6, -9.6, look + s * 4.4, -10);
  }
  ctx.stroke();
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (const s of [-1, 1]) {
    for (const k of [-1, 0, 1]) {
      ctx.moveTo(look + s * 10, -11.5 + k * 1.9);
      ctx.lineTo(look + s * 19.5, -12 + k * 4.1);
    }
  }
  ctx.stroke();
}

// ------------------------------------------------------------------ ペンギン

export function drawPenguin(ctx: Ctx, p: CreatureDrawParams) {
  const pal = paletteFor(p.kind);
  const white = isWhite(p);
  const embrace = p.embrace ?? 0;
  // 頭を前にして泳ぐ。face は 1 が右向き、-1 が左向きで、0 ではこちらを向く。
  // 向きを変えるときは、平らに裏返らず、正面を通ってゆっくり振り返る
  const face = Math.max(-1, Math.min(1, p.face ?? 1));
  const dir = face < 0 ? -1 : 1;
  const f = Math.abs(face);
  const mix = (a: number, b: number) => a + (b - a) * f;
  const wave = Math.sin(p.flapPhase);
  ctx.scale(1.08, 1.08);
  ctx.translate(-dir * f * 2, 2 + Math.sin(p.t * 0.9) * 1.2);

  // 頭のほうが太く、尾に向かって細くなる体
  const len = mix(29, 50);
  const body = () => {
    ctx.beginPath();
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * TAU;
      const back = (1 - Math.cos(a)) / 2;
      ctx.lineTo(dir * len * Math.cos(a), Math.sin(a) * mix(30, 25) * (1 - 0.62 * f * back * back) + mix(8, 3));
    }
    ctx.closePath();
  };
  const hx = dir * f * 37;
  const hy = mix(-20, -7);
  const R = 22;
  const head = () => {
    ctx.beginPath();
    ctx.arc(hx, hy, R, 0, TAU);
  };
  // 手前の翼と、体の向こう側の翼。そろってゆっくり水をかく
  const near = () =>
    finPath(ctx, -dir, dir * mix(-24, 7), mix(-2, 6), mix(0.95, 1.02) + wave * 0.26, mix(32, 36), 14);
  // 奥の翼は、振り返る途中でいったん体に隠れ、横を向くと背中の向こうに見える
  const farLen = 34 * Math.max(0.1, Math.abs(1 - 2 * f * f * (3 - 2 * f)));
  const far = () =>
    finPath(ctx, dir, dir * mix(24, 4), mix(-2, -10), f < 0.5 ? 0.95 + wave * 0.26 : 4.05 - wave * 0.22, farLen, 13);
  const kick = Math.sin(p.t * 0.95) * 1.5;
  const feet = [-1, 1].map((s) => () => {
    ctx.beginPath();
    ctx.ellipse(-dir * f * 53, mix(20, 5) + s * 3.4 + s * kick * 0.5, 9, 4.2, dir * (s * -0.16), 0, TAU);
  });

  const top = white ? 'rgb(150,206,236)' : 'rgb(30,42,82)';
  const low = white ? 'rgb(112,176,218)' : 'rgb(12,18,44)';
  const g = ctx.createLinearGradient(0, -40, 0, 36);
  g.addColorStop(0, top);
  g.addColorStop(1, low);
  const front = ctx.createRadialGradient(hx * 0.4, 8, 2, hx * 0.4, 10, 52);
  front.addColorStop(0, white ? 'rgb(255,255,255)' : 'rgb(104,128,184)');
  front.addColorStop(1, white ? 'rgb(222,244,253)' : 'rgb(56,76,126)');

  outlineAll(ctx, pal, [...feet, far, body, head]);
  ctx.fillStyle = white ? 'rgb(255,214,160)' : 'rgb(116,146,208)';
  for (const foot of feet) {
    foot();
    ctx.fill();
  }
  ctx.fillStyle = g;
  for (const part of [far, body, head]) {
    part();
    ctx.fill();
  }
  // 明るいおなか
  ctx.save();
  body();
  ctx.clip();
  ctx.fillStyle = front;
  ctx.beginPath();
  ctx.ellipse(dir * f * 6, mix(14, 19), mix(21, 46), mix(23, 16), 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 顔は頭の丸みに沿って動く。横を向いても、少しこちらを見ている
  const turn = face * 0.98 + (p.look ?? 0) * 0.08;
  const around = (a: number) => hx + Math.sin(a) * R;
  const eyes = [-0.5, 0.5].map((o) => ({ x: around(turn + o) * 0.96 + hx * 0.04, k: Math.max(0, Math.cos(turn + o)) }));
  ctx.save();
  head();
  ctx.clip();
  ctx.fillStyle = front;
  for (const e of eyes) {
    ctx.beginPath();
    ctx.ellipse(e.x, hy + 1, 4 + 7 * e.k, 11, 0, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(around(turn * 0.8), hy + 13, 15, 11, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  const blink = blinkAmount(p.t);
  for (const e of eyes) {
    if (e.k < 0.12) continue;
    ctx.fillStyle = pal.eye;
    ctx.beginPath();
    ctx.ellipse(e.x, hy, 2.6 * Math.min(1, 0.35 + e.k), 3.3 * (1 - blink * 0.85), 0, 0, TAU);
    ctx.fill();
    if (pal.eyeShine && blink < 0.3) {
      ctx.fillStyle = pal.eyeShine;
      ctx.beginPath();
      ctx.arc(e.x - 0.7, hy - 1.2, 0.75, 0, TAU);
      ctx.fill();
    }
  }
  // くちばし。横を向くほど、前に突き出て見える
  const bx = around(turn) - dir * f * 5;
  const at = (x: number, y: number): Pt => [bx + dir * x, hy + y];
  ctx.fillStyle = white ? 'rgb(255,200,136)' : 'rgb(150,182,236)';
  ctx.beginPath();
  ctx.moveTo(...at(-mix(5, 1), mix(4, 2)));
  ctx.quadraticCurveTo(...at(mix(0, 7), mix(0, 0.5)), ...at(mix(5, 17), mix(4, 6.5)));
  ctx.quadraticCurveTo(...at(mix(2, 8), mix(9.5, 10)), ...at(0, 10));
  ctx.quadraticCurveTo(...at(-mix(2, 2), mix(9.5, 8)), ...at(-mix(5, 1), mix(4, 2)));
  ctx.closePath();
  ctx.fill();

  if (embrace > 0) {
    ctx.fillStyle = `rgba(200,235,255,${0.2 * embrace})`;
    // 重なりが二重に明るくならないよう、頭と体をひとつの形として塗る
    body();
    ctx.moveTo(hx + R, hy);
    ctx.arc(hx, hy, R, 0, TAU, dir < 0);
    ctx.fill();
  }

  // 手前の翼
  near();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

// ------------------------------------------------------------------ ウミガメ

export function drawTurtle(ctx: Ctx, p: CreatureDrawParams) {
  const pal = paletteFor(p.kind);
  const white = isWhite(p);
  const breath = 1 + Math.sin(p.t * 1.1) * 0.015;
  // 大きな前ひれで、ゆったり水をかく
  const stroke = Math.sin(p.flapPhase);
  const rear = Math.sin(p.flapPhase - 1.1);

  const head = () => {
    ctx.beginPath();
    ctx.ellipse(0, -40, 20, 18.5, 0, 0, TAU);
  };
  const fins = [-1, 1].flatMap((s) => [
    () => finPath(ctx, s, s * 23, -14, 1.12 + stroke * 0.28, 46, 17),
    () => finPath(ctx, s, s * 20, 33, 0.72 + rear * 0.16, 24, 14),
  ]);
  const tail = () => finPath(ctx, 1, 0, 44, rear * 0.12, 13, 8);
  const shell = () =>
    mirrored(
      ctx,
      [0, -28],
      [
        [[22, -28], [37, -14], [37, 7]],
        [[37, 30], [18, 48], [0, 50]],
      ],
      breath,
    );

  outlineAll(ctx, pal, [tail, ...fins, head, shell]);
  ctx.fillStyle = limbFill(ctx, pal, -30, 56);
  for (const part of [tail, ...fins]) {
    part();
    ctx.fill();
  }
  paintBody(ctx, p, pal, head, -40, 22, false);

  // 甲羅
  shell();
  const g = ctx.createRadialGradient(-8, -6, 2, 0, 8, 46);
  const tones = white
    ? ['rgb(206,238,250)', 'rgb(146,208,236)', 'rgb(104,176,216)']
    : ['rgb(74,98,156)', 'rgb(36,52,100)', 'rgb(16,24,56)'];
  tones.forEach((c, i) => g.addColorStop(i / 2, c));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  shell();
  ctx.clip();
  // 甲羅のもよう
  const hex = (cx: number, cy: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.94);
    }
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  ctx.strokeStyle = white ? 'rgba(255,255,255,0.8)' : 'rgba(140,186,244,0.5)';
  ctx.fillStyle = white ? 'rgba(255,255,255,0.24)' : 'rgba(140,180,250,0.1)';
  ctx.lineWidth = 1.7;
  for (const [cx, cy] of [[0, -11], [0, 10], [0, 31], [18.2, -0.5], [-18.2, -0.5], [18.2, 20.5], [-18.2, 20.5]]) {
    hex(cx, cy, 11.4);
    ctx.fill();
    ctx.stroke();
  }
  const embrace = p.embrace ?? 0;
  if (embrace > 0) {
    ctx.fillStyle = `rgba(200,235,255,${0.24 * embrace})`;
    ctx.fillRect(-50, -40, 100, 100);
  }
  ctx.restore();
  shell();
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 0.9;
  ctx.stroke();

  drawFace(ctx, p, pal, -42, { gap: 9 });
}

// ------------------------------------------------------------------ タツノオトシゴ

/** 背骨の通り道と太さ。[x, y, 太さ] */
const SPINE: [number, number, number][] = [
  [4, -40, 20],
  [11, -27, 19],
  [12, -13, 25],
  [6, 2, 30],
  [2, 16, 25],
  [4, 29, 16],
  [9, 40, 11],
  [8, 51, 9],
  [-2, 57, 7.5],
  [-11, 52, 6.5],
  [-10, 43, 5.5],
  [-3, 42, 4.5],
];

/** 点の間をなめらかにつなぐ(Catmull-Rom) */
function smoothSpine(sway: number, steps = 5) {
  const at = (i: number) => SPINE[Math.min(SPINE.length - 1, Math.max(0, i))];
  const out: [number, number, number][] = [];
  for (let i = 0; i < SPINE.length - 1; i++) {
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const mix = (k: 0 | 1 | 2) => {
        const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      };
      const y = mix(1);
      // 下へ行くほど、尾がゆっくり揺れる
      const k = Math.max(0, (y + 5) / 60);
      out.push([mix(0) + sway * k * k, y, mix(2)]);
    }
  }
  return out;
}

export function drawSeahorse(ctx: Ctx, p: CreatureDrawParams) {
  const pal = paletteFor(p.kind);
  const white = isWhite(p);
  // 細身なので、少し大きくする
  ctx.translate(-2, 1);
  ctx.scale(1.12, 1.12);
  const spine = smoothSpine(Math.sin(p.t * 0.95) * 4);
  const nod = Math.sin(p.t * 0.8) * 0.05;

  const normal = (i: number): Pt => {
    const a = spine[Math.max(0, i - 1)];
    const b = spine[Math.min(spine.length - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  };
  const body = () => {
    ctx.beginPath();
    for (let i = 0; i < spine.length; i++) {
      const [nx, ny] = normal(i);
      const [x, y, w] = spine[i];
      ctx.lineTo(x + (nx * w) / 2, y + (ny * w) / 2);
    }
    for (let i = spine.length - 1; i >= 0; i--) {
      const [nx, ny] = normal(i);
      const [x, y, w] = spine[i];
      ctx.lineTo(x - (nx * w) / 2, y - (ny * w) / 2);
    }
    ctx.closePath();
  };
  // 頭のうなずきに合わせて動く点
  const h = (x: number, y: number): Pt => {
    const dx = x - 4;
    const dy = y + 34;
    return [4 + dx * Math.cos(nod) - dy * Math.sin(nod), -34 + dx * Math.sin(nod) + dy * Math.cos(nod)];
  };
  const head = () => {
    ctx.beginPath();
    ctx.ellipse(...h(0, -42), 17, 15.5, nod - 0.1, 0, TAU);
  };
  const snout = () => ribbonPath(ctx, [h(-8, -38), h(-18, -35.5), h(-29, -33.5)], 15, 10);
  const crown = [
    [-5, -57, 3.4],
    [2.5, -60, 4],
    [10, -56.5, 3.4],
  ].map(([x, y, r]) => () => {
    ctx.beginPath();
    ctx.ellipse(...h(x, y), r, r * 1.5, nod + x * 0.03, 0, TAU);
  });
  // 背びれは、ひらひらと波打つ
  const fin = () => {
    ctx.beginPath();
    ctx.moveTo(20, -20);
    for (let i = 0; i <= 12; i++) {
      const v = i / 12;
      const r = Math.sin(v * Math.PI) ** 0.6 * 21 + Math.sin(p.flapPhase * 1.4 - v * 5) * 1.6;
      ctx.lineTo(20 + r - v * 5, -20 + v * 28);
    }
    ctx.lineTo(13, 8);
    ctx.closePath();
  };

  fin();
  ctx.fillStyle = pal.wingFill[1];
  ctx.fill();
  ctx.strokeStyle = pal.wingRim;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.beginPath();
  for (const v of [0.28, 0.5, 0.72]) {
    ctx.moveTo(18 - v * 4, -20 + v * 28);
    ctx.lineTo(36 - v * 5, -20 + v * 28);
  }
  ctx.stroke();

  outlineAll(ctx, pal, [...crown, snout, body, head]);
  ctx.fillStyle = limbFill(ctx, pal, -60, -20);
  for (const part of [...crown, snout]) {
    part();
    ctx.fill();
  }
  paintBody(ctx, p, pal, body, 2, 52, false);
  // 体の節
  ctx.save();
  body();
  ctx.clip();
  ctx.strokeStyle = white ? 'rgba(120,192,228,0.5)' : 'rgba(140,190,250,0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 9; i < spine.length - 8; i += 3) {
    const [nx, ny] = normal(i);
    const [x, y, w] = spine[i];
    ctx.moveTo(x + (nx * w) / 2, y + (ny * w) / 2);
    ctx.quadraticCurveTo(x, y + 3, x - (nx * w) / 2, y - (ny * w) / 2);
  }
  ctx.stroke();
  ctx.restore();
  paintBody(ctx, p, pal, head, -42, 18, false);

  // 横顔なので、目は1つ
  const blink = blinkAmount(p.t);
  const [ex, ey] = h(-4, -43);
  ctx.fillStyle = pal.eye;
  ctx.beginPath();
  ctx.ellipse(ex, ey, 2.9, 3.6 * (1 - blink * 0.85), 0, 0, TAU);
  ctx.fill();
  if (pal.eyeShine && blink < 0.3) {
    ctx.fillStyle = pal.eyeShine;
    ctx.beginPath();
    ctx.arc(ex - 0.9, ey - 1.3, 0.9, 0, TAU);
    ctx.fill();
  }
  if (pal.mouth) {
    ctx.strokeStyle = pal.mouth;
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...h(-32, -32));
    ctx.quadraticCurveTo(...h(-28.5, -29.8), ...h(-25, -31.5));
    ctx.stroke();
  }
}
