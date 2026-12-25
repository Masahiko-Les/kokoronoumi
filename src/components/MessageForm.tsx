import { useState } from 'react';
import type { Creature } from '../types';
import { BackIcon } from './CreatureList';
import { CreatureIcon } from './CreatureIcon';

interface Props {
  creature: Creature;
  /** 保存せずに戻ったときの書きかけ */
  draft?: string;
  onDraftChange: (text: string) => void;
  onBack: () => void;
  onSave: (text: string) => void;
}

const MAX_LENGTH = 1000;

/** 黒のいきものが大きくなったときの自分に向けて、言葉を書き残す */
export function MessageForm({ creature, draft, onDraftChange, onBack, onSave }: Props) {
  const saved = creature.message ?? '';
  const [text, setText] = useState(draft ?? saved);
  const next = text.trim();

  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(next);
      }}
    >
      <div className="panel-head">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="戻る">
          <BackIcon />
        </button>
        <span className="panel-title">自分へのメッセージ</span>
        <span className="icon-btn icon-btn--spacer" />
      </div>
      <div className="panel-scroll">
        <div className="message-target">
          <CreatureIcon kind={creature.kind} shape={creature.shape} size={64} seed={creature.id} />
          <p>
            「{creature.name}」が
            <br />
            大きくなったときの自分へ
          </p>
        </div>
        <div className="field">
          <label className="field-hint" htmlFor="self-message">
            そばにいる人に声をかけるように、書いてみてください。
          </label>
          <textarea
            id="self-message"
            className="input input--area"
            rows={6}
            maxLength={MAX_LENGTH}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              onDraftChange(e.target.value);
            }}
            placeholder="無理しなくていいからね。今のままで十分だからね。"
          />
        </div>
        <button type="submit" className="primary-btn" disabled={next === saved}>
          {saved && !next ? 'メッセージを消す' : '書き残す'}
        </button>
      </div>
    </form>
  );
}
