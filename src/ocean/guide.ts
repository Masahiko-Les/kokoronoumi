import { drawCreature, drawTurtle } from './creatures';
import { farSpots, secretSpots, type Insets } from './layout';
import type { FarSea, Resident } from '../data/seas';

/**
 * 遠くの海へ連れていってくれる亀と、その旅。
 * 亀はほとんど動かず、景色のほうがゆっくり流れて、泳いで進んでいるように見せる。
 */

export type TripPhase = 'going' | 'there' | 'moving' | 'returning' | 'done';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
type Ctx = CanvasRenderingContext2D;

/** 自分の海から遠くの海までの距離。画面の幅の何倍か */
const DISTANCE = 1.35;

/** 一緒に帰るものの、亀から見た位置 */
const BESIDE = [[-1.02, 0.06], [-0.5, 0.8], [0.45, 0.8], [-0.5, -0.86], [0.45, -0.86]];

export class Turtle {
  x = -1;
  y = 0;
  side: 1 | -1 = Math.random() < 0.5 ? -1 : 1;
  private vx = 0;
  private vy = 0;
  private face: number = this.side;
  private angle = 0;
  private alpha = 0;
  private flap = 0;
  private time = Math.random() * 20;
  private ty = 0;
  size = 80;

  /** goal があるときはそこへ向かい、ないときは海の端から端までゆっくり泳ぐ */
  update(dt: number, W: number, H: number, ins: Insets, shown: boolean, goal: { x: number; y: number } | null, cruising: number) {
    this.time += dt;
    const top = ins.top + H * 0.2;
    const bottom = H - ins.bottom - H * 0.3;
    if (this.x < 0) {
      this.x = W * (this.side > 0 ? 0.25 : 0.75);
      this.y = this.ty = lerp(top, bottom, 0.3 + Math.random() * 0.6);
    }
    let wx: number;
    let wy: number;
    if (goal) {
      wx = clamp((goal.x - this.x) * 0.5, -34, 34);
      wy = clamp((goal.y - this.y) * 0.5, -34, 34);
    } else {
      const m = this.size * 0.6;
      if (this.side > 0 ? this.x > W - m : this.x < m) {
        this.side = this.side > 0 ? -1 : 1;
        this.ty = clamp(this.y + (Math.random() - 0.5) * H * 0.3, top, bottom);
      }
      wx = this.side * 9;
      wy = clamp((clamp(this.ty, top, bottom) - this.y) * 0.1, -4, 4);
    }
    const k = Math.min(1, dt * 1.2);
    this.vx += (wx - this.vx) * k;
    this.vy += (wy - this.vy) * k;
    this.x += this.vx * dt;
    this.y += (this.vy + Math.sin(this.time * 0.7) * 2.4) * dt;
    this.face += clamp((this.side - this.face) * 1.6, -0.7, 0.7) * dt;
    this.angle += (clamp(this.vy * 0.012, -0.25, 0.25) * this.face - this.angle) * Math.min(1, dt * 1.4);
    this.flap += dt * (0.2 + 0.1 * cruising) * Math.PI * 2;
    this.alpha += ((shown ? 1 : 0) - this.alpha) * Math.min(1, dt * (shown ? 0.9 : 2));
  }

  isNear(x: number, y: number) {
    return this.alpha > 0.5 && Math.hypot(x - this.x, y - this.y) < Math.max(40, this.size * 0.55);
  }

