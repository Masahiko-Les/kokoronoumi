export type CreatureKind = 'white' | 'black';

/** 海での姿 */
export type CreatureShape =
  | 'clione'
  | 'jellyfish'
  | 'octopus'
  | 'starfish'
  | 'seal'
  | 'penguin'
  | 'seahorse';

export const SHAPE_LIST: CreatureShape[] = [
  'clione',
  'jellyfish',
  'octopus',
  'starfish',
  'seal',
  'penguin',
  'seahorse',
];

export const SHAPE_LABELS: Record<CreatureShape, string> = {
  clione: 'クリオネ',
  jellyfish: 'クラゲ',
  octopus: 'タコ',
  starfish: 'ヒトデ',
  seal: 'アザラシ',
  penguin: 'ペンギン',
  // 狭い枠では「タツノ/オトシゴ」で折り返せるよう、間に幅のない空白を入れる
  seahorse: 'タツノ\u200bオトシゴ',
};

export interface Creature {
  id: string;
  /** 問いかけへの答え。一覧や日記ではこれを名前として見せる */
  name: string;
  kind: CreatureKind;
  shape: CreatureShape;
  /** 以前の登録画面で書かれた内容。新しい登録では空 */
  content: string;
  /** 黒の生物が大きくなったときの、自分へのメッセージ */
  message?: string;
  /** 大事なもの。一覧でいつも上に並ぶ */
  starred?: boolean;
  /** 遠くの海から迎えたとき、そこでの印 */
  origin?: string;
  createdAt: string;
  updatedAt: string;
}

/** 境界線を動かして記録した、その時点での主観的な心の状態 */
export interface StateRecord {
  id: string;
  white: number; // 生きやすさ (0-100)。生きづらさは 100 - white
  recordedAt: string;
}

/** later は、白の生物の行動をやってみてから答える、という返事待ち */
export type Feeling = 'better' | 'same' | 'worse' | 'unsure' | 'later';

export const FEELING_LABELS: Record<Feeling, string> = {
  better: '少し楽になった',
  same: '変わらない',
  worse: 'つらくなった',
  unsure: 'まだ分からない',
  later: 'やってみてから答える',
};

/** 寄り添ったり、力を借りたりしたあとの選択肢。行動はその場では試せないので、あとからも答えられる */
export const FEELING_CHOICES: readonly Feeling[] = ['better', 'same', 'worse', 'later'];
/** あとから答えるときの選択肢 */
export const ANSWER_CHOICES: readonly Feeling[] = ['better', 'same', 'worse'];

/** まだ気持ちの変化が決まっておらず、あとから答えられる記録か */
export const isUnanswered = (f: Feeling) => f === 'later' || f === 'unsure';

/** 黒い生物に白い生物を寄り添わせた記録 */
export interface CareRecord {
  id: string;
  blackId: string;
  blackName: string;
  whiteId: string;
  whiteName: string;
  feeling: Feeling;
  createdAt: string;
}

/** 白い生物の力を実際に借りてみた記録(行動でも言葉でも同じ) */
export interface HelpRecord {
  id: string;
  whiteId: string;
  whiteName: string;
  feeling: Feeling;
  createdAt: string;
}

/** 日記で触れている生物。あとで生物を変えたり消したりしても、書いたときの名前を残す */
export interface DiarySubject {
  id: string;
  name: string;
  kind: CreatureKind;
}

export interface DiaryPost {
  id: string;
  text: string;
  about: DiarySubject | null;
  createdAt: string;
  updatedAt: string;
}

/** 日々の小さなできたこと。1つにつき、海のアジが1匹増える */
export interface WinRecord {
  id: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

/** やる気が出ないときに、亀がすすめる小さな行動 */
export interface SmallAction {
  id: string;
  text: string;
}

export interface AppData {
  version: 1;
  creatures: Creature[];
  white: number;
  whiteUpdatedAt: string | null;
  stateRecords: StateRecord[];
  careRecords: CareRecord[];
  helpRecords: HelpRecord[];
  diary: DiaryPost[];
  wins: WinRecord[];
  actions: SmallAction[];
  selectedBlackId: string | null;
}
