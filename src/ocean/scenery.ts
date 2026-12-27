/**
 * 海の奥をときどき通り過ぎる、白いクジラ。
 * 心のいきものではないので、淡く、ゆっくり動かす。長押しすると、ついていける。
 */
import type { WhalePose } from './voyage';

interface Visitor {
  /** 進む向き。1 は右へ、-1 は左へ */
  dir: 1 | -1;
  /** 画面の端に入り始めてから進んだ距離 */
  travel: number;
  speed: number;
  /** 全長 */
  length: number;
  y: number; // 0..1
  phase: number;
}

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** 水の中にいるときの、水の境目の高さ(画面の少し上) */
const DEEP_NEAR = -40;

export class Scenery {
  private visitor: Visitor | null = null;
  private wait = rand(20, 40);
  private shown = 0;
  private time = 0;
  /** クジラをいったん小さく描いておく場所。ぼかして重ねるために使う */
  /** クジラについていくときの、視点の引き具合 0..1 */
  private apart = 0;
  /** ついていく間の姿勢 */
  private pose: WhalePose | null = null;
  private mist: HTMLCanvasElement | null = null;

  /** calm が false の間(割合を選んでいるときなど)は、姿を消して新しくも現れない */
  update(dt: number, W: number, H: number, calm: boolean) {
    this.time += dt;
    this.pose = null;
    this.shown += ((calm ? 1 : 0) - this.shown) * Math.min(1, dt * 0.9);
    const v = this.visitor;
    if (v) {
      v.travel += v.speed * dt;
      if (v.travel > W + v.length * 1.65) {
        this.visitor = null;
        this.wait = rand(45, 100);
      }
      return;
    }
    if (!calm) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.visitor = this.create(W, H);
  }

  /** クジラにふれているか。触れていれば、進む向きを返す */
  whaleAt(x: number, y: number, W: number, H: number): 1 | -1 | null {
    const v = this.visitor;
    if (!v || this.shown < 0.5) return null;
    const along = v.travel - v.length;
    const cx = v.dir > 0 ? along : W - along;
    return Math.hypot((x - cx) / (v.length * 0.52), (y - H * v.y) / (v.length * 0.13 + 24)) <= 1 ? v.dir : null;
  }

  /** ついていく間、クジラは画面の中ほどへ寄り、帰り道ではまた自分の道を泳いでいく */
  accompany(dt: number, W: number, amount: number, leaving: boolean, pose: WhalePose) {
    this.time += dt;
    this.apart = amount;
    this.pose = pose;
    const v = this.visitor;
    if (!v) return;
    if (leaving) {
      v.travel += v.speed * dt * (1 - amount);
      return;
    }
    const step = (d: number, max: number) => Math.min(max, Math.max(-max, d * 0.3)) * Math.min(1, amount * 12) * dt;
    v.travel += step(v.length + W / 2 - v.travel, 40);
    v.y += step(0.38 - v.y, 0.03);
  }

  private create(W: number, H: number): Visitor {
    const length = Math.min(820, Math.min(W, H * 0.62) * rand(1.2, 1.38));
    return {
      dir: Math.random() < 0.5 ? 1 : -1,
      // 画面のすぐ外から始める
      travel: length * 0.42,
      speed: rand(14, 17),
      length,
      y: rand(0.3, 0.52),
      phase: rand(0, TAU),
    };
  }

  /** クジラの今の位置と大きさ。near は、クジラのいるところの水面の高さ */
  private place(v: Visitor, W: number, H: number, near: number) {
    const along = v.travel - v.length;
    // 視点が引くと、全身が見えてくる
    const k = 1 + (Math.min(1, (W * 0.8) / v.length) - 1) * this.apart;
    const L = v.length * k;
    let x = v.dir > 0 ? along : W - along;
    let y = H * v.y + Math.sin(this.time * 0.16 + v.phase) * H * 0.012;
    const p = this.pose;
    if (p) {
      x += v.dir * p.ahead * L;
      const bob = Math.sin(this.time * 0.55) * L * 0.008 * (1 - p.deep);
      y = near + p.deep * (y - DEEP_NEAR) + p.low * L + bob;
    }
    return { x, y, k, L, pitch: p?.pitch ?? 0 };
  }

  private drawAt(ctx: CanvasRenderingContext2D, v: Visitor, at: { x: number; y: number; k: number; pitch: number }, sunlit: boolean, alpha = 1) {
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.scale(v.dir * at.k, at.k);
    ctx.rotate(-at.pitch);
    this.drawMistyWhale(ctx, v, sunlit, alpha);
    ctx.restore();
  }

  draw(ctx: CanvasRenderingContext2D, W: number, H: number, near = DEEP_NEAR) {
    const v = this.visitor;
    if (!v || this.shown < 0.01) return;
    this.drawAt(ctx, v, this.place(v, W, H, near), false);
  }

