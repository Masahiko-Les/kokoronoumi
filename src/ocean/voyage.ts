/**
 * クジラについていく旅。視点がゆっくり引いて、自分の海も、よその海も、
 * ひとつながりの大きな海に灯る小さな光になる。そのあと水面へ上がり、太陽の前で息をして、海へ帰る。
 * 何も入力せず、記録もしない。
 */
import type { CreatureKind } from '../types';

type Ctx = CanvasRenderingContext2D;

/** 視点が引ききるまでの秒数 */
const RISE = 11;
/** 上り始めてから水面に着くまで、水の境目が画面を通り過ぎるところ、クジラが水面を割って浮かぶまで（出発からの秒数） */
const CLIMB: [number, number] = [28, 40];
const SURFACE: [number, number] = [36.5, 41.5];
const EMERGE: [number, number] = [40, 46.5];
/** クジラが息をする時刻 */
const BREATHS = [45, 55.5];
const LEAVE_AT = 70;
/** 言葉が浮かぶ時刻と、静けさに戻る時刻 */
const SCRIPT: [number, VoyagePhase][] = [
  [19, 'sea'],
  [27, 'quiet'],
  [47.5, 'air'],
  [54, 'quiet'],
  [58, 'wish'],
];
/** 頭から尾びれまで潜りきる秒数と、そのあと視点が水の中へ戻る秒数 */
const DIVE = 6.5;
const SINK = 4.5;
const RETURN = 7;
/** 引ききったときの、自分の海の大きさ */
const FAR = 0.2;
/** よその海の数 */
const SEAS = 150;

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** よその海。自分の海と同じように、白い光と青い光が寄り集まっている */
interface FarSea {
  x: number; // 0..1
  y: number; // 0..1
  depth: number; // 0 が遠く、1 が近く
  late: number;
  lights: { x: number; y: number; kind: CreatureKind; r: number; phase: number }[];
}

/** sea・air・wish は、それぞれの言葉が浮かんでいるところ */
export type VoyagePhase = 'quiet' | 'sea' | 'air' | 'wish' | 'leaving' | 'done';

export interface WhalePose {
  /** 頭の上げ下げ。正が上向き */
  pitch: number;
  /** 画面の中ほどから前へ出ている量(全長に対する割合) */
  ahead: number;
  /** 水面から沈んでいる量(全長に対する割合) */
  low: number;
  /** 水の深いところにいる度合い。1 がいつもの深さ、0 が水面のそば */
  deep: number;
}

export class Voyage {
  /** 0 がいつもの海、1 が引ききったところ */
  amount = 0;
  /** 水面へ上る度合い 0..1 と、水面を抜けた度合い 0..1 */
  climb = 0;
  surface = 0;
  /** クジラの姿勢。水の中でも水面でも、1頭が続けて動く */
  readonly pose: WhalePose = { pitch: 0, ahead: 0, low: 0, deep: 1 };
  /** 前へ進んだ量。まわりの景色をうしろへ流すのに使う */
  private forward = 0;
  time = 0;
  readonly dir: 1 | -1;
  private leftAt: number | null = null;
  private leftFrom = { amount: 1, climb: 0, surface: 0, low: 0, deep: 1, pitch: 0, ahead: 0 };
  private goal: WhalePose = { ...this.pose };
  private open = 0;
  private lift = 0;
  private pace = 1;
  private speed = 1;
  private told = 0;
  private seas: FarSea[];
  private onPhase: (p: VoyagePhase) => void;

  constructor(dir: 1 | -1, onPhase: (p: VoyagePhase) => void) {
    this.dir = dir;
    this.onPhase = onPhase;
    this.seas = Array.from({ length: SEAS }, (_, i) => {
      const depth = Math.pow(Math.random(), 2.6);
      const spread = lerp(5, 34, depth);
      return {
        // 片寄らないように散らす
        x: (i * 0.6180339 + rand(-0.03, 0.03) + 1) % 1,
        y: (i + rand(0, 1)) / SEAS,
        depth,
        late: rand(0, 0.25),
        lights: Array.from({ length: Math.round(lerp(1, 9, depth)) }, () => {
          const a = rand(0, TAU);
          const r = Math.sqrt(Math.random()) * spread;
          return {
            x: Math.cos(a) * r,
            y: Math.sin(a) * r * 1.2,
            kind: Math.random() < 0.55 ? ('white' as const) : ('black' as const),
            r: lerp(1.1, 3.6, depth) * rand(0.75, 1.25),
            phase: rand(0, TAU),
          };
        }),
      };
    });
  }

