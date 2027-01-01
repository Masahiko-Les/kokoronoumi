import { useState } from 'react';
import type { SmallAction } from '../types';
import { CreatureIcon } from './CreatureIcon';

/** 選ぶのに疲れないよう、一度に見せるのは3つまで */
const SHOWN = 3;

interface Props {
  actions: SmallAction[];
  /** できたことに残し、その記録の id を返す */
  onDone: (text: string) => string;
  onUndo: (winId: string) => void;
  onClose: () => void;
}

/** やる気が出ないときに、亀が小さな行動をすすめる。チェックをつけると、できたことになる */
export function ActionSteps({ actions, onDone, onUndo, onClose }: Props) {
  const list = actions.filter((a) => a.text.trim());
  const [page, setPage] = useState(0);
  // チェックをつけた行動と、そのとき残したできたことの id
  const [done, setDone] = useState<Record<string, string>>({});
  const [praised, setPraised] = useState(false);
  const pages = Math.ceil(list.length / SHOWN);

  const toggle = (action: SmallAction) => {
    const winId = done[action.id];
    if (winId) {
      onUndo(winId);
      setDone((d) => Object.fromEntries(Object.entries(d).filter(([id]) => id !== action.id)));
      setPraised(false);
      return;
    }
    const id = onDone(action.text.trim());
    setDone((d) => ({ ...d, [action.id]: id }));
    setPraised(true);
  };

  return (
    <div className="reflection next-step steps">
      <CreatureIcon kind="white" shape="turtle" size={84} seed="turtle" />
      <h2 className="reflection-title">ひとつだけ、やってみましょう</h2>
      <p className="steps__note" aria-live="polite">
        {list.length === 0
          ? '「設定」で、行動を加えられます。'
          : praised
            ? 'できましたね。アジが1匹増えます。'
            : 'できたら、チェックをつけてください。'}
      </p>
      {list.length > 0 && (
        <ul className="steps__list" key={page}>
          {list.slice(page * SHOWN, (page + 1) * SHOWN).map((a) => (
            <li key={a.id}>
              <label className="step">
                <input type="checkbox" checked={a.id in done} onChange={() => toggle(a)} />
                <span>{a.text}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <button className="primary-btn" onClick={onClose}>
        海に戻る
      </button>
      {pages > 1 && (
        <button
          className="text-btn"
          onClick={() => {
            setPage((page + 1) % pages);
            setPraised(false);
          }}
        >
          ほかの行動を見る
        </button>
      )}
    </div>
  );
}
