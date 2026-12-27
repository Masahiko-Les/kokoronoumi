/**
 * クジラと上がった海の上。水平線に大きな太陽があり、クジラが潮を吹いて息をする。
 * 太陽から広がる短い筆あとは、ゴッホの「種まく人」の空を手がかりにしている。
 */
type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** 番号ごとに決まった値を返す */
const noise = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export const horizonY = (H: number) => H * 0.56;
/** クジラが浮かぶ水面の高さ */
export const floatY = (H: number) => H * 0.72;

/** 画面を上から下へ通り過ぎる、水の境目の高さ */
export const waterline = (H: number, open: number) => lerp(-40, H + 40, open);

/** クジラのいるところの水面の高さ。視点が上がりきるところで、急に止まらないようにならす */
export function whaleLine(H: number, open: number) {
  const a = waterline(H, open);
  const b = floatY(H);
  const soft = H * 0.24;
  const h = Math.max(soft - Math.abs(a - b), 0) / soft;
  return Math.min(a, b) - (h * h * soft) / 4;
}

export class Daylight {
  private drop: HTMLCanvasElement | null = null;

  /**
   * open: 水面を抜けた度合い 0..1。水の境目が画面を上から下へ通り過ぎる。
   * whale: 浮かぶクジラを描く関数。spout: 潮を吹いてからの秒数と、吹く場所
   */
  draw(ctx: Ctx, W: number, H: number, t: number, open: number, wake: number, whale: () => void, spouts: { age: number; x: number; y: number }[]) {
    if (open <= 0) return;
    const line = waterline(H, open);
    const wave = (x: number) => line + Math.sin(x * 0.018 + t * 0.9) * 9 + Math.sin(x * 0.041 - t * 1.3) * 4;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(W, -10);
    for (let x = W; x >= -8; x -= 8) ctx.lineTo(x, wave(x));
    ctx.closePath();
    ctx.clip();
    this.drawSky(ctx, W, H, t);
    this.drawSea(ctx, W, H, t, wake);
    whale();
    for (const s of spouts) this.drawSpout(ctx, s.x, s.y, s.age, H * 0.34);
    ctx.restore();
    if (open < 1) {
      // 通り過ぎる水の境目
      ctx.beginPath();
      for (let x = -8; x <= W + 8; x += 8) ctx.lineTo(x, wave(x));
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,250,225,0.3)';
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,253,240,0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private sun(W: number, H: number) {
    const r = Math.min(W * 0.3, H * 0.19);
    return { x: W / 2, y: horizonY(H) - r * 0.42, r };
  }

  private drawSky(ctx: Ctx, W: number, H: number, t: number) {
    const hy = horizonY(H);
    const { x, y, r } = this.sun(W, H);
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, 'rgb(122,190,196)');
    sky.addColorStop(0.42, 'rgb(186,212,168)');
    sky.addColorStop(0.78, 'rgb(244,214,128)');
    sky.addColorStop(1, 'rgb(252,200,104)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, hy + 1);
    const pulse = 1 + Math.sin(t * 0.5) * 0.03;
    const far = Math.max(W, H) * 0.62;
    const glow = ctx.createRadialGradient(x, y, r * 0.8, x, y, far * pulse);
    glow.addColorStop(0, 'rgba(255,240,170,0.85)');
    glow.addColorStop(0.35, 'rgba(255,226,130,0.38)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, hy + 1);

    // 太陽から広がる、短い筆あと
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, hy);
    ctx.clip();
    ctx.lineCap = 'round';
    const tones = ['255,250,214', '250,196,84', '255,236,150', '206,206,120'];
    for (let ring = 0; ; ring++) {
      const R = r * 1.1 + ring * r * 0.1;
      if (R > far * 1.15) break;
      const n = Math.round((TAU * R) / (r * 0.105));
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = ((i + noise(i, ring) * 0.9) / n) * TAU + Math.sin(t * 0.1 + ring * 0.4) * 0.01;
        if (Math.sin(a) > 0.4) continue;
        const from = R + (noise(i, ring + 40) - 0.5) * r * 0.1;
        const len = r * (0.07 + noise(i, ring + 80) * 0.09);
        ctx.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from);
        ctx.lineTo(x + Math.cos(a) * (from + len), y + Math.sin(a) * (from + len));
      }
      // 光が、太陽から外へゆっくり広がっていく
      const breathe = 0.72 + 0.28 * Math.sin(t * 0.5 - ring * 0.32);
      ctx.strokeStyle = `rgba(${tones[ring % 4]},${0.4 * breathe * (1 - smooth(r * 0.9, far * 1.15, R))})`;
      ctx.lineWidth = r * 0.02;
      ctx.stroke();
    }
    const disc = ctx.createRadialGradient(x, y - r * 0.1, 0, x, y, r);
    disc.addColorStop(0, 'rgb(255,254,236)');
    disc.addColorStop(0.7, 'rgb(255,242,178)');
    disc.addColorStop(1, 'rgb(255,226,124)');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  private drawSea(ctx: Ctx, W: number, H: number, t: number, wake: number) {
    const hy = horizonY(H);
    const { x, r } = this.sun(W, H);
    const sea = ctx.createLinearGradient(0, hy, 0, H);
    sea.addColorStop(0, 'rgb(176,160,176)');
    sea.addColorStop(0.1, 'rgb(112,142,194)');
    sea.addColorStop(0.45, 'rgb(52,92,162)');
    sea.addColorStop(1, 'rgb(20,42,104)');
    ctx.fillStyle = sea;
    ctx.fillRect(0, hy, W, H - hy);
    // 水平線に近いところは、太陽の光で霞む
    const haze = ctx.createRadialGradient(x, hy, 0, x, hy, W * 0.8);
    haze.addColorStop(0, 'rgba(255,226,150,0.75)');
    haze.addColorStop(0.4, 'rgba(255,214,150,0.25)');
    haze.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.save();
    ctx.translate(0, hy);
    ctx.scale(1, 0.4);
    ctx.translate(0, -hy);
    ctx.fillStyle = haze;
    ctx.fillRect(0, hy, W, W * 0.8);
    ctx.restore();
    // 手前ほど大きくなる波の筆あと。太陽の下だけ、金色に光る
    ctx.lineCap = 'round';
    const rows = 44;
    for (let j = 0; j < rows; j++) {
      const k = Math.pow((j + 0.4) / rows, 1.6);
      const y = hy + k * (H - hy);
      const w = lerp(8, 44, k);
      const gap = w * 1.25;
      const drift = Math.sin(t * 0.18 + j * 1.7) * w * 0.4;
      // クジラと一緒に進むぶん、手前の波ほど速くうしろへ流れる
      const pass = wake * lerp(0.06, 1.1, k) - drift;
      const first = Math.floor(pass / gap) - 2;
      const reach = r * lerp(0.95, 0.6, k);
      const paths = [new Path2D(), new Path2D()];
      for (let i = first; i * gap - pass < W + gap; i++) {
        const cx = i * gap + noise(i + 9, j) * gap - pass;
        const half = w * (0.2 + noise(i + 5, j + 30) * 0.4);
        const lit = Math.abs(cx - x) < reach * (0.25 + noise(i + 3, j + 70) * 0.85);
        const dy = (noise(i + 7, j + 50) - 0.5) * w * 0.16 + Math.sin(t * 0.6 + i * 1.3 + j) * lerp(0.3, 1.6, k);
        const path = paths[lit ? 1 : 0];
        path.moveTo(cx - half, y + dy);
        path.quadraticCurveTo(cx, y + dy - half * 0.14, cx + half, y + dy);
      }
      ctx.lineWidth = lerp(0.8, 2.6, k);
      ctx.strokeStyle = j % 2 ? 'rgba(168,196,240,0.26)' : 'rgba(58,62,140,0.3)';
      ctx.stroke(paths[0]);
      ctx.strokeStyle = `rgba(255,${Math.round(lerp(238, 222, k))},168,${lerp(0.8, 0.42, k) * (0.8 + 0.2 * Math.sin(t * 0.7 + j))})`;
      ctx.stroke(paths[1]);
    }
  }

