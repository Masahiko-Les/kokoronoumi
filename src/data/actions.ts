import type { SmallAction } from '../types';

/** やる気が出ないときに、亀がすすめる小さな行動。「設定」で変えられる */
const TEXTS = [
  '水を飲む',
  '少しだけ歩く',
  '5分だけ音楽を聴く',
  '窓を開けて、深呼吸する',
  '大きく伸びをする',
  '顔を洗う',
  '温かいものを飲む',
  '机の上のものを1つ片づける',
  '外に出て、空を見る',
];

export const createActions = (): SmallAction[] => TEXTS.map((text, i) => ({ id: `action-${i + 1}`, text }));
