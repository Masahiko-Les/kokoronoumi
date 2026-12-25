/**
 * 海の奥をときどき通り過ぎる、白いクジラとアジの群れ。
 * 心のいきものではない、ただの景色なので、淡く、ゆっくり動かす。
 */

type Kind = 'whale' | 'school';

interface Fish {
  dx: number;
  dy: number;
  size: number;
  phase: number;
  depth: number;
}

interface Visitor {
  kind: Kind;
  /** 進む向き。1 は右へ、-1 は左へ */
  dir: 1 | -1;
  /** 画面の端に入り始めてから進んだ距離 */
  travel: number;
  speed: number;
  /** 全長(群れは広がりの幅) */
  length: number;
  y: number; // 0..1
  phase: number;
  fish: Fish[];
}

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class Scenery {
  private visitor: Visitor | null = null;
  private wait = rand(6, 12);
  private lastKind: Kind = 'whale';
  private shown = 0;
  private time = 0;
  /** クジラをいったん小さく描いておく場所。ぼかして重ねるために使う */
  private mist: HTMLCanvasElement | null = null;

  /** calm が false の間(割合を選んでいるときなど)は、姿を消して新しくも現れない */
  update(dt: number, W: number, H: number, calm: boolean) {
    this.time += dt;
    this.shown += ((calm ? 1 : 0) - this.shown) * Math.min(1, dt * 0.9);
    const v = this.visitor;
    if (v) {
      v.travel += v.speed * dt;
      if (v.travel > W + v.length * 1.65) {
        this.visitor = null;
        this.wait = rand(18, 45);
      }
      return;
    }
    if (!calm) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.lastKind = this.lastKind === 'whale' ? 'school' : 'whale';
    this.visitor = this.create(this.lastKind, W, H);
  }

  private create(kind: Kind, W: number, H: number): Visitor {
    const base = Math.min(W, H * 0.62);
    const whale = kind === 'whale';
    const length = whale ? Math.min(820, base * rand(1.2, 1.38)) : Math.min(280, base * 0.5);
    return {
      kind,
      dir: Math.random() < 0.5 ? 1 : -1,
      // 画面のすぐ外から始める
      travel: length * 0.42,
      speed: whale ? rand(14, 17) : rand(17, 22),
      length,
      y: whale ? rand(0.3, 0.52) : rand(0.24, 0.66),
      phase: rand(0, TAU),
      fish: whale
        ? []
        : Array.from({ length: 34 }, () => {
            // 真ん中ほど密に、端ほどまばらに
            const a = rand(0, TAU);
            const r = Math.pow(Math.random(), 0.7);
            return {
              dx: Math.cos(a) * r * length * 0.5,
              dy: Math.sin(a) * r * length * 0.2,
              size: rand(length * 0.07, length * 0.1),
              phase: rand(0, TAU),
              depth: rand(0.45, 1),
            };
          }).sort((p, q) => p.depth - q.depth),
    };
  }

  draw(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const v = this.visitor;
    if (!v || this.shown < 0.01) return;
    const along = v.travel - v.length;
    const drift = Math.sin(this.time * 0.16 + v.phase);
    ctx.save();
    ctx.translate(v.dir > 0 ? along : W - along, H * v.y + drift * H * 0.012);
    ctx.scale(v.dir, 1);
    if (v.kind === 'whale') this.drawMistyWhale(ctx, v);
    else this.drawSchool(ctx, v);
    ctx.restore();
  }

  /**
   * 遠くの水に霞むように、輪郭をぼかして描く。
   * Safari では ctx.filter が使えないので、小さく描いたものを少しずつずらして重ねる。
   */
  private drawMistyWhale(ctx: CanvasRenderingContext2D, v: Visitor) {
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
    const copies = 12;
    ctx.globalAlpha = 0.036 * this.shown;
    for (let i = 0; i < copies; i++) {
      const a = i * 2.4;
      const r = L * 0.011 * Math.sqrt((i + 0.5) / copies);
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

  private drawSchool(ctx: CanvasRenderingContext2D, v: Visitor) {
    const t = this.time;
    for (const f of v.fish) {
      // 群れ全体が、ゆるやかな波に沿って泳ぐ
      const wave = f.dx * 0.018 + t * 0.35 + v.phase;
      const x = f.dx + Math.sin(t * 0.22 + f.phase) * f.size * 0.7;
      const y = f.dy + Math.sin(wave) * v.length * 0.035 + Math.sin(t * 0.3 + f.phase * 2) * f.size * 0.35;
      const s = f.size;
      const wag = Math.sin(t * 2.4 + f.phase) * 0.1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.cos(wave) * 0.1);
      // 体の向きがそろって変わり、銀色がゆっくり光って見える
      const glint = 0.5 + 0.5 * Math.sin(t * 0.5 - f.dx * 0.025 + f.phase * 0.25);
      ctx.globalAlpha = (0.24 + 0.3 * f.depth + 0.14 * glint) * this.shown;
      ctx.beginPath();
      ctx.moveTo(s * 0.5, 0);
      ctx.quadraticCurveTo(s * 0.12, -s * 0.24, -s * 0.36, -s * 0.02);
      ctx.lineTo(-s * 0.6, -s * (0.17 + wag));
      ctx.lineTo(-s * 0.5, 0);
      ctx.lineTo(-s * 0.6, s * (0.17 - wag));
      ctx.lineTo(-s * 0.36, s * 0.02);
      ctx.quadraticCurveTo(s * 0.12, s * 0.22, s * 0.5, 0);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, -s * 0.14, 0, s * 0.14);
      g.addColorStop(0, 'rgb(74,140,176)');
      g.addColorStop(0.5, 'rgb(190,230,240)');
      g.addColorStop(1, 'rgb(226,248,252)');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    }
  }
}
