import type { CreatureKind, CreatureShape } from '../types';

/**
 * 以前の版では、最初の海に見本のいきものがいた。今は0匹から始まる。
 * ここにあるのは、そのころから使っている海を、今の形で開くためのもの。
 */

// 見本に付いていた内容。書き換えられていなければ読み込み時に外す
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

// 見本のいきものに割り当てていた姿
const SHAPES: Record<CreatureKind, CreatureShape[]> = {
  white: ['clione', 'jellyfish', 'starfish', 'octopus', 'clione', 'jellyfish'],
  black: ['clione', 'octopus', 'jellyfish', 'starfish', 'clione'],
};

const seedId = (kind: CreatureKind, i: number) => `seed-${kind}-${i + 1}`;

/** 姿が保存されていない以前のデータ用。見本は割り当てていた姿、自分で登録した生物はクリオネのまま */
export function defaultShape(id: string): CreatureShape {
  for (const kind of ['white', 'black'] as const) {
    const i = SHAPES[kind].findIndex((_, n) => seedId(kind, n) === id);
    if (i >= 0) return SHAPES[kind][i];
  }
  return 'clione';
}
