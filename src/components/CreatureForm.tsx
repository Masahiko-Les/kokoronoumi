import { useState } from 'react';
import {
  SHAPE_LABELS,
  SHAPE_LIST,
  type Creature,
  type CreatureKind,
  type CreatureShape,
} from '../types';
import { BackIcon } from './CreatureList';
import { CreatureIcon } from './CreatureIcon';

export interface CreatureDraft {
  name: string;
  kind: CreatureKind;
  shape: CreatureShape;
  content: string;
}

const PROMPTS: Record<CreatureKind, { question: string; example: string }> = {
  white: { question: 'あなたを支えているものは？', example: '例：ゆっくりお風呂に入る' },
  black: { question: 'あなたを生きづらくしているものは？', example: '例：人と比べてしまう' },
};
const MAX_LENGTH = 60;

interface Props {
  initial?: Creature;
  kind: CreatureKind;
  lockKind?: boolean;
  submitLabel?: string;
  onCancel: () => void;
  onSubmit: (draft: CreatureDraft) => void;
}

export function CreatureForm({ initial, kind, lockKind, submitLabel, onCancel, onSubmit }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [k, setK] = useState<CreatureKind>(initial?.kind ?? kind);
  const [shape, setShape] = useState<CreatureShape>(initial?.shape ?? 'clione');
  const [content, setContent] = useState(initial?.content ?? '');
  const [touched, setTouched] = useState(false);
  const valid = name.trim().length > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    onSubmit({ name: name.trim(), kind: k, shape, content: content.trim() });
  };

  return (
    <form className="panel" onSubmit={submit}>
      <div className="panel-head">
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="戻る">
          <BackIcon />
        </button>
        <span className="panel-title">{initial ? 'いきものを編集' : '新しいいきもの'}</span>
        <span className="icon-btn icon-btn--spacer" />
      </div>

      <div className="panel-scroll">
        <div className="form-preview">
          <CreatureIcon kind={k} shape={shape} size={84} seed={initial?.id ?? 'new'} />
        </div>

        <div className="field">
          <span className="field-label">すがた</span>
          <div className="shape-picker">
            {SHAPE_LIST.map((s) => (
              <button
                key={s}
                type="button"
                className={shape === s ? 'is-active' : ''}
                onClick={() => setShape(s)}
                aria-pressed={shape === s}
              >
                <CreatureIcon kind={k} shape={s} size={52} seed={s} />
                {SHAPE_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        {!lockKind && (
          <div className="field">
            <span className="field-label">分類</span>
            <div className="segmented">
              <button type="button" className={k === 'white' ? 'is-active' : ''} onClick={() => setK('white')}>
                白のいきもの
                <small>生きやすさに寄与する</small>
              </button>
              <button type="button" className={k === 'black' ? 'is-active' : ''} onClick={() => setK('black')}>
                黒のいきもの
                <small>生きづらさにつながる</small>
              </button>
            </div>
          </div>
        )}

        <label className="field">
          <span className="field-label field-label--question">{PROMPTS[k].question}</span>
          <textarea
            className="input input--area"
            rows={2}
            value={name}
            maxLength={MAX_LENGTH}
            onChange={(e) => setName(e.target.value.replace(/\n/g, ''))}
            placeholder={PROMPTS[k].example}
          />
          {touched && !valid && <span className="field-error">ひとこと書いてみてください</span>}
        </label>

        {/* 以前の登録画面で書いた内容があるときだけ、直したり消したりできるようにする */}
        {initial?.content && (
          <label className="field">
            <span className="field-label">以前に書いた内容</span>
            <textarea
              className="input input--area"
              rows={3}
              value={content}
              maxLength={200}
              onChange={(e) => setContent(e.target.value)}
            />
          </label>
        )}

        <div className="form-actions">
          <button type="submit" className="primary-btn">
            {submitLabel ?? (initial ? '保存する' : '海に迎える')}
          </button>
          <button type="button" className="text-btn" onClick={onCancel}>
            キャンセル
          </button>
        </div>
      </div>
    </form>
  );
}
