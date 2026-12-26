/**
 * 登録したいきものが増えても海が埋まらないよう、いま海にいる顔ぶれを決める。
 * 白と黒を別々に数え、一覧の上のほうにいるいきものは、いつも海にいる。
 */
import type { Creature, CreatureKind } from '../types';

/** 白・黒それぞれ、海に出る数の上限 */
export const MAX_PER_KIND = 10;
/** 一覧の上から、いつも海にいる数 */
export const REGULARS = 3;

export class Roster {
  private list: Creature[] = [];
  /** 海に出る順番。小さいほど先で、海を離れたものは最後に回る */
  private turn = new Map<string, number>();
  private seq = 1;
  private lastKind: CreatureKind = 'black';

  setList(list: Creature[]) {
    this.list = list;
    for (const c of list) if (!this.turn.has(c.id)) this.turn.set(c.id, Math.random());
  }

  private of(kind: CreatureKind) {
    return this.list.filter((c) => c.kind === kind);
  }

  /**
   * いま海にいるべき顔ぶれ。
   * present は海にいるもの(新しく来た順)、guests は誕生や寄り添いのために必ずいるもの。
   */
  members(present: string[], guests: ReadonlySet<string>): Creature[] {
    return (['white', 'black'] as const).flatMap((kind) => {
      const all = this.of(kind);
      if (all.length <= MAX_PER_KIND) return all;
      const byId = new Map(all.map((c) => [c.id, c]));
      const waiting = [...all].sort((a, b) => (this.turn.get(a.id) ?? 0) - (this.turn.get(b.id) ?? 0));
      const ids = new Set([
        ...all.filter((c) => guests.has(c.id)).map((c) => c.id),
        ...all.slice(0, REGULARS).map((c) => c.id),
        ...present.filter((id) => byId.has(id)),
        ...waiting.map((c) => c.id),
      ]);
      return [...ids].slice(0, MAX_PER_KIND).map((id) => byId.get(id) as Creature);
    });
  }

  /** 次に海を離れるもの。いちばん長くいるものから、白と黒を交互に選ぶ */
  nextToLeave(present: string[]): string | null {
    const kinds: CreatureKind[] = this.lastKind === 'black' ? ['white', 'black'] : ['black', 'white'];
    for (const kind of kinds) {
      const all = this.of(kind);
      if (all.length <= MAX_PER_KIND) continue;
      const free = new Set(all.slice(REGULARS).map((c) => c.id));
      const id = present.findLast((x) => free.has(x));
      if (!id) continue;
      this.lastKind = kind;
      return id;
    }
    return null;
  }

  left(id: string) {
    this.turn.set(id, this.seq++);
  }
}
