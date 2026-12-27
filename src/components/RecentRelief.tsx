import { useMemo } from 'react';
import type { AppData } from '../types';
import { CreatureIcon } from './CreatureIcon';
import { formatMonthDay, shortName } from '../format';

const SHOWN = 3;

/** 「少し楽になった」と答えたことを、新しい順に3つ。同じことは1つにまとめる */
export function RecentRelief({ data }: { data: AppData }) {
  const { creatures, helpRecords, careRecords } = data;
  const items = useMemo(() => {
    const all = [
      ...helpRecords.map((r) => ({ ...r, key: r.whiteId, to: null as string | null })),
      ...careRecords.map((r) => ({ ...r, key: `${r.whiteId}/${r.blackId}`, to: r.blackName })),
    ]
      .filter((r) => r.feeling === 'better')
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const seen = new Set<string>();
    return all.filter((r) => !seen.has(r.key) && seen.add(r.key)).slice(0, SHOWN);
  }, [helpRecords, careRecords]);

  if (items.length === 0) return null;
  return (
    <section className="recent">
      <h2>最近、少し楽になったこと</h2>
      <ul>
        {items.map((r) => {
          const white = creatures.find((c) => c.id === r.whiteId);
          return (
            <li key={r.id}>
              <span className="recent-icon">
                {white && <CreatureIcon kind="white" shape={white.shape} size={36} seed={white.id} />}
              </span>
              <span className="recent-text">
                <span className="recent-name">{white ? shortName(white.name) : r.whiteName}</span>
                {r.to && <span className="recent-to">「{r.to}」に寄り添いました</span>}
              </span>
              <time dateTime={r.createdAt}>{formatMonthDay(r.createdAt)}</time>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
