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
/** 心の状態の画面で、上部ボタン領域の下端（セーフエリア上端から） */
export const TOP_BAR_BOTTOM = 72;
/** 心の状態の画面で、下部メッセージ領域の高さ（セーフエリア下端から） */
export const MESSAGE_H = 68;

export function boundaryRange(H: number, ins: Insets) {
  const top = ins.top + TOP_BAR_BOTTOM + LABEL_GAP + LABEL_H + 4;
  const bottom = H - ins.bottom - (MESSAGE_H + LABEL_GAP + LABEL_H + 4);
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
