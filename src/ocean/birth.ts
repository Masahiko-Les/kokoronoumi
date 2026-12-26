import type { CreatureKind } from '../types';

/**
 * 新しいいきものが海に生まれるときの光。
 * 小さな光の粒が集まり、ふくらんだ光の中から姿が現れて、泳ぎだす。
 */

/** 光が集まり始めてから、姿が泳ぎだすまでの秒数 */
export const BIRTH_HOLD = 4.4;
const BIRTH_END = 7;
const TAU = Math.PI * 2;

const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

interface Spark {
  angle: number;
  reach: number;
  delay: number;
  size: number;
}

export class Birth {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  private readonly rgb: string;
  private t: number;
  private light = 0;
  private sparks: Spark[];

  /** wait は、画面が閉じるのを待つ秒数 */
  constructor(id: string, kind: CreatureKind, x: number, y: number, wait: number) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.t = -wait;
    // 白は明るい光、黒は深い青の光から生まれる
    this.rgb = kind === 'white' ? '238,252,255' : '150,190,255';
    this.sparks = Array.from({ length: 18 }, (_, i) => ({
      angle: i * 2.39996,
      reach: 1.3 + Math.random() * 0.9,
      delay: Math.random() * 0.9,
      size: 1.6 + Math.random() * 1.8,
    }));
  }

  update(dt: number) {
    this.t += dt;
    const target = smooth(0, 2, this.t) * (1 - smooth(3.8, 6.4, this.t));
    this.light += (target - this.light) * Math.min(1, dt * 3);
  }

  /** 途中で別の画面に移ったとき。急に消さず、光だけをやわらかく引かせる */
  release() {
    this.t = Math.max(this.t, BIRTH_HOLD + 1);
  }

  /** まだその場にとどまっている間 */
  get holding() {
    return this.t < BIRTH_HOLD;
  }
  get finished() {
    return this.t > BIRTH_END && this.light < 0.01;
  }
  get alpha() {
    return smooth(1.7, 3.5, this.t);
  }
  get scale() {
    return 0.3 + 0.7 * smooth(1.7, 4.4, this.t);
  }

  /** size はいきものの大きさ。x, y は今いる場所 */
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
    const { t, light, rgb } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (light > 0.003) {
      const r = size * (0.35 + 1.25 * smooth(0, 3.4, t));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${0.75 * light})`);
      g.addColorStop(0.3, `rgba(${rgb},${0.3 * light})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // まわりから集まってくる光の粒
    for (const s of this.sparks) {
      const k = (t - s.delay) / 2.3;
      if (k <= 0 || k >= 1) continue;
      const d = size * s.reach * (1 - k * k * (3 - 2 * k));
      const a = s.angle + k * 1.1;
      const px = this.x + Math.cos(a) * d;
      const py = this.y + Math.sin(a) * d;
      const rad = s.size * 3.2;
      const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, `rgba(${rgb},${0.9 * Math.sin(k * Math.PI)})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    // 姿が現れるときに、ゆっくり広がる水の輪
    for (const start of [2.2, 3.2]) {
      const k = (t - start) / 3.2;
      if (k <= 0 || k >= 1) continue;
      ctx.beginPath();
      ctx.arc(this.x, this.y, size * (0.4 + 1.5 * k), 0, TAU);
      ctx.strokeStyle = `rgba(${rgb},${0.2 * Math.sin(k * Math.PI)})`;
      ctx.lineWidth = 1 + 4 * (1 - k);
      ctx.stroke();
    }
    ctx.restore();
  }
}
