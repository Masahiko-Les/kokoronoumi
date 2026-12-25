export type CreatureKind = 'white' | 'black';

export type CreatureSpecies =
  | '思考'
  | '言葉'
  | '感情'
  | '行動'
  | '人との関係'
  | '習慣'
  | 'その他';

export const SPECIES_LIST: CreatureSpecies[] = [
  '思考',
  '言葉',
  '感情',
  '行動',
  '人との関係',
  '習慣',
  'その他',
];

/** 海での姿 */
export type CreatureShape = 'clione' | 'jellyfish' | 'octopus' | 'starfish';

export const SHAPE_LIST: CreatureShape[] = ['clione', 'jellyfish', 'octopus', 'starfish'];

export const SHAPE_LABELS: Record<CreatureShape, string> = {
  clione: 'クリオネ',
  jellyfish: 'クラゲ',
  octopus: 'タコ',
  starfish: 'ヒトデ',
};

export interface Creature {
  id: string;
  name: string;
  species: CreatureSpecies;
  kind: CreatureKind;
  shape: CreatureShape;
  content: string;
  createdAt: string;
  updatedAt: string;
}

/** 境界線を動かして記録した、その時点での主観的な心の状態 */
export interface StateRecord {
  id: string;
  white: number; // 生きやすさ (0-100)。生きづらさは 100 - white
  recordedAt: string;
}

export type Feeling = 'better' | 'same' | 'worse' | 'unsure';

export const FEELING_LABELS: Record<Feeling, string> = {
  better: '少し楽になった',
  same: '変わらない',
  worse: 'つらくなった',
  unsure: 'まだ分からない',
};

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

export interface AppData {
  version: 1;
  creatures: Creature[];
  white: number;
  whiteUpdatedAt: string | null;
  stateRecords: StateRecord[];
  careRecords: CareRecord[];
  diary: DiaryPost[];
  selectedBlackId: string | null;
}
