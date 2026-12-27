import type { Creature, CreatureKind, CreatureShape } from '../types';
import { drawCreature } from './creatures';
import { SWIMMERS } from './friends';
import { Birth, BIRTH_HOLD } from './birth';
import { Scenery } from './scenery';
import { Roster } from './roster';
import { Daylight, floatY, whaleLine } from './daylight';
import { School } from './school';
import { Voyage, type VoyagePhase } from './voyage';
import { Trip, Turtle, type TripPhase } from './guide';
import type { FarSea } from '../data/seas';
import {
  boundaryY,
  farSpots,
  LABEL_GAP,
  LABEL_H,
  LABEL_HALF_W,
  TOP_BAR_BOTTOM,
  type Insets,
} from './layout';

export type OceanMode = 'free' | 'state' | 'care' | 'voyage' | 'trip';

interface Sim {
  id: string;
  kind: CreatureKind;
  shape: CreatureShape;
  order: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  zTarget: number;
  zRetargetAt: number;
  sizeMul: number;
  phase: number;
  flapHz: number;
  flapPhase: number;
  maxSpeed: number;
  tx: number;
  ty: number;
  retargetAt: number;
  angle: number;
  look: number;
  /** 横向きに泳ぐ生物の向き(-1..1)と、これから向く側 */
  face: number;
  side: 1 | -1;
  alpha: number;
  removing: boolean;
  /** 入れ替わりで、海の奥へゆっくり消えていくところ */
  sinking: boolean;
  embrace: number;
  size: number; // 直近フレームの表示サイズ
}

interface Mote {
  x: number; // 0..1
  y: number; // 0..1
  z: number;
  vx: number;
  vy: number;
  tw: number;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  speed: number;
  wob: number;
  phase: number;
}

interface Ray {
  u: number;
  w: number;
  spread: number;
  phase: number;
  speed: number;
  strength: number;
}

interface Sparkle {
  a: number;
  r: number;
  h: number;
  speed: number;
  size: number;
  phase: number;
}

interface CareState {
  blackId: string;
  whiteId: string;
  t0: number;
  wStart: { x: number; y: number } | null;
  done: boolean;
  onDone: () => void;
  sparkles: Sparkle[];
}

type Stop = [number, [number, number, number]];