  /** 水面のクジラ。水の上に出ているところをはっきり、水の中はうっすら描く。潮を吹く場所を返す */
  drawAfloat(ctx: CanvasRenderingContext2D, W: number, H: number, near: number, line: number) {
    const v = this.visitor;
    if (!v) return null;
    const at = this.place(v, W, H, line);
    const { x: cx, y: cy, L, pitch } = at;
    this.drawAt(ctx, v, at, true, 0.16 * (1 - Math.min(1, Math.max(0, (cy - near) / (L * 0.45)))));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    for (let x = W; x >= -8; x -= 8) ctx.lineTo(x, near + Math.sin(x * 0.05 + this.time * 0.8) * 1.6);
    ctx.closePath();
    ctx.clip();
    this.drawAt(ctx, v, at, true);
    ctx.restore();

    // 体が水面を横切っているあたりの、水のきらめき。頭から入るときは頭のほうから順に沈む
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const along = (0.5 - u * 0.95) * L;
      const thick = L * 0.1 * Math.sin(Math.PI * Math.pow(u * 0.92 + 0.04, 0.6));
      const mid = cy - along * Math.sin(pitch);
      const cut = 1 - Math.min(1, Math.abs(mid - near) / (thick + L * 0.03));
      if (cut <= 0) continue;
      const x = cx + v.dir * along * Math.cos(pitch) + Math.sin(this.time * 0.6 + i * 2) * 3;
      const y = near + 2 + (i % 3) * 4 + Math.sin(this.time * 0.8 + i) * 1.2;
      ctx.strokeStyle = `rgba(255,250,232,${0.75 * Math.min(1, cut * 2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 9, y);
      ctx.quadraticCurveTo(x, y - 2.5, x + 9, y);
      ctx.stroke();
    }
    ctx.restore();
    const hx = 0.29 * L;
    const hy = -0.088 * L;
    return { x: cx + v.dir * (hx * Math.cos(pitch) + hy * Math.sin(pitch)), y: cy - hx * Math.sin(pitch) + hy * Math.cos(pitch) };
  }

  /**
   * 遠くの水に霞むように、輪郭をぼかして描く。
   * Safari では ctx.filter が使えないので、小さく描いたものを少しずつずらして重ねる。
   */
  private drawMistyWhale(ctx: CanvasRenderingContext2D, v: Visitor, sunlit = false, alpha = 1) {
    const L = v.length;
    const w = L * 1.2;
    const h = L * 0.5;
    const k = 0.5;
    const mist = (this.mist ??= document.createElement('canvas'));
    const pw = Math.ceil(w * k);
    const ph = Math.ceil(h * k);
    if (mist.width !== pw || mist.height !== ph) {
      mist.width = pw;
      mist.height = ph;
    }
    const m = mist.getContext('2d');
    if (!m) return;
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalAlpha = 1;
    m.globalCompositeOperation = 'source-over';
    m.clearRect(0, 0, pw, ph);
    m.setTransform(k, 0, 0, k, pw / 2, ph / 2);
    this.drawWhale(m, v);
    // 尾と腹のほうは、水の色に溶けていく
    m.globalCompositeOperation = 'destination-in';
    const along = m.createLinearGradient(L * 0.5, 0, -L * 0.52, 0);
    along.addColorStop(0, 'rgba(0,0,0,0.9)');
    along.addColorStop(0.3, 'rgba(0,0,0,1)');
    along.addColorStop(1, 'rgba(0,0,0,0.42)');
    m.fillStyle = along;
    m.fillRect(-w / 2, -h / 2, w, h);
    const down = m.createLinearGradient(0, -L * 0.09, 0, L * 0.17);
    down.addColorStop(0, 'rgba(0,0,0,1)');
    down.addColorStop(0.35, 'rgba(0,0,0,0.78)');
    down.addColorStop(1, 'rgba(0,0,0,0.34)');
    m.fillStyle = down;
    m.fillRect(-w / 2, -h / 2, w, h);

    const copies = 12;
    // 陽の下では、水に透けずにはっきり見える
    if (sunlit) {
      m.globalCompositeOperation = 'source-atop';
      const light = m.createLinearGradient(0, -L * 0.09, 0, L * 0.09);
      light.addColorStop(0, 'rgb(255,252,238)');
      light.addColorStop(0.45, 'rgba(232,238,246,0.92)');
      light.addColorStop(1, 'rgba(136,164,208,0.9)');
      m.globalAlpha = 0.62;
      m.fillStyle = light;
      m.fillRect(-w / 2, -h / 2, w, h);
      this.stack(ctx, mist, w, h, L * 0.006, copies, 0.24 * alpha);
      return;
    }

    // 体を包む、ほのかな光
    const pulse = 0.85 + 0.15 * Math.sin(this.time * 0.4 + v.phase);
    ctx.save();
    ctx.scale(1, 0.4);
    const glow = ctx.createRadialGradient(L * 0.1, 0, 0, L * 0.1, 0, L * 0.62);
    glow.addColorStop(0, `rgba(235,245,255,${0.13 * pulse * this.shown})`);
    glow.addColorStop(0.5, `rgba(215,240,255,${0.06 * pulse * this.shown})`);
    glow.addColorStop(1, 'rgba(200,244,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-L * 0.52, -L * 0.62, L * 1.24, L * 1.24);
    ctx.restore();

    // 光として重ねると、灰色に濁らず、水の青に白く透ける
    ctx.globalCompositeOperation = 'lighter';
    this.stack(ctx, mist, w, h, L * 0.011, copies, 0.036 * this.shown * (1 + 0.35 * this.apart));
  }

  /** 少しずつずらして重ね、輪郭をやわらかくする */
  private stack(ctx: CanvasRenderingContext2D, mist: HTMLCanvasElement, w: number, h: number, blur: number, copies: number, alpha: number) {
    ctx.globalAlpha = alpha;
    for (let i = 0; i < copies; i++) {
      const a = i * 2.4;
      const r = blur * Math.sqrt((i + 0.5) / copies);
      ctx.drawImage(mist, -w / 2 + Math.cos(a) * r, -h / 2 + Math.sin(a) * r, w, h);
    }
  }

  private drawWhale(ctx: CanvasRenderingContext2D, v: Visitor) {
    const L = v.length;
    // 尾を1回上下させるのに、10秒ほどかける
    const beat = this.time * 0.62 + v.phase;
    // u: 0 が鼻先、1 が尾のつけ根
    const spine = (u: number) => Math.sin(beat - u * 2.2) * L * 0.045 * u * u;
    const X = (u: number) => L * (0.5 - u * 0.86);
    const top = (u: number) => -L * 0.085 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.75) - L * 0.007 * u;
    const bottom = (u: number) => L * 0.115 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.5)), 0.9) + L * 0.007 * u;

    // 丸い鼻先が角ばらないよう、前のほうほど細かく区切る
    const N = 40;
    const at = (i: number) => Math.pow(i / N, 1.9);
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = at(i);
      ctx.lineTo(X(u), spine(u) + top(u));
    }
    // 尾びれ
    const ty = spine(1);
    const tilt = Math.cos(beat - 2.2) * 0.22;
    const tail = (x: number, y: number): [number, number] => [
      X(1) + (x * Math.cos(tilt) - y * Math.sin(tilt)) * L,
      ty + (x * Math.sin(tilt) + y * Math.cos(tilt)) * L,
    ];
    const curve = (c: [number, number], p: [number, number]) => ctx.quadraticCurveTo(...tail(...c), ...tail(...p));
    curve([-0.03, -0.012], [-0.125, -0.085]);
    curve([-0.12, -0.03], [-0.082, -0.004]);
    curve([-0.12, 0.012], [-0.135, 0.045]);
    curve([-0.05, 0.03], [0, 0.008]);
    for (let i = N; i >= 0; i--) {
      const u = at(i);
      ctx.lineTo(X(u), spine(u) + bottom(u));
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -L * 0.09, 0, L * 0.12);
    g.addColorStop(0, 'rgb(255,232,216)');
    g.addColorStop(0.5, 'rgb(255,224,216)');
    g.addColorStop(1, 'rgb(240,216,222)');
    ctx.fillStyle = g;
    ctx.fill();

    // のどのすじ
    ctx.strokeStyle = 'rgba(60,120,165,0.6)';
    ctx.lineWidth = L * 0.005;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const u = 0.07 + k * 0.012 + (i / 8) * 0.3;
        ctx.lineTo(X(u), spine(u) + bottom(u) * (0.46 + k * 0.14));
      }
      ctx.stroke();
    }

    // 胸びれ
    ctx.save();
    ctx.translate(X(0.33), spine(0.33) + L * 0.062);
    ctx.rotate(0.12 + Math.sin(beat - 1) * 0.1);
    ctx.beginPath();
    ctx.moveTo(L * 0.03, 0);
    ctx.quadraticCurveTo(-L * 0.02, L * 0.1, -L * 0.13, L * 0.125);
    ctx.quadraticCurveTo(-L * 0.08, L * 0.045, -L * 0.035, -L * 0.004);
    ctx.closePath();
    ctx.fillStyle = 'rgb(255,234,222)';
    ctx.fill();
    ctx.restore();

    // 目
    ctx.beginPath();
    // 目を細めて、おだやかに泳ぐ
    ctx.arc(X(0.17), spine(0.17) + L * 0.012, L * 0.014, Math.PI * 0.15, Math.PI * 0.85);
    ctx.strokeStyle = 'rgb(20,70,112)';
    ctx.lineWidth = L * 0.006;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}