  draw(ctx: Ctx, size: number) {
    this.size = size;
    if (this.alpha < 0.01) return;
    // ほかのいきものと見分けられるよう、あたたかい光をまとわせる
    const r = size * (1.02 + 0.06 * Math.sin(this.time * 0.8));
    const g = ctx.createRadialGradient(this.x, this.y, size * 0.2, this.x, this.y, r);
    g.addColorStop(0, `rgba(255,238,190,${0.42 * this.alpha})`);
    g.addColorStop(1, 'rgba(255,238,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(this.x - r, this.y - r, r * 2, r * 2);
    drawTurtle(ctx, {
      x: this.x,
      y: this.y,
      size,
      angle: this.angle,
      t: this.time,
      flapPhase: this.flap,
      flap: 0.5,
      kind: 'white',
      alpha: this.alpha,
      face: this.face,
    });
  }
}

interface Swimmer extends Resident {
  slot: number;
  phase: number;
  /** 迎えたあと、自分の海での番号 */
  creatureId: string | null;
  /** 亀のそばへ寄っていく度合い */
  joined: number;
  x: number;
  y: number;
}

const arrive = (sea: FarSea): Swimmer[] =>
  sea.residents.map((r, slot) => ({ ...r, slot, phase: slot * 1.9, creatureId: null, joined: 0, x: -999, y: 0 }));

export class Trip {
  /** 0 で自分の海、1 で遠くの海 */
  cam = 0;
  phase: TripPhase = 'going';
  /** 遠くの海から次の海へ移る進み具合。1 で着いている */
  private hop = 1;
  private hopVel = 0;
  private from: { sea: FarSea; swimmers: Swimmer[] } | null = null;
  readonly dir: 1 | -1;
  private vel = 0;
  private time = 0;
  private swimmers: Swimmer[];
  private onPhase: (p: TripPhase) => void;
  private sea: FarSea;

  constructor(dir: 1 | -1, sea: FarSea, onPhase: (p: TripPhase) => void) {
    this.dir = dir;
    this.sea = sea;
    this.onPhase = onPhase;
    this.swimmers = arrive(sea);
  }

  /** 着いた海から、同じ向きにある次の海へ */
  moveOn(sea: FarSea) {
    if (this.phase !== 'there') return;
    this.from = { sea: this.sea, swimmers: this.swimmers };
    this.sea = sea;
    this.swimmers = arrive(sea);
    this.hop = 0;
    this.hopVel = 0;
    this.set('moving');
  }

  /** 自分の海を出てから、進んだ量 */
  get travelled() {
    return this.cam + (this.from ? this.hop : 0);
  }

  /** 自分の海の景色を、横にずらす量 */
  homeShift(W: number) {
    return -this.dir * this.cam * W * DISTANCE;
  }

  private farShift(W: number) {
    return this.dir * (2 - this.cam - this.hop) * W * DISTANCE;
  }

  /** 亀が向く側。帰るときは、来たほうへ振り返る */
  get side(): 1 | -1 {
    return this.homeward ? (this.dir > 0 ? -1 : 1) : this.dir;
  }

  private get homeward() {
    return this.phase === 'returning' || this.phase === 'done';
  }

  /** 亀の行き先。進んでいる間は中央、着いたら空いている居場所 */
  goal(W: number, H: number, ins: Insets) {
    const rest = this.sea.secret ? secretSpots(W, H, ins, this.dir).turtle : farSpots(W, H, ins).spots[5];
    if (this.phase === 'there' || this.phase === 'moving') return rest;
    // 着くころには下のほうにいて、いきものや名前の上を横切らないようにする
    return { x: W * 0.5, y: lerp(H * 0.46, rest.y, smooth(this.cam)) };
  }

  get cruising() {
    return Math.min(1, Math.abs(this.vel + this.hopVel) * 9);
  }

  leave() {
    if (this.homeward) return;
    this.set('returning');
  }

  private set(p: TripPhase) {
    this.phase = p;
    this.onPhase(p);
  }

  /** 迎えたいきものは、亀のそばに来て、一緒に帰る */
  welcome(residentId: string, creatureId: string) {
    const s = this.swimmers.find((x) => x.id === residentId);
    if (s) s.creatureId = creatureId;
  }

  get companions(): { id: string; x: number; y: number }[] {
    return this.swimmers.flatMap((s) => (s.creatureId ? [{ id: s.creatureId, x: s.x, y: s.y }] : []));
  }

