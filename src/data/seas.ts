import type { CreatureShape } from '../types';

/** 遠くの海にいる、白のいきもの */
export interface Resident {
  /** 自分の海に迎えたあと、すでに迎えたかを見分けるための印 */
  id: string;
  name: string;
  shape: CreatureShape;
  hint: string;
}

export interface FarSea {
  id: string;
  name: string;
  /** 5匹まで。6つある居場所の最後の1つには、亀が待つ */
  residents: Resident[];
}

/** 亀が連れていってくれる、遠くの海。だれかの海ではなく、試せることを集めた場所 */
export const SEAS: FarSea[] = [
  {
    id: 'quiet',
    name: 'しずかな海',
    residents: [
      { id: 'quiet-breath', name: '息を長く吐く', shape: 'jellyfish', hint: '楽に吸って、それより少し長く吐いてみる。' },
      { id: 'quiet-five', name: '5つ数える', shape: 'starfish', hint: '目に見えるものを5つ、心の中で数えてみる。' },
      { id: 'quiet-shoulder', name: '肩の力を抜く', shape: 'octopus', hint: '肩を軽く上げて、すとんと下ろしてみる。' },
      { id: 'quiet-listen', name: '耳をすます', shape: 'seahorse', hint: '聞こえてくる音に、しばらく耳を向けてみる。' },
      { id: 'quiet-feet', name: '足の裏を感じる', shape: 'clione', hint: '床にふれている足の裏に、そっと気持ちを向けてみる。' },
    ],
  },
];

/** 行き先は、亀におまかせ */
export const pickSea = () => SEAS[Math.floor(Math.random() * SEAS.length)];
