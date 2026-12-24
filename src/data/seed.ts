import type { Creature, CreatureKind, CreatureSpecies } from '../types';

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

export function createSeedCreatures(now = new Date().toISOString()): Creature[] {
  const make = (kind: CreatureKind, list: SeedEntry[]) =>
    list.map(([name, species, content], i) => ({
      id: `seed-${kind}-${i + 1}`,
      name,
      species,
      kind,
      content,
      createdAt: now,
      updatedAt: now,
    }));
  return [...make('white', WHITE), ...make('black', BLACK)];
}
