import type { Creature, CreatureKind, CreatureShape, CreatureSpecies } from '../types';

type SeedEntry = [name: string, species: CreatureSpecies, content: string];

const WHITE: SeedEntry[] = [
  ['自分への思いやり', '言葉', '完璧でなくてもいい。'],
  ['別の視点', '思考', '今の自分の考えだけが、すべてではない。'],
  ['ランニング', '行動', '少し外に出て身体を動かしてみる。'],
  ['人とのつながり', '人との関係', '信頼できる人と話してみる。'],
  ['読書', '行動', '心に響く言葉に触れる。'],
  ['休息', '行動', '疲れているときは休んでもいい。'],
];

const BLACK: SeedEntry[] = [
  ['他者との比較', '思考', '自分は周囲の人より劣っている。'],
  ['自己否定', '感情', '自分には価値がないと感じる。'],
  ['将来への不安', '感情', 'この先、うまくいかない気がする。'],
  ['完璧主義', '思考', '完璧にできなければ意味がない。'],
  ['過度な自責', '思考', '何もかも自分が悪いと思ってしまう。'],
];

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
  const make = (kind: CreatureKind, list: SeedEntry[]) =>
    list.map(([name, species, content], i) => ({
      id: seedId(kind, i),
      name,
      species,
      kind,
      shape: SHAPES[kind][i],
      content,
      createdAt: now,
      updatedAt: now,
    }));
  return [...make('white', WHITE), ...make('black', BLACK)];
}