  get leaving() {
    return this.leftAt !== null;
  }

  /** 途中で帰るときも、飛ばさずにゆっくり戻る */
  leave() {
    if (this.leftAt !== null) return;
    this.leftAt = this.time;
    this.leftFrom = { amount: this.amount, climb: this.climb, surface: this.surface, ...this.pose };
    this.onPhase('leaving');
  }

  update(dt: number) {
    this.time += dt;
    const t = this.time;
    if (this.leftAt === null) this.goOut(t);
    else this.goHome(t - this.leftAt);
    this.follow(dt);
  }

  private goOut(t: number) {
    this.amount = smooth(0, RISE, t);
    this.climb = smooth(...CLIMB, t);
    this.open = smooth(...SURFACE, t);
    // 頭を上げて前へ泳ぎ、頭から水面を割って、だんだん水平になる
    const u = Math.min(1, Math.max(0, (t - EMERGE[0]) / (EMERGE[1] - EMERGE[0])));
    this.goal = {
      pitch: 0.44 * smooth(CLIMB[0], CLIMB[0] + 5, t) * (1 - smooth(0.2, 1, u)) + 0.05 * smooth(0.6, 1, u),
      ahead: lerp(-0.22 * smooth(SURFACE[0], EMERGE[0], t), 0.05, smooth(0, 1, u)),
      low: 0.21 * smooth(SURFACE[0], EMERGE[0], t) * (1 - u) ** 2 - 0.02 * u,
      deep: 1 - smooth(SURFACE[0], SURFACE[1], t),
    };
    this.pace = 1 + 4 * smooth(CLIMB[0], CLIMB[0] + 5, t) * (1 - smooth(0.3, 1, u));
    while (this.told < SCRIPT.length && t > SCRIPT[this.told][0]) this.onPhase(SCRIPT[this.told++][1]);
    if (t > LEAVE_AT) this.leave();
  }

  private goHome(e: number) {
    const from = this.leftFrom;
    // 水面に出ているときは、頭から潜りきってから、視点も水の中へ戻る
    const out = from.surface > 0.6;
    const dive = out ? DIVE * 0.78 : 0;
    const under = dive + (from.surface > 0 ? Math.max(3, SINK * from.surface) : 0);
    const down = smooth(dive, under || 1, e);
    this.open = from.surface > 0 ? lerp(from.surface, 1, out ? smooth(0, 1.5, e) : 0) * (1 - down) : 0;
    const sink = Math.max(2, 9 * from.climb);
    const level = smooth(dive * 0.9, dive * 0.9 + sink, e);
    this.climb = from.climb * (1 - level);
    const d = Math.min(1, e / (out ? DIVE : 5));
    const nose = -0.62 * smooth(0, 0.7, d) * Math.min(1, from.climb * 1.5);
    this.goal = {
      pitch: lerp(from.pitch, nose, smooth(0, 3, e)) * (1 - smooth(0.35, 0.95, level)),
      ahead: out ? lerp(from.ahead, 0.16, smooth(0, 1, d)) * (1 - smooth(under, under + 6, e)) : from.ahead * (1 - smooth(0, 5, e)),
      low: out ? (0.46 * d ** 2.2 + from.low * (1 - smooth(0, 0.6, d))) * (1 - smooth(under - 2, under + 1.5, e)) : from.low * (1 - down),
      deep: out ? down : lerp(from.deep, 1, down),
    };
    this.pace = 1 + 4 * smooth(0, 3, e) * (1 - level) * from.climb;
    // まだあまり離れていなければ、そのぶん早く着く
    const span = Math.max(2, RETURN * from.amount);
    const start = under + from.climb * 2;
    this.amount = from.amount * (1 - smooth(start, start + span, e));
    if (e >= start + span) this.onPhase('done');
  }

  /** 姿勢も速さも、急に変わらないように追いかける */
  private follow(dt: number) {
    const k = Math.min(1, dt * 2.4);
    for (const key of ['pitch', 'ahead', 'low', 'deep'] as const) this.pose[key] += (this.goal[key] - this.pose[key]) * k;
    // 途中で引き返しても、視点が急に止まらない
    this.lift += ((this.open - this.surface) * 9 - this.lift * 6) * dt;
    this.surface = Math.min(1, Math.max(0, this.surface + this.lift * dt));
    if (Math.abs(this.open - this.surface) < 0.001 && Math.abs(this.lift) < 0.01) this.surface = this.open;
    this.speed += (this.pace - this.speed) * Math.min(1, dt);
    this.forward += this.speed * dt;
  }