  update(dt: number, W: number, H: number, ins: Insets, turtle: Turtle) {
    this.time += dt;
    // 動き出しも止まるときも、途中で引き返すときも、なめらかに
    const want = clamp(((this.homeward ? 0 : 1) - this.cam) * 0.45, -0.12, 0.12);
    this.vel += (want - this.vel) * Math.min(1, dt * 1.8);
    this.cam = clamp(this.cam + this.vel * dt, 0, 1);

    if (this.from) {
      this.hopVel += (clamp((1 - this.hop) * 0.5, 0, 0.17) - this.hopVel) * Math.min(1, dt * 1.8);
      this.hop = Math.min(1, this.hop + this.hopVel * dt);
      for (const s of this.from.swimmers) this.place(s, W, H, ins, this.farShift(W) - this.dir * W * DISTANCE);
      // 見えないほどわずかな残りは、着いてから詰める
      if (this.hop > 0.999) {
        this.hop = 1;
        this.hopVel = 0;
        this.from = null;
      }
    }

    const shift = this.farShift(W);
    let n = 0;
    for (const s of this.swimmers) {
      this.place(s, W, H, ins, shift);
      if (s.creatureId) {
        s.joined = Math.min(1, s.joined + dt / 4.5);
        // まだ迎えていないものの名前を隠さないよう、亀の横と下から順に並ぶ
        const [ox, oy] = BESIDE[n++ % BESIDE.length];
        const k = smooth(s.joined);
        s.x = lerp(s.x, turtle.x + ox * turtle.size, k);
        s.y = lerp(s.y, turtle.y + oy * turtle.size + Math.sin(this.time * 0.6 + s.phase) * 3, k);
      }
    }

    if (this.phase === 'going' && this.cam > 0.975) this.set('there');
    if (this.phase === 'moving' && this.hop > 0.975) this.set('there');
    if (this.phase === 'returning' && this.cam < 0.006) this.set('done');
  }

  /** その海での居場所。その場でゆっくりゆれる */
  private place(s: Swimmer, W: number, H: number, ins: Insets, shift: number) {
    const at = s.kind === 'black' ? secretSpots(W, H, ins, this.dir).other : farSpots(W, H, ins).spots[s.slot];
    s.x = at.x + Math.cos(this.time * 0.31 + s.phase) * 5 + shift;
    s.y = at.y + Math.sin(this.time * 0.47 + s.phase) * 6;
  }

  draw(ctx: Ctx, W: number, size: number) {
    for (const s of [...(this.from?.swimmers ?? []), ...this.swimmers]) {
      if (s.x < -size || s.x > W + size) continue;
      drawCreature(ctx, s.shape, {
        x: s.x,
        y: s.y,
        size,
        angle: 0,
        t: this.time + s.phase * 3,
        flapPhase: this.time * 0.25 * Math.PI * 2 + s.phase,
        flap: 0.4,
        kind: s.kind ?? 'white',
        alpha: 1,
        face: s.kind === 'black' ? (this.dir > 0 ? -1 : 1) : s.slot % 2 ? -1 : 1,
      });
    }
  }

  /** 遠くの海の色と、海の底 */
  drawFarSea(ctx: Ctx, W: number, H: number) {
    const a = smooth(this.cam);
    if (a < 0.005) return;
    const { from } = this;
    if (from) this.drawWater(ctx, W, H, from.sea, a);
    this.drawWater(ctx, W, H, this.sea, from ? a * smooth(this.hop) : a);
    const shift = this.farShift(W);
    if (from) this.drawFloor(ctx, W, H, from.sea, shift - this.dir * W * DISTANCE);
    this.drawFloor(ctx, W, H, this.sea, shift);
  }