// 生きやすさが高いときの海（明るいターコイズ → ネイビー）
const BRIGHT: Stop[] = [
  [0, [150, 236, 236]],
  [0.14, [72, 206, 220]],
  [0.36, [22, 150, 194]],
  [0.62, [12, 92, 156]],
  [0.84, [8, 56, 112]],
  [1, [5, 34, 80]],
];
// 生きづらさが高いときの海（深く暗い）
const DARK: Stop[] = [
  [0, [70, 150, 172]],
  [0.14, [36, 108, 140]],
  [0.36, [16, 66, 108]],
  [0.62, [9, 38, 76]],
  [0.84, [5, 22, 52]],
  [1, [3, 12, 34]],
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** 0 から size の間に収まるよう、端から反対の端へ回す */
const wrap = (v: number, size: number) => ((v % size) + size) % size;

export const CARE_DURATION = 12.5;
/** いきものが入れ替わる間隔と、1匹が離れてから次が現れるまでの間 */
const ROTATE_SECONDS = 40;
const ARRIVE_SECONDS = 6;

export class OceanEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private W = 0;
  private H = 0;
  private dpr = 1;
  private insets: Insets = { top: 0, bottom: 0 };
  private sims = new Map<string, Sim>();
  private motes: Mote[] = [];
  private bubbles: Bubble[] = [];
  private rays: Ray[] = [];
  private scenery = new Scenery();
  private school = new School();
  private roster = new Roster();
  /** 次に1匹が海を離れる時刻と、代わりの1匹が現れる時刻 */
  private rotateAt = ROTATE_SECONDS;
  private arriveAt = Infinity;
  private mode: OceanMode = 'free';
  private white = 68;
  private bright = 0.68;
  private lineAmt = 0;
  private stateAmt = 0;
  private dim = 1;
  private care: CareState | null = null;
  private birth: Birth | null = null;
  private voyage: Voyage | null = null;
  private daylight = new Daylight();
  private turtle = new Turtle();
  private turtleOn = false;
  private trip: Trip | null = null;
  /** 旅で横へ進んだ分だけ、光の粒や泡を流す量 */
  private pan = 0;
  private time = 0;
  private last = 0;
  private raf = 0;
  private orderSeq = 0;
  private ro: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is not available');
    this.ctx = ctx;
    this.initAmbient();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement ?? canvas);
    window.addEventListener('resize', this.resize);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    window.removeEventListener('resize', this.resize);
  }

  // ---------------------------------------------------------------- API

  setInsets(ins: Insets) {
    this.insets = ins;
  }

  setMode(mode: OceanMode) {
    if (this.mode === mode) return;
    if (this.mode === 'care' && mode !== 'care') this.care = null;
    if (mode !== 'voyage') this.voyage = null;
    if (mode !== 'trip') this.endTrip();
    this.mode = mode;
    if (mode === 'state') this.birth?.release();
    if (mode === 'free') {
      // 自由遊泳に戻るとき、それぞれ新しい目的地を持たせる
      for (const s of this.sims.values()) s.retargetAt = this.time + rand(0, 2);
    }
  }

  setWhite(white: number) {
    this.white = clamp(white, 0, 100);
  }

  setCreatures(list: Creature[]) {
    this.roster.setList(list);
    this.gather();
  }

  /** いま海にいるべき顔ぶれに合わせて、いきものを出し入れする */
  private gather(guest?: string, rising = false) {
    const guests = new Set([guest, ...(this.trip?.companions ?? []).map((c) => c.id), this.birth?.id, this.care?.blackId, this.care?.whiteId].filter((id) => id !== undefined));
    const list = this.roster.members(this.present(), guests);
    const ids = new Set(list.map((c) => c.id));
    for (const s of this.sims.values()) {
      if (ids.has(s.id) || s.removing) continue;
      s.removing = true;
      this.roster.left(s.id);
    }
    for (const c of list) {
      const existing = this.sims.get(c.id);
      if (existing) {
        existing.kind = c.kind;
        existing.shape = c.shape;
        existing.removing = false;
        existing.sinking = false;
        continue;
      }
      const s = this.spawn(c);
      // 入れ替わりで来るものは、海の奥から近づいてくる
      if (rising) s.z = 0;
      this.sims.set(c.id, s);
    }
  }

  /** 海にいるいきもの。新しく来た順 */
  private present() {
    return [...this.sims.values()]
      .filter((s) => !s.removing)
      .sort((a, b) => b.order - a.order)
      .map((s) => s.id);
  }

  /** 自由に泳いでいる間、ときどき1匹が海の奥へ消え、しばらくして別の1匹が現れる */
  private rotate() {
    if (this.mode !== 'free' || this.care || this.birth) return;
    if (this.time > this.arriveAt) {
      this.arriveAt = Infinity;
      this.gather(undefined, true);
    }
    if (this.time < this.rotateAt) return;
    this.rotateAt = this.time + ROTATE_SECONDS;
    const s = this.sims.get(this.roster.nextToLeave(this.present()) ?? '');
    if (!s) return;
    s.removing = true;
    s.sinking = true;
    this.roster.left(s.id);
    this.arriveAt = this.time + ARRIVE_SECONDS;
  }

  /** アジの数。release が true のとき、最後の1匹は画面の端から泳いでくる */
  setSchool(count: number, release: boolean) {
    this.school.setCount(count, release);
  }

  /** アジの群れのあたりか(海の左上からの位置) */
  isNearSchool(x: number, y: number) {
    return this.school.isNear(x, y, this.W, this.H);
  }

  /** クジラのあたりか(海の左上からの位置) */
  isNearWhale(x: number, y: number) {
    return !this.birth && this.scenery.whaleAt(x, y, this.W, this.H) !== null;
  }

  /** クジラについていく。帰り着くと done を知らせる */
  startVoyage(at: { x: number; y: number }, onPhase: (p: VoyagePhase) => void): boolean {
    const heading = this.scenery.whaleAt(at.x, at.y, this.W, this.H);
    if (heading === null) return false;
    this.voyage = new Voyage(heading, onPhase);
    this.mode = 'voyage';
    return true;
  }

  leaveVoyage() {
    this.voyage?.leave();
  }

  /** 亀がいるかどうか。初めの案内の間は隠しておく */
  setTurtle(on: boolean) {
    this.turtleOn = on;
  }

  /** 亀にふれているか */
  touchesTurtle(x: number, y: number) {
    return this.mode === 'free' && this.turtleOn && !this.birth && this.turtle.isNear(x, y);
  }

  /** 亀と、遠くの海へ向かう */
  startTrip(sea: FarSea, onPhase: (p: TripPhase) => void): boolean {
    if (this.mode !== 'free' || !this.turtleOn || this.birth) return false;
    this.trip = new Trip(this.turtle.side, sea, onPhase);
    this.mode = 'trip';
    return true;
  }

  /** 今いる遠くの海から、次の海へ */
  moveOn(sea: FarSea) {
    this.trip?.moveOn(sea);
  }

  leaveTrip() {
    this.trip?.leave();
  }

  /** 遠くの海のいきものを迎える。亀と一緒に帰り、creatureId のいきものとして泳ぎ始める */
  welcome(residentId: string, creatureId: string) {
    this.trip?.welcome(residentId, creatureId);
  }

  /** 一緒に帰ってきたいきものを、今いる場所から泳がせる */
  private endTrip() {
    const trip = this.trip;
    if (!trip) return;
    this.trip = null;
    for (const c of trip.companions) {
      const s = this.sims.get(c.id);
      if (s) Object.assign(s, { x: c.x, y: c.y, vx: 0, vy: 0, angle: 0, alpha: 1, z: 0.8, zTarget: 0.8, size: this.farSize() });
    }
  }

  private farSize() {
    return farSpots(this.W, this.H, this.insets).size;
  }

  /** 新しく迎えたいきものを、光の中から誕生させる。寄り添いに続くときは、上のほうで生まれる */
  startBirth(id: string, beforeCare = false) {
    this.gather(id);
    const s = this.sims.get(id);
    if (!s) return;
    const x = this.W * (beforeCare ? 0.28 : 0.5);
    const y = this.H * (beforeCare ? 0.32 : 0.42);
    this.birth = new Birth(id, s.kind, x, y, beforeCare ? 0 : 0.5);
    Object.assign(s, { x, y, vx: 0, vy: 0, angle: 0, alpha: 0, z: 0.75, zTarget: 0.75 });
  }

  startCare(blackId: string, whiteId: string, onDone: () => void) {
    this.care = {
      blackId,
      whiteId,
      // 迎えたばかりの白のいきものは、生まれるのを待ってから泳ぎ始める
      t0: this.time + (this.birth?.id === whiteId ? BIRTH_HOLD - 1.2 : 0),
      wStart: null,
      done: false,
      onDone,
      sparkles: Array.from({ length: 22 }, () => ({
        a: rand(0, Math.PI * 2),
        r: rand(0.35, 0.95),
        h: rand(-0.5, 0.5),
        speed: rand(0.12, 0.32) * (Math.random() < 0.5 ? -1 : 1),
        size: rand(0.8, 2.2),
        phase: rand(0, Math.PI * 2),
      })),
    };
    this.mode = 'care';
    // 海にいないときは、寄り添うために現れる
    this.gather();
  }

  /** 寄り添いを最後まで待たずに終える。いきものの動きは途中で飛ばさず、そのまま続ける */
  skipCare() {
    if (!this.care || this.care.done) return;
    this.care.done = true;
    this.care.onDone();
  }

  // ---------------------------------------------------------------- setup

  private resize = () => {
    const parent = this.canvas.parentElement;
    const rect = (parent ?? this.canvas).getBoundingClientRect();
    const W = Math.max(1, Math.round(rect.width));
    const H = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (W === this.W && H === this.H && dpr === this.dpr) return;
    const first = this.W === 0;
    const sx = first ? 1 : W / this.W;
    const sy = first ? 1 : H / this.H;
    this.W = W;
    this.H = H;
    this.dpr = dpr;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.canvas.style.width = `${W}px`;
    this.canvas.style.height = `${H}px`;
    if (!first) {
      for (const s of this.sims.values()) {
        s.x *= sx;
        s.y *= sy;
        s.tx *= sx;
        s.ty *= sy;
      }
      for (const b of this.bubbles) {
        b.x *= sx;
        b.y *= sy;
      }
    }
  };

  private initAmbient() {
    this.motes = Array.from({ length: 110 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: Math.random(),
      vx: rand(-0.004, 0.004),
      vy: rand(-0.012, -0.002),
      tw: rand(0, Math.PI * 2),
    }));
    this.rays = Array.from({ length: 8 }, (_, i) => ({
      u: (i + 0.5) / 8 + rand(-0.05, 0.05),
      w: rand(0.03, 0.09),
      spread: rand(0.1, 0.32),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.05, 0.14),
      strength: rand(0.5, 1),
    }));
    this.bubbles = [];
  }

  private newBubble(initial: boolean): Bubble {
    return {
      x: rand(0, this.W || 400),
      y: initial ? rand(0, this.H || 800) : (this.H || 800) + rand(10, 120),
      r: Math.random() < 0.8 ? rand(1.2, 3.2) : rand(3.5, 6.5),
      speed: rand(16, 42),
      wob: rand(3, 9),
      phase: rand(0, Math.PI * 2),
    };
  }

  private baseSize() {
    return clamp(Math.min(this.W, this.H * 0.62) * 0.19, 54, 104);
  }

  private freeBounds() {
    const m = this.baseSize() * 0.45;
    return {
      x0: m,
      x1: this.W - m,
      y0: this.insets.top + this.baseSize() * 0.55,
      y1: this.H - this.insets.bottom - this.baseSize() * 0.55,
    };
  }

  private spawn(c: Creature): Sim {
    const b = this.freeBounds();
    const z = rand(0, 1);
    const s: Sim = {
      id: c.id,
      kind: c.kind,
      shape: c.shape,
      order: this.orderSeq++,
      x: rand(b.x0, b.x1),
      y: rand(b.y0, b.y1),
      vx: rand(-6, 6),
      vy: rand(-4, 4),
      z,
      zTarget: z,
      zRetargetAt: this.time + rand(10, 30),
      sizeMul: rand(0.86, 1.14),
      phase: rand(0, 100),
      // 1回の羽ばたきに3〜5秒ほどかける
      flapHz: rand(0.2, 0.3),
      flapPhase: rand(0, Math.PI * 2),
      maxSpeed: rand(9, 20),
      tx: 0,
      ty: 0,
      retargetAt: 0,
      angle: 0,
      look: 0,
      face: 0,
      side: 1,
      alpha: 0,
      removing: false,
      sinking: false,
      embrace: 0,
      size: 60,
    };
    s.side = Math.random() < 0.5 ? -1 : 1;
    this.pickWanderTarget(s);
    s.face = s.side;
    return s;
  }

  private pickWanderTarget(s: Sim) {
    const b = this.freeBounds();
    if (SWIMMERS.has(s.shape)) {
      // 泳ぐ生物は、何度も左右を向かないよう、画面の端の近くまで泳いでから振り返る
      const ahead = s.side > 0 ? b.x1 - s.x : s.x - b.x0;
      if (ahead < (b.x1 - b.x0) * 0.25) s.side = s.side > 0 ? -1 : 1;
      const margin = rand(0, (b.x1 - b.x0) * 0.1);
      s.tx = s.side > 0 ? b.x1 - margin : b.x0 + margin;
      s.ty = clamp(s.y + rand(-0.2, 0.2) * this.H, b.y0, b.y1);
      s.retargetAt = this.time + 90;
      return;
    }
    // 現在地から遠すぎない場所へ、ゆっくり向かう
    const range = Math.max(this.W, this.H) * 0.45;
    s.tx = clamp(s.x + rand(-range, range), b.x0, b.x1);
    s.ty = clamp(s.y + rand(-range * 0.6, range * 0.6), b.y0, b.y1);
    s.retargetAt = this.time + rand(9, 20);
  }

  // ---------------------------------------------------------------- loop

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.05);
    this.time += dt;
    if (this.W < 2 || this.H < 2) {
      this.resize();
      return;
    }
    this.update(dt);
    this.render();
  };

  private lineY() {
    return boundaryY(this.H, this.insets, this.white);
  }

  /** 心の状態モードでの、各生物の目標位置 */
  private computeStateTargets(): Map<string, { x: number; y: number; fit: number }> {
    const out = new Map<string, { x: number; y: number; fit: number }>();
    const W = this.W;
    const ly = this.lineY();
    const base = this.baseSize();
    const margin = base * 0.42;
    const cx = W / 2;
    const labelL = cx - LABEL_HALF_W;
    const labelR = cx + LABEL_HALF_W;

    const groups: [CreatureKind, number, number, number, number][] = [
      // kind, regionTop, regionBottom, labelTop, labelBottom
      [
        'white',
        this.insets.top + TOP_BAR_BOTTOM + 6,
        ly - 16,
        ly - LABEL_GAP - LABEL_H,
        ly,
      ],
      [
        'black',
        ly + 16,
        this.H - this.insets.bottom - 14,
        ly,
        ly + LABEL_GAP + LABEL_H,
      ],
    ];

    for (const [kind, top, bottom, lt, lb] of groups) {
      const list = [...this.sims.values()]
        .filter((s) => s.kind === kind && !s.removing)
        .sort((a, b) => a.order - b.order);
      const n = list.length;
      if (!n) continue;
      const h = Math.max(1, bottom - top);
      const area = (W - margin * 2) * h - LABEL_HALF_W * 2 * Math.min(h, LABEL_H);
      const fit = clamp(Math.sqrt(Math.max(area, 1) / (n * base * base * 1.25)), 0.42, 1);
      list.forEach((s, i) => {
        const u = (0.31 + i * 0.6180339) % 1;
        const v = n === 1 ? 0.5 : (i + 0.5) / n;
        const half = base * fit * 0.5;
        let x = margin + u * (W - margin * 2);
        let y = top + half + v * Math.max(0, h - half * 2);
        // 文字ブロックの上には置かない
        if (y + half * 0.8 > lt && y - half * 0.8 < lb && x > labelL - half * 0.7 && x < labelR + half * 0.7) {
          const roomTopEnd = lt - half * 0.8;
          const roomBottomStart = lb + half * 0.8;
          if (kind === 'white' && roomTopEnd - top > half * 1.6) {
            y = clamp(y, top + half, roomTopEnd);
          } else if (kind === 'black' && bottom - roomBottomStart > half * 1.6) {
            y = clamp(y, roomBottomStart, bottom - half);
          } else {
            x = x < cx ? labelL - half * 0.8 : labelR + half * 0.8;
          }
        }
        out.set(s.id, { x, y, fit });
      });
    }
    return out;
  }

  private update(dt: number) {
    this.rotate();
    const voyage = this.voyage;
    if (voyage) {
      voyage.update(dt);
      this.scenery.accompany(dt, this.W, voyage.amount, voyage.leaving, voyage.pose);
    } else {
      this.scenery.update(dt, this.W, this.H, this.mode === 'free');
    }
    this.school.update(dt, this.mode === 'free' || this.mode === 'trip');
    const trip = this.trip;
    const turtleShown = this.turtleOn && (this.mode === 'free' || !!trip) && !this.birth?.holding;
    if (trip) {
      this.turtle.side = trip.side;
      const before = trip.travelled;
      trip.update(dt, this.W, this.H, this.insets, this.turtle);
      this.pan += -trip.dir * (trip.travelled - before) * this.W;
    }
    this.turtle.update(dt, this.W, this.H, this.insets, turtleShown, trip ? trip.goal(this.W, this.H, this.insets) : null, trip?.cruising ?? 0);
    const t = this.time;
    const W = this.W;
    const H = this.H;

    // 明るさは割合に合わせてゆっくり変化
    const targetBright = this.white / 100;
    this.bright += (targetBright - this.bright) * Math.min(1, dt * 2.2);
    const showLine = this.mode === 'state';
    this.lineAmt += ((showLine ? 1 : 0) - this.lineAmt) * Math.min(1, dt * 2.4);
    this.stateAmt += ((this.mode === 'state' ? 1 : 0) - this.stateAmt) * Math.min(1, dt * 1.2);
    this.dim += ((this.mode === 'care' ? 0.42 : 1) - this.dim) * Math.min(1, dt * 1.5);

    // 環境
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(t * 0.3 + m.tw) * 0.002) * dt;
      m.y += m.vy * dt * (0.5 + m.z);
      if (m.y < -0.02) {
        m.y = 1.02;
        m.x = Math.random();
      }
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;
    }
    const bubbleCount = Math.round(14 + 10 * this.bright);
    while (this.bubbles.length < bubbleCount) this.bubbles.push(this.newBubble(this.bubbles.length < 6 && t < 1));
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= b.speed * dt * (0.7 + b.r * 0.08);
      if (b.y < -20) {
        if (this.bubbles.length > bubbleCount) this.bubbles.splice(i, 1);
        else this.bubbles[i] = this.newBubble(false);
      }
    }

    // 誕生の光
    if (this.birth) {
      this.birth.update(dt);
      if (this.birth.finished || !this.sims.has(this.birth.id)) this.birth = null;
    }
    const birth = this.birth;

    // 生物
    const stateTargets = this.mode === 'state' ? this.computeStateTargets() : null;
    const base = this.baseSize();
    const ly = this.lineY();
    const care = this.care;
    const careEl = care ? t - care.t0 : 0;
    const sims = [...this.sims.values()];
    const b = this.freeBounds();

    for (const s of sims) {
      // 表示サイズ
      const freeSize = base * (0.55 + 0.62 * s.z) * s.sizeMul;
      let size = freeSize;
      const st = stateTargets?.get(s.id);
      if (st) size = lerp(freeSize, base * (0.78 + 0.3 * s.z) * s.sizeMul * st.fit, this.stateAmt);
      else if (this.stateAmt > 0.01) size = lerp(freeSize, s.size, this.stateAmt);
      s.size = lerp(s.size, size, Math.min(1, dt * 3));

      // 奥行きのゆらぎ
      if (t > s.zRetargetAt) {
        s.zTarget = rand(0, 1);
        s.zRetargetAt = t + rand(14, 32);
      }
      if (s.sinking) s.z += (0 - s.z) * Math.min(1, dt * 0.4);
      else if (this.mode === 'free') s.z += clamp(s.zTarget - s.z, -1, 1) * dt * 0.05;

      let ax = 0;
      let ay = 0;
      const isCareBlack = care && s.id === care.blackId;
      const isCareWhite = care && s.id === care.whiteId;

      if (care && (isCareBlack || isCareWhite)) {
        const bSim = this.sims.get(care.blackId);
        const bx = W / 2;
        const by = clamp(H * 0.56, this.insets.top + 200, H - this.insets.bottom - 140);
        if (isCareBlack) {
          ax = (bx - s.x) * 1.1 - s.vx * 1.9;
          ay = (by - s.y) * 1.1 - s.vy * 1.9;
          s.z += (0.85 - s.z) * dt * 0.8;
          s.look += ((this.sims.get(care.whiteId)?.x ?? bx) < s.x ? -1 : 1) * dt * 0.6;
        } else {
          if (!care.wStart) care.wStart = { x: s.x, y: s.y };
          const bSize = bSim?.size ?? base;
          // 前に長い姿どうしは、重ならないよう少し離れて寄り添う
          const front = (shape?: CreatureShape) => (!shape ? 0 : SWIMMERS.has(shape) ? 0.2 : shape === 'octopus' ? 0.15 : 0);
          const long = front(s.shape) + front(bSim?.shape);
          const ex = (bSim?.x ?? bx) - bSize * (0.62 + long) * (care.wStart.x <= bx ? 1 : -1);
          const ey = (bSim?.y ?? by) - bSize * 0.12;
          const k = ease(smooth(1.2, 7.4, careEl));
          const tx = lerp(care.wStart.x, ex, k);
          const ty = lerp(care.wStart.y, ey, k) - Math.sin(k * Math.PI) * 40;
          ax = (tx - s.x) * 3 - s.vx * 3;
          ay = (ty - s.y) * 3 - s.vy * 3;
          s.z += (0.88 - s.z) * dt * 0.8;
          s.look += ((bSim?.x ?? bx) < s.x ? -1 : 1) * dt * 0.8;
        }
        s.look = clamp(s.look, -1, 1);
        const target = smooth(6.2, 9, careEl);
        s.embrace += (target * (care.done ? 0.85 : 1) - s.embrace) * Math.min(1, dt * 1.5);
      } else if (st) {
        // 心の状態モード：自分の領域の目標位置へ、なめらかに
        const hover = Math.sin(t * 0.5 + s.phase) * 6;
        ax = (st.x + Math.cos(t * 0.37 + s.phase) * 5 - s.x) * 1.5 - s.vx * 2.3;
        ay = (st.y + hover - s.y) * 1.5 - s.vy * 2.3;
        // 自分の領域の外にいるときは、強めに押し戻す（境界線と重ならないように）
        const half = s.size * 0.52;
        if (s.kind === 'white') {
          const lim = ly - 12 - half;
          if (s.y > lim) ay -= (s.y - lim) * 6 * this.stateAmt;
        } else {
          const lim = ly + 12 + half;
          if (s.y < lim) ay += (lim - s.y) * 6 * this.stateAmt;
        }
        s.look *= 1 - dt;
      } else if (birth?.id === s.id && birth.holding) {
        // 生まれるまでは、光の中にとどまる
        ax = (birth.x - s.x) * 3 - s.vx * 3;
        ay = (birth.y - s.y) * 3 - s.vy * 3;
      } else {
        // 自由遊泳：目的地へゆっくり
        if (t > s.retargetAt || Math.hypot(s.tx - s.x, s.ty - s.y) < 24) this.pickWanderTarget(s);
        const dx = s.tx - s.x;
        const dy = s.ty - s.y;
        const d = Math.hypot(dx, dy) || 1;
        // 横切って泳ぐ生物は、ゆったり進んで、振り返るまでの間を長くとる
        const pace = SWIMMERS.has(s.shape) ? 0.6 : 1;
        const sp = s.maxSpeed * pace * (0.6 + 0.6 * s.z) * Math.min(1, d / 80);
        ax = ((dx / d) * sp - s.vx) * 0.45;
        ay = ((dy / d) * sp - s.vy) * 0.45;
        // ふわふわと漂う
        ay += Math.sin(t * 0.8 + s.phase) * 2.2;
        // 画面端から優しく離れる
        if (s.x < b.x0) ax += (b.x0 - s.x) * 0.5;
        if (s.x > b.x1) ax -= (s.x - b.x1) * 0.5;
        if (s.y < b.y0) ay += (b.y0 - s.y) * 0.5;
        if (s.y > b.y1) ay -= (s.y - b.y1) * 0.5;
        if (care) {
          // 寄り添いの間は中央を空ける
          const cx = W / 2;
          const cy = H * 0.56;
          const dd = Math.hypot(s.x - cx, s.y - cy);
          const R = base * 2.2;
          if (dd < R) {
            ax += ((s.x - cx) / (dd || 1)) * (R - dd) * 0.8;
            ay += ((s.y - cy) / (dd || 1)) * (R - dd) * 0.8;
          }
        }
        if (birth?.holding && !care) {
          // 誕生の間は、光のまわりを空ける
          const dd = Math.hypot(s.x - birth.x, s.y - birth.y) || 1;
          const R = base * 1.7;
          if (dd < R) {
            ax += ((s.x - birth.x) / dd) * (R - dd) * 0.7;
            ay += ((s.y - birth.y) / dd) * (R - dd) * 0.7;
          }
        }
        s.look *= 1 - dt;
      }
      if (!(care && (isCareBlack || isCareWhite))) s.embrace *= 1 - Math.min(1, dt * 0.6);

      s.vx += ax * dt;
      s.vy += ay * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      // 速く泳ぐときは、羽ばたきもわずかに速くなる
      const speed = Math.hypot(s.vx, s.vy);
      s.flapPhase += dt * s.flapHz * (1 + Math.min(0.3, speed / 100)) * Math.PI * 2;

      // 傾き：進行方向へ少しだけ
      let targetAngle = clamp(s.vx * 0.012, -0.42, 0.42);
      if (SWIMMERS.has(s.shape)) {
        // 頭を前にして泳ぐ。寄り添うときは相手のほうを向き、上り下りに合わせて体を傾ける
        if (care && Math.abs(s.look) > 0.3) s.side = s.look < 0 ? -1 : 1;
        // ほかの生物に押されただけでは、向きを変えない。割合の画面では、遠くへ移るときだけ行き先を向く
        else if (st && Math.abs(st.x - s.x) > s.size) s.side = st.x < s.x ? -1 : 1;
        // 振り返るのに3秒ほどかける
        s.face += clamp((s.side - s.face) * 1.6, -0.7, 0.7) * dt;
        targetAngle = clamp(s.vy * 0.03, -0.4, 0.4) * s.face;
      } else if (s.shape === 'octopus') {
        // タコの口は、いつも同じほうを向く。寄り添うときだけ、ゆっくり相手のほうへ向ける
        if (care && Math.abs(s.look) > 0.3) s.side = s.look < 0 ? -1 : 1;
        s.face += clamp((s.side - s.face) * 1.6, -0.7, 0.7) * dt;
      }
      s.angle += (targetAngle - s.angle) * Math.min(1, dt * 1.4);

      // 出現・消滅のフェード
      const targetAlpha = s.removing ? 0 : 1;
      if (birth?.id === s.id && birth.holding) s.alpha = birth.alpha;
      else s.alpha += (targetAlpha - s.alpha) * Math.min(1, dt * (s.sinking && this.mode === 'free' ? 0.5 : s.removing ? 1.8 : 0.9));
      if (s.removing && s.alpha < 0.02) this.sims.delete(s.id);
    }

    // 生物どうしが重なりすぎないように
    const strength = this.mode === 'state' ? 2.2 : 0.6;
    for (let i = 0; i < sims.length; i++) {
      for (let j = i + 1; j < sims.length; j++) {
        const a = sims[i];
        const c = sims[j];
        if (care && (a.id === care.whiteId || c.id === care.whiteId)) continue;
        if ((this.mode === 'free' || this.mode === 'voyage' || this.mode === 'trip') && Math.abs(a.z - c.z) > 0.35) continue;
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const min = (a.size + c.size) * 0.4;
        if (d < min) {
          const f = ((min - d) / min) * strength * 60 * dt;
          a.vx -= (dx / d) * f;
          a.vy -= (dy / d) * f;
          c.vx += (dx / d) * f;
          c.vy += (dy / d) * f;
        }
      }
    }

    if (care && !care.done && careEl > CARE_DURATION) {
      care.done = true;
      care.onDone();
    }
  }

  // ---------------------------------------------------------------- render

  private render() {
    const { ctx, W, H, dpr } = this;
    const t = this.time;
    const br = this.bright;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // 水面をすっかり抜けている間は、隠れて見えない海の中を描かない
    if (this.voyage && this.voyage.surface >= 1) {
      this.drawDaylight(this.voyage);
      return;
    }

    // 背景グラデーション
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    for (let i = 0; i < BRIGHT.length; i++) {
      const [pos, c1] = BRIGHT[i];
      const c2 = DARK[i][1];
      const r = Math.round(lerp(c2[0], c1[0], br));
      const g = Math.round(lerp(c2[1], c1[1], br));
      const b = Math.round(lerp(c2[2], c1[2], br));
      bg.addColorStop(pos, `rgb(${r},${g},${b})`);
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const voyage = this.voyage;
    const trip = this.trip;
    voyage?.drawDeep(ctx, W, H);
    trip?.drawFarSea(ctx, W, H);
    /** いつもの海の景色の濃さ。クジラについていくと薄れる */
    const near = 1 - (voyage?.amount ?? 0);

    // 水面から差し込む大きな光
    ctx.globalAlpha = 0.35 + 0.65 * near;
    {
      const g = ctx.createRadialGradient(W * 0.5, -H * 0.08, 0, W * 0.5, -H * 0.08, H * 0.75);
      g.addColorStop(0, `rgba(235,255,255,${0.32 + 0.22 * br})`);
      g.addColorStop(0.35, `rgba(170,240,250,${0.1 + 0.1 * br})`);
      g.addColorStop(1, 'rgba(120,220,240,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // 光の筋
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rays) {
      const sway = Math.sin(t * r.speed + r.phase);
      const flick = 0.6 + 0.4 * Math.sin(t * r.speed * 2.3 + r.phase * 2);
      const x0 = W * (r.u + sway * 0.03);
      const w0 = W * r.w;
      const len = H * (0.7 + 0.25 * r.strength);
      const skew = W * (0.08 + sway * 0.05);
      const w1 = w0 + W * r.spread;
      const a = (0.05 + 0.07 * br) * r.strength * flick;
      const g = ctx.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, `rgba(230,255,255,${a})`);
      g.addColorStop(0.5, `rgba(200,245,255,${a * 0.45})`);
      g.addColorStop(1, 'rgba(200,245,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0 - w0 / 2, -10);
      ctx.lineTo(x0 + w0 / 2, -10);
      ctx.lineTo(x0 + skew + w1 / 2, len);
      ctx.lineTo(x0 + skew - w1 / 2, len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    // 奥を通り過ぎるクジラと、できたことの数だけいるアジの群れ
    voyage?.drawSeas(ctx, W, H);
    const shift = trip?.homeShift(W) ?? 0;
    ctx.save();
    ctx.translate(shift, 0);
    this.scenery.draw(ctx, W, H, voyage ? whaleLine(H, voyage.surface) : undefined);
    this.school.draw(ctx, W, H);
    ctx.restore();

    // 奥の光の粒
    this.drawMotes(false);

    // 心の状態モードの領域の陰影
    if (this.lineAmt > 0.01) this.drawRegionShade();

    // 寄り添いの光（生物の後ろ）
    if (this.care) this.drawCareBack();

    // 生物（奥から順に）
    const sims = [...this.sims.values()].sort((a, b) => a.z - b.z);
    const care = this.care;
    const together = new Set(trip?.companions.map((c) => c.id));
    for (const s of sims) {
      // 一緒に帰る途中のものは、亀のそばに描く
      if (together.has(s.id) || Math.abs(shift) > W + s.size) continue;
      if (voyage) {
        this.drawFromAfar(voyage, s);
        continue;
      }
      const focus = care && (s.id === care.blackId || s.id === care.whiteId);
      const depthAlpha = 0.5 + 0.5 * s.z;
      const alpha = s.alpha * (focus ? 1 : depthAlpha * this.dim + (1 - this.dim) * 0.05);
      const speed = Math.hypot(s.vx, s.vy);
      const born = this.birth?.id === s.id ? this.birth : null;
      born?.draw(ctx, s.x, s.y, s.size);
      drawCreature(ctx, s.shape, {
        x: s.x + shift,
        y: s.y,
        size: s.size * (born?.scale ?? 1),
        angle: s.angle,
        t: t + s.phase,
        flapPhase: s.flapPhase,
        flap: Math.min(1, 0.25 + speed / 30),
        kind: s.kind,
        alpha: Math.min(1, alpha),
        embrace: s.embrace,
        look: s.look,
        face: s.face,
      });
    }

    trip?.draw(ctx, W, this.farSize());
    this.turtle.draw(ctx, this.baseSize() * 1.12);

    if (this.care) this.drawCareFront();

    // 手前の粒と泡
    this.drawMotes(true);
    ctx.globalAlpha = near;
    this.drawBubbles();

    // 水面のゆらぎ
    this.drawSurface();
    ctx.globalAlpha = 1;

    if (voyage && voyage.surface > 0) this.drawDaylight(voyage);

    // 境界線
    if (this.lineAmt > 0.01) this.drawBoundary();

    // 周辺減光。水面を抜けるにつれて薄れる
    ctx.globalAlpha = 1 - (voyage?.surface ?? 0);
    {
      const g = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.8);
      g.addColorStop(0, 'rgba(0,10,30,0)');
      g.addColorStop(1, `rgba(0,10,30,${0.32 - 0.12 * br})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }

  /** クジラと上がった海の上 */
  private drawDaylight(voyage: Voyage) {
    const { ctx, W, H } = this;
    const spouts: { age: number; x: number; y: number }[] = [];
    const whale = () => {
      const hole = this.scenery.drawAfloat(ctx, W, H, floatY(H), whaleLine(H, voyage.surface));
      if (hole) for (const age of voyage.breaths) spouts.push({ age, ...hole });
    };
    this.daylight.draw(ctx, W, H, this.time, voyage.surface, voyage.wake, whale, spouts);
  }

  /** 視点が引くにつれて、いきものが小さな光に変わる */
  private drawFromAfar(voyage: Voyage, s: Sim) {
    const { ctx, W, H } = this;
    const a = voyage.amount;
    const [x, y] = voyage.place(s.x, s.y, W, H);
    const body = s.alpha * (0.5 + 0.5 * s.z) * (1 - smooth(0.6, 0.95, a));
    if (body > 0.01) {
      drawCreature(ctx, s.shape, {
        x,
        y,
        size: s.size * voyage.zoom,
        angle: s.angle,
        t: this.time + s.phase,
        flapPhase: s.flapPhase,
        flap: 0.4,
        kind: s.kind,
        alpha: body,
        embrace: s.embrace,
        look: s.look,
        face: s.face,
      });
    }
    ctx.globalCompositeOperation = 'lighter';
    voyage.drawLight(ctx, x, y, 3.4 + 1.4 * s.z, s.kind, s.alpha * smooth(0.5, 0.95, a), s.phase);
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawMotes(front: boolean) {
    const { ctx, W, H } = this;
    const t = this.time;
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      if (front !== m.z > 0.7) continue;
      const tw = 0.5 + 0.5 * Math.sin(t * (0.8 + m.z) + m.tw);
      const depthFade = 1 - m.y * 0.45;
      const a = (0.12 + 0.45 * m.z) * tw * depthFade;
      const r = 0.5 + m.z * 1.5;
      const x = wrap(m.x * W + this.pan * (0.3 + 0.7 * m.z), W);
      const y = m.y * H;
      if (m.z > 0.82) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
        g.addColorStop(0, `rgba(220,255,255,${a * 0.6})`);
        g.addColorStop(1, 'rgba(220,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
      }
      ctx.fillStyle = `rgba(225,252,255,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawBubbles() {
    const { ctx } = this;
    const t = this.time;
    for (const b of this.bubbles) {
      const x = wrap(b.x + Math.sin(t * 1.4 + b.phase) * b.wob + this.pan, this.W + 24);
      const y = b.y;
      ctx.beginPath();
      ctx.arc(x, y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(220,250,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(235,253,255,0.45)';
      ctx.lineWidth = b.r > 3 ? 0.9 : 0.7;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x - b.r * 0.35, y - b.r * 0.35, Math.max(0.5, b.r * 0.32), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fill();
    }
  }

  private drawSurface() {
    const { ctx, W, H } = this;
    const t = this.time;
    const br = this.bright;
    const depth = Math.min(H * 0.16, 140);
    // 水面の明るい帯
    const g = ctx.createLinearGradient(0, 0, 0, depth);
    g.addColorStop(0, `rgba(230,255,255,${0.3 + 0.18 * br})`);
    g.addColorStop(1, 'rgba(230,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, depth);

    // 揺らめく水面の線（下から見上げた波）
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const y0 = 4 + k * k * 2.8 + k * 5;
      const a = (0.17 - k * 0.026) * (0.6 + 0.4 * br);
      if (a <= 0) continue;
      ctx.beginPath();
      const step = 8;
      for (let x = -step; x <= W + step; x += step) {
        const y =
          y0 +
          Math.sin(x * (0.022 - k * 0.0015) + t * (0.7 + k * 0.08) + k) * (2.4 + k * 0.5) +
          Math.sin(x * 0.051 - t * 1.1 + k * 2.1) * 1.3;
        if (x === -step) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(240,255,255,${a})`;
      ctx.lineWidth = 1.6 - k * 0.12;
      ctx.stroke();
    }
    // 水面のきらめき（やわらかな光だまり）
    for (let i = 0; i < 9; i++) {
      const px = ((i * 131.7 + t * (5 + (i % 3) * 2)) % (W + 120)) - 60;
      const py = 6 + ((i * 23) % Math.max(20, depth * 0.45));
      const a = 0.1 * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 1.7)) * (0.6 + 0.4 * br);
      const rx = 40 + (i % 4) * 14;
      const sg = ctx.createRadialGradient(px, py, 0, px, py, rx);
      sg.addColorStop(0, `rgba(255,255,255,${a})`);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, 0.22);
      ctx.translate(-px, -py);
      ctx.fillRect(px - rx, py - rx, rx * 2, rx * 2);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  private boundaryPathY(x: number, base: number) {
    const t = this.time;
    const taper = Math.min(1, Math.abs(x - this.W / 2) / 70);
    return (
      base +
      taper *
        (Math.sin(x * 0.017 + t * 0.9) * 2.6 + Math.sin(x * 0.041 - t * 1.25) * 1.3)
    );
  }

  private drawRegionShade() {
    const { ctx, W, H } = this;
    const ly = this.lineY();
    const a = this.lineAmt;
    // 黒い領域はわずかに深く
    const g = ctx.createLinearGradient(0, ly, 0, Math.min(H, ly + 140));
    g.addColorStop(0, 'rgba(2,10,30,0)');
    g.addColorStop(1, `rgba(2,10,30,${0.2 * a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, ly, W, H - ly);
    // 白い領域はわずかに明るく
    const g2 = ctx.createLinearGradient(0, Math.max(0, ly - 160), 0, ly);
    g2.addColorStop(0, 'rgba(220,250,255,0)');
    g2.addColorStop(1, `rgba(220,250,255,${0.07 * a})`);
    ctx.fillStyle = g2;
    ctx.fillRect(0, Math.max(0, ly - 160), W, Math.min(160, ly));
  }

  private drawBoundary() {
    const { ctx, W } = this;
    const ly = this.lineY();
    const a = this.lineAmt;
    const t = this.time;
    const trace = () => {
      ctx.beginPath();
      const step = 6;
      for (let x = -step; x <= W + step; x += step) {
        const y = this.boundaryPathY(x, ly);
        if (x === -step) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };
    ctx.globalCompositeOperation = 'lighter';
    // 広い発光
    const glow = ctx.createLinearGradient(0, ly - 30, 0, ly + 30);
    glow.addColorStop(0, 'rgba(160,240,255,0)');
    glow.addColorStop(0.5, `rgba(160,240,255,${0.14 * a})`);
    glow.addColorStop(1, 'rgba(160,240,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, ly - 30, W, 60);
    ctx.lineCap = 'round';
    trace();
    ctx.strokeStyle = `rgba(150,235,255,${0.12 * a})`;
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = `rgba(190,245,255,${0.28 * a})`;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    // 中心の線：端に行くほど淡く
    const lg = ctx.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, `rgba(240,255,255,${0.25 * a})`);
    lg.addColorStop(0.5, `rgba(255,255,255,${0.98 * a})`);
    lg.addColorStop(1, `rgba(240,255,255,${0.25 * a})`);
    ctx.strokeStyle = lg;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // 線上を流れる光
    for (let i = 0; i < 3; i++) {
      const px = ((t * 26 + i * W * 0.37) % (W + 80)) - 40;
      const py = this.boundaryPathY(px, ly);
      const g = ctx.createRadialGradient(px, py, 0, px, py, 22);
      g.addColorStop(0, `rgba(230,255,255,${0.35 * a})`);
      g.addColorStop(1, 'rgba(230,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - 22, py - 22, 44, 44);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  private careBlack() {
    return this.care ? this.sims.get(this.care.blackId) : undefined;
  }

  private careEnvelop() {
    if (!this.care) return 0;
    const el = this.time - this.care.t0;
    return smooth(6.2, 9, el) * (this.care.done ? 0.85 : 1);
  }

  private drawCareBack() {
    const b = this.careBlack();
    if (!b) return;
    const e = this.careEnvelop();
    if (e <= 0.001) return;
    const { ctx } = this;
    const t = this.time;
    const R = b.size * (1.5 + 0.08 * Math.sin(t * 1.2));
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, R * 1.6);
    g.addColorStop(0, `rgba(235,252,255,${0.3 * e})`);
    g.addColorStop(0.45, `rgba(200,240,255,${0.14 * e})`);
    g.addColorStop(1, 'rgba(190,235,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - R * 1.6, b.y - R * 1.6, R * 3.2, R * 3.2);
    // ゆっくり広がる光の輪
    for (let k = 0; k < 3; k++) {
      const p = (t * 0.18 + k / 3) % 1;
      const rr = b.size * (0.5 + 1.3 * p);
      ctx.beginPath();
      ctx.arc(b.x, b.y, rr, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(230,252,255,${0.1 * Math.sin(p * Math.PI) * e})`;
      ctx.lineWidth = 6 * (1 - p) + 1;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawCareFront() {
    const b = this.careBlack();
    const care = this.care;
    if (!b || !care) return;
    const e = this.careEnvelop();
    if (e <= 0.001) return;
    const { ctx } = this;
    const t = this.time;
    ctx.globalCompositeOperation = 'lighter';
    for (const sp of care.sparkles) {
      const a = sp.a + t * sp.speed;
      const r = b.size * (0.55 + sp.r * 0.75);
      const x = b.x + Math.cos(a) * r;
      const y = b.y + Math.sin(a) * r * 0.75 + sp.h * b.size - ((t * 6 + sp.phase * 10) % 30) * 0.4;
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + sp.phase);
      const rad = sp.size * 3;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(255,255,255,${0.8 * e * tw})`);
      g.addColorStop(1, 'rgba(220,250,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // 包み込む薄いヴェール
    const veil = ctx.createRadialGradient(b.x, b.y - b.size * 0.05, b.size * 0.2, b.x, b.y, b.size * 0.85);
    veil.addColorStop(0, `rgba(230,250,255,${0.1 * e})`);
    veil.addColorStop(1, 'rgba(230,250,255,0)');
    ctx.fillStyle = veil;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.size * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
}
