import { useState } from 'react';
import type { FarSea as Sea, Resident } from '../data/seas';
import { farSpots, type Insets } from '../ocean/layout';
import { CreatureIcon } from './CreatureIcon';
import { Sheet } from './Sheet';

interface Props {
  sea: Sea;
  /** 着いてから、帰り始めるまで */
  here: boolean;
  size: { w: number; h: number };
  insets: Insets;
  /** すでに自分の海にいるものの印 */
  owned: ReadonlySet<string>;
  /** 今回の旅で迎えたものの印 */
  joined: string[];
  onWelcome: (r: Resident) => void;
}

/** 遠くの海の案内。いきものの絵は Canvas が描き、ここでは名前とふれる範囲を重ねる */
export function FarSea({ sea, here, size, insets, owned, joined, onWelcome }: Props) {
  const [looking, setLooking] = useState<Resident | null>(null);
  const [open, setOpen] = useState(false);
  const { spots, size: body } = farSpots(size.w, size.h, insets);
  const last = sea.residents.find((r) => r.id === joined[joined.length - 1]);
  const mine = !!looking && (owned.has(looking.id) || joined.includes(looking.id));

  return (
    <>
      <div className={`far-sea ${here ? 'is-here' : ''}`} aria-hidden={!here}>
        <div className="far-sea__head" aria-live="polite">
          <h2>{sea.name}</h2>
          <p>{last ? (last.words ? 'ことばが、ついてきます' : `「${last.name}」が、ついてきます`) : '気になるいきものに、ふれてみてください'}</p>
        </div>
        {sea.residents.map((r, i) =>
          joined.includes(r.id) ? null : (
            <button
              key={r.id}
              className="far-sea__one"
              style={{ left: spots[i].x, top: spots[i].y - body * 0.55, paddingTop: body * 1.12 }}
              tabIndex={here ? 0 : -1}
              onClick={() => {
                setLooking(r);
                setOpen(true);
              }}
            >
              {r.name}
            </button>
          ),
        )}
      </div>

      <Sheet open={open && here} onClose={() => setOpen(false)} label="遠くの海のいきもの" variant="dialog" solid>
        {looking && (
          <div className="past-win">
            <CreatureIcon kind="white" shape={looking.shape} size={looking.words ? 68 : 84} seed={looking.id} />
            <h2 className="far-sea__name">{looking.name}</h2>
            {looking.words && <p className="far-sea__words">{looking.words}</p>}
            {looking.hint && <p className={looking.words ? 'far-sea__source' : 'far-sea__hint'}>{looking.hint}</p>}
            {mine ? (
              <p className="far-sea__mine">もう、あなたの海にいます</p>
            ) : (
              <button
                className="primary-btn"
                onClick={() => {
                  setOpen(false);
                  onWelcome(looking);
                }}
              >
                わたしの海に迎える
              </button>
            )}
            <button className="text-btn" onClick={() => setOpen(false)}>
              閉じる
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}
