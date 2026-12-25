import type { Creature, CreatureKind, CreatureShape } from '../types';

const NAMES: Record<CreatureKind, string[]> = {
  white: ['自分への思いやり', '別の視点', 'ランニング', '人とのつながり', '読書', '休息'],
  black: ['他者との比較', '自己否定', '将来への不安', '完璧主義', '過度な自責'],
};

// 以前のサンプルに付いていた内容。書き換えられていなければ読み込み時に外す
const OLD_CONTENTS = [
  '完璧でなくてもいい。',
  '今の自分の考えだけが、すべてではない。',
  '少し外に出て身体を動かしてみる。',
  '信頼できる人と話してみる。',
  '心に響く言葉に触れる。',
  '疲れているときは休んでもいい。',
  '自分は周囲の人より劣っている。',
  '自分には価値がないと感じる。',
  'この先、うまくいかない気がする。',
  '完璧にできなければ意味がない。',
  '何もかも自分が悪いと思ってしまう。',
];

export function isOldSampleContent(id: string, content: string): boolean {
  return id.startsWith('seed-') && OLD_CONTENTS.includes(content);
}

// 最初の海にいろいろな姿が混ざるように割り当てる
const SHAPES: Record<CreatureKind, CreatureShape[]> = {
  white: ['clione', 'jellyfish', 'starfish', 'octopus', 'clione', 'jellyfish'],
  black: ['clione', 'octopus', 'jellyfish', 'starfish', 'clione'],
};

const seedId = (kind: CreatureKind, i: number) => `seed-${kind}-${i + 1}`;

/** 姿が保存されていない以前のデータ用。サンプルは今の割り当て、自分で登録した生物はクリオネのまま */
export function defaultShape(id: string): CreatureShape {
  for (const kind of ['white', 'black'] as const) {
    const i = SHAPES[kind].findIndex((_, n) => seedId(kind, n) === id);
    if (i >= 0) return SHAPES[kind][i];
  }
  return 'clione';
}

export function createSeedCreatures(now = new Date().toISOString()): Creature[] {
  const make = (kind: CreatureKind) =>
    NAMES[kind].map((name, i) => ({
      id: seedId(kind, i),
      name,
      kind,
      shape: SHAPES[kind][i],
      content: '',
      createdAt: now,
      updatedAt: now,
    }));
  return [...make('white'), ...make('black')];
}
