/**
 * 「できたこと」を1つ書くたびに1匹ずつ増える、アジの群れ。
 * 海の奥をいつもゆっくり泳ぐ。割合を選んでいるときなどは、姿を消す。
 */

interface Fish {
  /** 群れの中での位置。中心から外へ、並んだ順に広がる */
  angle: number;
  ring: number;
  size: number;
  phase: number;
  depth: number;
  /** 折り返すときの遅れ 0..1 */
  lag: number;
  /** 海に放されてからの秒数。null は、もう群れに加わっている */
  joining: number | null;
}

/** 画面に描く数の上限。これより多くても、いきものが見えなくならないようにする */
export const MAX_DRAWN = 200;
/** 放されたアジが、画面の端から群れに着くまでの秒数 */
const JOIN_SECONDS = 8;
const TAU = Math.PI * 2;

const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** 番号ごとに決まった値を返す。開き直しても、同じアジが同じ場所にいる */
function noise(i: number, salt: number) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function createFish(i: number): Fish {
  return {
    angle: i * 2.39996 + (noise(i, 1) - 0.5) * 0.7,
    ring: Math.sqrt(i + 0.3) + (noise(i, 2) - 0.5) * 0.4,
    size: 0.07 + noise(i, 3) * 0.03,
    phase: noise(i, 4) * TAU,
    depth: 0.45 + noise(i, 5) * 0.55,
    lag: noise(i, 6),
    joining: null,
  };
}

export class School {
  private fish: Fish[] = [];
  private shown = 0;
  private time = 0;
  /** 群れの広がり。増えたときに、ゆっくり広がる */
  private spread = 0;

  /** release は、新しく増えた数。その分だけ、画面の端から少しずつ間をあけて泳いでくる */
  setCount(count: number, release: number) {
    const n = Math.min(MAX_DRAWN, count);
    if (this.fish.length === 0) this.spread = n;
    this.fish.length = Math.min(this.fish.length, n);
    while (this.fish.length < n) this.fish.push(createFish(this.fish.length));
    for (let i = 0; i < Math.min(release, n); i++) this.fish[n - 1 - i].joining = -i * 2;
  }

  update(dt: number, calm: boolean) {
    this.time += dt;
    this.shown += ((calm ? 1 : 0) - this.shown) * Math.min(1, dt * 0.9);
    this.spread += (this.fish.length - this.spread) * Math.min(1, dt * 0.4);
    for (const f of this.fish) {
      if (f.joining === null) continue;
      f.joining += dt;
      if (f.joining > JOIN_SECONDS + 2) f.joining = null;
    }
  }

  /** 群れの今の中心と広がり */
  private place(W: number, H: number) {
    const t = this.time;
    const L = Math.min(280, Math.min(W, H * 0.62) * 0.5);

    // 横に広がり、画面の幅に近づいたら縦にも広がる
    const reach = L * 0.086 * Math.sqrt(this.spread);
    const rx = Math.min(reach, W * 0.38);
    const ry = Math.min(H * 0.2, (reach * reach * 0.4) / Math.max(1, rx));
    // 左右にゆったり往復する
    const turn = t * 0.085 + 0.6;
    const roam = Math.max(W * 0.12, W * 0.42 - rx);
    const cx = W * 0.5 - Math.cos(turn) * roam;
    const cy = H * 0.42 + Math.sin(t * 0.06 + 1) * H * 0.07;
    return { L, rx, ry, turn, cx, cy };
  }

  /** 群れのあたりに触れているか。小さな群れでも押しやすいよう、少し広めに見る */
  isNear(x: number, y: number, W: number, H: number) {
    if (this.fish.length === 0 || this.shown < 0.5) return false;
    const { rx, ry, cx, cy } = this.place(W, H);
    return Math.hypot((x - cx) / (rx + 48), (y - cy) / (ry + 48)) <= 1;
  }

  draw(ctx: CanvasRenderingContext2D, W: number, H: number) {
    if (this.fish.length === 0 || this.shown < 0.01) return;
    const t = this.time;
    const { L, rx, ry, turn, cx, cy } = this.place(W, H);
    const unit = 1 / Math.sqrt(Math.max(1, this.spread));

    const g = ctx.createLinearGradient(0, -0.14, 0, 0.14);
    g.addColorStop(0, 'rgb(74,140,176)');
    g.addColorStop(0.5, 'rgb(190,230,240)');
    g.addColorStop(1, 'rgb(226,248,252)');

    for (const f of this.fish) {
      const s = f.size * L;
      const dx = Math.cos(f.angle) * f.ring * unit * rx;
      const dy = Math.sin(f.angle) * f.ring * unit * ry;
      // 群れ全体が、ゆるやかな波に沿って泳ぐ
      const wave = dx * 0.018 + t * 0.35;
      let x = cx + dx + Math.sin(t * 0.22 + f.phase) * s * 0.7;
      let y = cy + dy + Math.sin(wave) * L * 0.035 + Math.sin(t * 0.3 + f.phase * 2) * s * 0.35;
      // 折り返すときは、数秒かけて1匹ずつ順に向きを変える。細くなりすぎて消えて見えないようにする
      const side = Math.sin(turn - 0.36 * f.lag + 0.18) * 16;
      let face = Math.sign(side) * Math.max(0.4, Math.tanh(Math.abs(side)));
      let angle = Math.cos(wave) * 0.1 * face;
      let light = 0;
      if (f.joining !== null) {
        const k = smooth(0, JOIN_SECONDS, f.joining);
        const x0 = W + s * 2;
        const y0 = H * 0.68;
        const near = smooth(0.7, 1, k);
        const heading = Math.atan2(y0 - y, x0 - x) * 0.7;
        const v = lerp(-1, face, smooth(0.86, 1, k));
        face = Math.sign(v) * Math.max(0.4, Math.abs(v));
        angle = lerp(heading, angle, near);
        light = 1 - smooth(JOIN_SECONDS, JOIN_SECONDS + 2, f.joining);
        x = lerp(x0, x, k);
        y = lerp(y0, y, k) + Math.sin(k * Math.PI) * H * 0.03;
      }
      // 群れに加わるまでは、見つけやすいように淡く光る
      if (light > 0) {
        const halo = ctx.createRadialGradient(x, y, 0, x, y, s * 1.8);
        halo.addColorStop(0, `rgba(225,250,255,${0.42 * light * this.shown})`);
        halo.addColorStop(1, 'rgba(210,246,255,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(x - s * 1.8, y - s * 1.8, s * 3.6, s * 3.6);
      }
      const wag = Math.sin(t * 2.4 + f.phase) * 0.1;
      // 体の向きがそろって変わり、銀色がゆっくり光って見える
      const glint = 0.5 + 0.5 * Math.sin(t * 0.5 - dx * 0.025 + f.phase * 0.25);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(s * face, s);
      ctx.globalAlpha = lerp(0.24 + 0.3 * f.depth + 0.14 * glint, 0.95, light) * this.shown;
      ctx.beginPath();
      ctx.moveTo(0.5, 0);
      ctx.quadraticCurveTo(0.12, -0.24, -0.36, -0.02);
      ctx.lineTo(-0.6, -(0.17 + wag));
      ctx.lineTo(-0.5, 0);
      ctx.lineTo(-0.6, 0.17 - wag);
      ctx.lineTo(-0.36, 0.02);
      ctx.quadraticCurveTo(0.12, 0.22, 0.5, 0);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    }
  }
}
