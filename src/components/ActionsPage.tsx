import { useRef, useState } from 'react';
import { newId } from '../storage';
import type { SmallAction } from '../types';
import { AutoTextarea } from './AutoTextarea';
import { CloseIcon } from './CreatureList';

const MAX_LENGTH = 40;
const oneLine = (s: string) => s.replace(/[\r\n]+/g, '');

interface Props {
  actions: SmallAction[];
  onChange: (actions: SmallAction[]) => void;
}

/** 亀がすすめる行動を、自分に合うものに変える */
export function ActionsPage({ actions, onChange }: Props) {
  const [text, setText] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  const before = useRef('');
  const write = (id: string, value: string) => onChange(actions.map((a) => (a.id === id ? { ...a, text: value } : a)));

  return (
    <>
      <p>亀にふれて「やる気が出ないとき」を選ぶと、ここにある行動を3つずつすすめてくれます。文字を押すと、書き直せます。</p>
      <ul className="actions">
        {actions.map((a) => (
          <li key={a.id}>
            {removing === a.id ? (
              <div className="actions__confirm">
                <p>「{a.text}」を削除しますか？</p>
                <button
                  className="ghost-btn ghost-btn--danger"
                  onClick={() => {
                    setRemoving(null);
                    onChange(actions.filter((x) => x.id !== a.id));
                  }}
                >
                  削除する
                </button>
                <button className="ghost-btn" onClick={() => setRemoving(null)}>
                  やめる
                </button>
              </div>
            ) : (
              <div className="actions__row">
                <AutoTextarea
                  rows={1}
                  maxLength={MAX_LENGTH}
                  value={a.text}
                  onFocus={() => (before.current = a.text)}
                  onChange={(e) => write(a.id, oneLine(e.target.value))}
                  // 空のまま離れたときは、書き直す前に戻す
                  onBlur={() => !a.text.trim() && write(a.id, before.current)}
                  aria-label="行動"
                />
                <button className="icon-btn" onClick={() => setRemoving(a.id)} aria-label={`「${a.text}」を削除`}>
                  <CloseIcon />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <form
        className="actions__add"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          onChange([...actions, { id: newId('t'), text: text.trim() }]);
          setText('');
        }}
      >
        <input
          className="input"
          maxLength={MAX_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="新しい行動"
          aria-label="新しい行動"
        />
        <button type="submit" className="post-btn" disabled={!text.trim()}>
          加える
        </button>
      </form>
    </>
  );
}