  /** 前へ進んだぶん、海面のきらめきがうしろへ流れる量(px) */
  get wake() {
    return this.dir * this.forward * 9;
  }

  /** 潮を吹いてからの秒数 */
  get breaths() {
    return BREATHS.map((b) => this.time - b);
  }

  /** 自分の海の縮み具合 */
  get zoom() {
    return Math.exp(Math.log(FAR) * this.amount);
  }

  /** いつもの海での位置を、引いた視点での位置に直す */
  place(x: number, y: number, W: number, H: number): [number, number] {
    const z = this.zoom;
    const cy = H * 0.62;
    return [W / 2 + (x - W / 2) * z, cy + (y - cy) * z + this.climb * H * 0.6];
  }

  /** 深く広い海の色 */
  drawDeep(ctx: Ctx, W: number, H: number) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgb(34,116,162)');
    g.addColorStop(0.32, 'rgb(14,72,124)');
    g.addColorStop(0.7, 'rgb(7,36,82)');
    g.addColorStop(1, 'rgb(4,18,52)');
    ctx.globalAlpha = this.amount * 0.92;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // 水面に近づくほど、上から金色の光が差し込む
    if (this.climb > 0.01) {
      const sun = ctx.createRadialGradient(W / 2, -H * 0.05, 0, W / 2, -H * 0.05, H * 0.95);
      sun.addColorStop(0, 'rgba(255,244,196,0.95)');
      sun.addColorStop(0.28, 'rgba(246,222,150,0.55)');
      sun.addColorStop(0.65, 'rgba(110,196,206,0.32)');
      sun.addColorStop(1, 'rgba(60,150,190,0)');
      ctx.globalAlpha = this.climb;
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = 1;
  }

  drawSeas(ctx: Ctx, W: number, H: number) {
    if (this.amount < 0.35) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // 視点が引くにつれて、画面の外にあったよその海が見えてくる
    const open = lerp(2.4, 1, this.amount);
    const pad = 40;
    for (const s of this.seas) {
      const alpha = smooth(0.4 + s.late, 0.75 + s.late, this.amount) * lerp(0.4, 0.85, s.depth);
      if (alpha < 0.01) continue;
      // クジラが進むぶん、うしろへゆっくり流れていく。近くのものほど速い
      const span = W + pad * 2;
      const flow = s.x * span - this.dir * this.forward * lerp(1.5, 8, s.depth);
      const x = (((flow % span) + span) % span) - pad;
      const cx = W / 2 + (x - W / 2) * open;
      // 上るときは、よその海が下へ遠ざかっていく
      const tall = H + pad * 2;
      const fall = s.y * tall + this.climb * H * lerp(0.35, 1.1, s.depth);
      const y = (fall % tall) - pad;
      const cy = H / 2 + (y - H / 2) * open;
      // クジラの体に光が透けすぎないようにする
      const inside = Math.hypot((cx - W / 2) / (Math.min(W * 0.8, 820) * 0.55), (cy - H * 0.38) / (Math.min(W * 0.8, 820) * 0.13));
      const veil = lerp(0.12, 1, smooth(0.7, 1.25, inside));
      for (const l of s.lights) this.drawLight(ctx, cx + l.x, cy + l.y, l.r, l.kind, alpha * veil, l.phase);
    }
    ctx.restore();
  }

  /** 小さな光。白も黒も、同じ明るさで灯る */
  drawLight(ctx: Ctx, x: number, y: number, r: number, kind: CreatureKind, alpha: number, phase: number) {
    const glow = glowOf(kind);
    if (!glow) return;
    const s = r * 4;
    ctx.globalAlpha = alpha * (0.82 + 0.18 * Math.sin(this.time * 0.7 + phase));
    ctx.drawImage(glow, x - s / 2, y - s / 2, s, s);
    ctx.globalAlpha = 1;
  }
}

const glows: Partial<Record<CreatureKind, HTMLCanvasElement>> = {};

/** 光の粒を一度だけ描いておき、使い回す */
function glowOf(kind: CreatureKind): HTMLCanvasElement | null {
  const made = glows[kind];
  if (made) return made;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  const rgb = kind === 'white' ? '236,250,255' : '132,170,255';
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.16, `rgba(${rgb},0.9)`);
  grad.addColorStop(0.34, `rgba(${rgb},0.28)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  glows[kind] = c;
  return c;
}
