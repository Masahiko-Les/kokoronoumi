/** 画面レイアウト：Canvas と DOM オーバーレイで共通に使う計算 */

export interface Insets {
  top: number;
  bottom: number;
}

/** 境界線から文字ブロックまでの距離 */
export const LABEL_GAP = 27;
/** 「生きやすさ / 68%」ブロックの高さ（おおよそ） */
export const LABEL_H = 92;
/** 文字ブロックの半幅（生物を避けさせる範囲） */
export const LABEL_HALF_W = 78;
/** 心の状態の画面で、上部のボタンと案内の下端（セーフエリア上端から） */
export const TOP_BAR_BOTTOM = 80;

export function boundaryRange(H: number, ins: Insets) {
  const top = ins.top + TOP_BAR_BOTTOM + LABEL_GAP + LABEL_H + 4;
  const bottom = H - ins.bottom - (LABEL_GAP + LABEL_H + 12);
  if (bottom - top < 80) {
    const mid = (top + bottom) / 2;
    return { top: mid - 40, bottom: mid + 40 };
  }
  return { top, bottom };
}

/** 生きやすさ(%)から境界線の y 座標。境界線を下げるほど白い領域が広がる */
export function boundaryY(H: number, ins: Insets, white: number) {
  const r = boundaryRange(H, ins);
  return r.top + (white / 100) * (r.bottom - r.top);
}

export function whiteFromY(H: number, ins: Insets, y: number) {
  const r = boundaryRange(H, ins);
  const v = ((y - r.top) / (r.bottom - r.top)) * 100;
  return Math.round(Math.min(100, Math.max(0, v)));
}

/** 遠くの海で、いきものたちがいる場所と大きさ。最後の1つでは亀が待つ */
export function farSpots(W: number, H: number, ins: Insets) {
  const top = ins.top + 112;
  const bottom = H - ins.bottom - 84;
  const row = (bottom - top) / 3.3;
  const size = Math.min(104, row * 0.62, W * 0.24);
  const mid = W / 2;
  const half = Math.min(W * 0.25, 170);
  const spots = Array.from({ length: 6 }, (_, i) => ({
    x: mid + (i % 2 ? half : -half),
    y: top + row * (Math.floor(i / 2) + (i % 2 ? 0.7 : 0.4)),
  }));
  return { spots, size };
}

/** 海の秘密を話す場所で、亀と黒のいきものがいる位置。below は、その下に話を置ける高さ */
export function secretSpots(W: number, H: number, ins: Insets, dir: 1 | -1) {
  const size = Math.min(104, H * 0.13, W * 0.24);
  const y = ins.top + 92 + size * 0.62;
  const half = Math.min(W * 0.2, 130);
  return {
    size,
    turtle: { x: W / 2 - dir * half, y },
    other: { x: W / 2 + dir * half, y },
    below: y + size * 0.72,
  };
}