  private drawWater(ctx: Ctx, W: number, H: number, sea: FarSea, a: number) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    sea.colors.forEach((c, i) => g.addColorStop(STOPS[i], `rgba(${c},${a})`));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  private drawFloor(ctx: Ctx, W: number, H: number, sea: FarSea, shift: number) {
    if (Math.abs(shift) > W * 1.7) return;
    ctx.save();
    ctx.translate(shift, 0);
    for (const k of [0, 1] as const) {
      const tone = `rgba(${sea.tones[k]},${k ? 0.75 : 0.55})`;
      const floor = (x: number) => {
        // 両端は底へ沈めて、切れ目を見せない
        const u = clamp((x + W * 0.6) / (W * 2.2), 0, 1);
        const rise = Math.sin(u * Math.PI);
        return H + 6 - rise * (H * (0.135 - k * 0.05) + Math.sin(x * 0.012 + k * 2) * 8);
      };
      ctx.fillStyle = tone;
      ctx.strokeStyle = tone;
      ctx.lineCap = 'round';
      for (let i = 0; i < 13; i++) {
        const x = W * (-0.35 + (i / 12) * 1.7) + Math.sin(i * 7.3 + k * 3) * 14;
        const len = (34 + 30 * Math.abs(Math.sin(i * 3.1 + k))) * (1 - k * 0.2);
        const y = floor(x) + 6;
        const sway = Math.sin(this.time * 0.45 + i * 0.6 + k) * 7;
        ctx.lineWidth = 5 - k;
        FLOOR[sea.floor](ctx, x, y, len, sway, i);
      }
      ctx.beginPath();
      ctx.moveTo(-W * 0.6, H + 10);
      for (let x = -W * 0.6; x <= W * 1.6; x += 12) ctx.lineTo(x, floor(x));
      ctx.lineTo(W * 1.6, H + 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

/** 遠くの海の色を置く位置 */
const STOPS = [0, 0.14, 0.36, 0.62, 0.84, 1];

/** 海の底にあるものを1つ描く。(x, y) は根もと、i は並びの番号 */
const FLOOR: Record<FarSea['floor'], (ctx: Ctx, x: number, y: number, len: number, sway: number, i: number) => void> = {
  weed: (ctx, x, y, len, sway) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - 5, y - len * 0.4, x + 6 + sway * 0.4, y - len * 0.7, x + sway, y - len);
    ctx.stroke();
  },
  // 枝分かれしたサンゴ。揺れない
  coral: (ctx, x, y, len, _sway, i) => {
    const flip = i % 2 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - len * 0.8);
    for (const [from, side, up] of [[0.25, 1, 0.62], [0.42, -1, 0.72], [0.55, 1, 0.9]]) {
      ctx.moveTo(x, y - len * from);
      ctx.quadraticCurveTo(x + side * flip * len * 0.28, y - len * (from + 0.04), x + side * flip * len * 0.3, y - len * up);
    }
    ctx.stroke();
  },
  // 底に置かれた、扇の形の貝
  shell: (ctx, x, y, len, _sway, i) => {
    const r = len * 0.36;
    ctx.save();
    ctx.translate(x, y - 5);
    ctx.rotate(Math.sin(i * 2.4) * 0.35);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let k = 0; k <= 5; k++) {
      const a = -Math.PI * (0.92 - (k / 5) * 0.84);
      const b = a - (Math.PI * 0.84) / 10;
      if (k) ctx.quadraticCurveTo(Math.cos(b) * r * 1.22, Math.sin(b) * r * 1.22, Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  // 茎の先に、丸い花びらをひらいたウミユリ
  lily: (ctx, x, y, len, sway) => {
    const tx = x + sway * 0.8;
    const ty = y - len * 0.9;
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x, y - len * 0.5, tx, ty);
    ctx.stroke();
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.ellipse(tx + k * 4, ty - 6 + Math.abs(k) * 1.6, 3.4, 8, k * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
  // 海に沈んだ、古い神殿の細い柱。ところどころ間をあける
  column: (ctx, x, y, len, _sway, i) => {
    if (i % 3 === 1) return;
    const h = len * 0.7 + 34;
    // 縦の溝が見えるよう、細い筋を3本並べる
    for (const k of [-1, 0, 1]) ctx.fillRect(x + k * 4 - 1.5, y - h, 3, h);
    ctx.fillRect(x - 7, y - h - 3, 14, 3);
    ctx.fillRect(x - 10, y - h - 8, 20, 4);
    ctx.fillRect(x - 9, y - 8, 18, 8);
  },
  // 寄り集まって、ゆっくり揺れるイソギンチャク
  anemone: (ctx, x, y, len, sway) => {
    for (let k = -2; k <= 2; k++) {
      const h = len * (0.62 - Math.abs(k) * 0.07);
      ctx.beginPath();
      ctx.moveTo(x + k * 4, y);
      ctx.quadraticCurveTo(x + k * 6, y - h * 0.6, x + k * 8 + sway * 0.6, y - h);
      ctx.stroke();
    }
  },
};
