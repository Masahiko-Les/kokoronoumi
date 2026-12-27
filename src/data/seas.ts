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
  /** 海の底にあるもの */
  floor: 'weed' | 'coral' | 'shell' | 'anemone';
  /** 水面から底までの色。STOPS の位置に対応する */
  colors: string[];
  /** 底の色。奥と手前 */
  tones: [string, string];
  /** 5匹まで。6つある居場所の最後の1つには、亀が待つ */
  residents: Resident[];
}

/** 亀が連れていってくれる、遠くの海。だれかの海ではなく、試せることを集めた場所 */
export const SEAS: FarSea[] = [
  {
    id: 'quiet',
    name: 'しずかな海',
    floor: 'weed',
    colors: ['176,206,238', '116,158,214', '72,112,182', '46,76,146', '30,50,110', '20,34,82'],
    tones: ['44,70,132', '22,38,88'],
    residents: [
      { id: 'quiet-breath', name: '息を長く吐く', shape: 'jellyfish', hint: '楽に吸って、それより少し長く吐いてみる。' },
      { id: 'quiet-five', name: '5つ数える', shape: 'starfish', hint: '目に見えるものを5つ、心の中で数えてみる。' },
      { id: 'quiet-shoulder', name: '肩の力を抜く', shape: 'octopus', hint: '肩を軽く上げて、すとんと下ろしてみる。' },
      { id: 'quiet-listen', name: '耳をすます', shape: 'seahorse', hint: '聞こえてくる音に、しばらく耳を向けてみる。' },
      { id: 'quiet-feet', name: '足の裏を感じる', shape: 'clione', hint: '床にふれている足の裏に、そっと気持ちを向けてみる。' },
    ],
  },
  {
    id: 'sunny',
    name: 'ひだまりの海',
    floor: 'coral',
    colors: ['206,152,100', '182,134,114', '116,132,152', '62,110,146', '30,74,114', '16,46,82'],
    tones: ['74,98,128', '34,58,96'],
    residents: [
      { id: 'sunny-light', name: '外の光を浴びる', shape: 'jellyfish', hint: '窓ぎわや外で、少しのあいだ光にあたってみる。' },
      { id: 'sunny-walk', name: '5分だけ歩く', shape: 'penguin', hint: '行き先は決めずに、5分だけ歩いてみる。' },
      { id: 'sunny-stretch', name: '体をのばす', shape: 'starfish', hint: '両手を上へ、気持ちいいところまでのばしてみる。' },
      { id: 'sunny-song', name: '好きな曲を聴く', shape: 'octopus', hint: '1曲だけ、ほかのことをせずに聴いてみる。' },
      { id: 'sunny-warm', name: 'あたたかいものを飲む', shape: 'seal', hint: '湯気をながめながら、ゆっくりひと口飲んでみる。' },
    ],
  },
  {
    id: 'words',
    name: 'ことばの海',
    floor: 'shell',
    colors: ['212,188,222', '162,140,202', '112,98,176', '76,68,144', '48,44,108', '30,28,78'],
    tones: ['82,72,146', '42,38,98'],
    residents: [
      { id: 'words-friend', name: '友だちに言うなら', shape: 'clione', hint: '同じことで悩む友だちに、なんと声をかけるか考えてみる。' },
      { id: 'words-thought', name: '「と思った」を足す', shape: 'seahorse', hint: 'つらい考えが浮かんだら、最後に「と思った」を足してみる。' },
      { id: 'words-paper', name: '紙に書き出す', shape: 'octopus', hint: '頭の中にあることを、そのまま紙に出してみる。' },
      { id: 'words-enough', name: '今日はここまで', shape: 'jellyfish', hint: '「今日はここまで」と声に出して、区切りをつけてみる。' },
      { id: 'words-well', name: 'よくやってるね', shape: 'starfish', hint: '自分に「よくやってるね」と、そっと言ってみる。' },
    ],
  },
  {
    id: 'links',
    name: 'つながりの海',
    floor: 'anemone',
    colors: ['172,214,194', '98,174,156', '44,132,126', '24,96,104', '14,62,80', '8,40,60'],
    tones: ['32,98,108', '14,56,74'],
    residents: [
      { id: 'links-message', name: 'ひとこと送る', shape: 'jellyfish', hint: '「元気？」だけでも、だれかに送ってみる。' },
      { id: 'links-lean', name: '頼ってみる', shape: 'octopus', hint: '小さなことを1つ、だれかにお願いしてみる。' },
      { id: 'links-recall', name: '好きな人を思い出す', shape: 'seal', hint: '一緒にいて、ほっとした時間を思い出してみる。' },
      { id: 'links-thanks', name: 'ありがとうを言う', shape: 'clione', hint: '家族やお店の人に、いつもより少しはっきり言ってみる。' },
      { id: 'links-place', name: '人のいる場所へ行く', shape: 'penguin', hint: '話さなくても大丈夫。カフェや図書館で、少し過ごしてみる。' },
    ],
  },
];

const LAST_KEY = 'kokoro-no-umi:last-sea';

/** 行き先は、亀におまかせ。続けて同じ海には行かない */
export function pickSea(): FarSea {
  let last: string | null = null;
  try {
    last = localStorage.getItem(LAST_KEY);
  } catch {
    // 読めないときは、どの海にも行けることにする
  }
  const seas = SEAS.filter((s) => s.id !== last);
  return seas[Math.floor(Math.random() * seas.length)];
}

export function rememberSea(sea: FarSea) {
  try {
    localStorage.setItem(LAST_KEY, sea.id);
  } catch {
    // 覚えておけなくても、旅はできる
  }
}