  /** 潮。勢いよく上がり、霧になって、陽に光りながら消えていく */
  private drawSpout(ctx: Ctx, x: number, y: number, age: number, height: number) {
    if (age < 0 || age > 7) return;
    const drop = (this.drop ??= makeDrop());
    ctx.save();
    for (let i = 0; i < 220; i++) {
      // 吹き続ける間、下から次々に上がってくる
      const t = age - noise(i, 1) * 2.1;
      if (t <= 0) continue;
      const life = 2.4 + noise(i, 2) * 2.4;
      const k = t / life;
      if (k >= 1) continue;
      const lift = 1 - Math.pow(1 - Math.min(1, k * 1.6), 2.4);
      const fall = Math.pow(Math.max(0, k - 0.4), 2) * 0.5;
      const top = height * (0.4 + 0.3 * (noise(i, 3) + noise(i, 8)));
      const side = (noise(i, 4) + noise(i, 7) - 1) * height * 0.36 * Math.pow(lift, 2.2) * (0.5 + k);
      const px = x + side;
      const py = y - top * (lift - fall);
      const fade = smooth(-0.02, 0.02, k) * (1 - smooth(0.4, 1, k));
      if (i % 4 === 0) {
        // 陽に光るしぶき
        ctx.globalAlpha = 0.9 * fade;
        ctx.fillStyle = 'rgb(255,255,255)';
        ctx.beginPath();
        ctx.arc(px + side * 0.35, py, 0.8 + noise(i, 6) * 1.1, 0, TAU);
        ctx.fill();
        continue;
      }
      const size = height * lerp(0.06, 0.26, Math.min(1, k * 1.3)) * (0.6 + noise(i, 5) * 0.6);
      ctx.globalAlpha = 0.42 * fade;
      ctx.drawImage(drop, px - size / 2, py - size / 2, size, size);
    }
    ctx.restore();
  }
}

function makeDrop() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(252,254,255,1)');
    grad.addColorStop(0.4, 'rgba(232,243,252,0.55)');
    grad.addColorStop(1, 'rgba(214,232,248,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  return c;
}
