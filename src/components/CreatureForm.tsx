import { useState } from 'react';
import {
  SHAPE_LABELS,
  SHAPE_LIST,
  type Creature,
  type CreatureKind,
  type CreatureShape,
} from '../types';
import { BackIcon } from './CreatureList';
import { IDEAS } from '../data/ideas';
import { CreatureIcon } from './CreatureIcon';

export interface CreatureDraft {
  name: string;
  kind: CreatureKind;
  shape: CreatureShape;
  content: string;
}

const PROMPTS: Record<CreatureKind, { question: string; hint: string; example: string }> = {
  white: { question: 'あなたを支えているものは？', hint: '言葉、行動、うれしかったこと。何でもかまいません。', example: 'ひとことでも大丈夫' },
  black: { question: 'あなたを生きづらくしているものは？', hint: '言葉、行動、つらかったこと。何でもかまいません。', example: 'ひとことでも大丈夫' },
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
  const [showIdeas, setShowIdeas] = useState(false);
  // 例を選ぶ前に書いていた言葉。選んだ例をもう一度押すと元に戻す
  const [ownText, setOwnText] = useState('');
  const valid = name.trim().length > 0;

  const pickIdea = (idea: string) => {
    if (name === idea) {
      setName(ownText);
      return;
    }
    if (!IDEAS[k].some((g) => g.ideas.includes(name))) setOwnText(name);
    setName(idea);
    setShowIdeas(false);
  };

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

        <div className="field">
          <label className="field-label--question" htmlFor="creature-answer">
            {PROMPTS[k].question}
          </label>
          <p className="field-hint">{PROMPTS[k].hint}</p>
          <textarea
            id="creature-answer"
            className="input input--area"
            rows={2}
            value={name}
            maxLength={MAX_LENGTH}
            onChange={(e) => setName(e.target.value.replace(/\n/g, ''))}
            placeholder={PROMPTS[k].example}
          />
          {touched && !valid && <span className="field-error">ひとこと書いてみてください</span>}

          <button
            type="button"
            className="idea-toggle"
            aria-expanded={showIdeas}
            onClick={() => setShowIdeas((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 17.5h6M10 20.5h4M8.6 14.4A6 6 0 1115.4 14.4c-.6.5-.9 1.2-.9 1.9v1.2h-5v-1.2c0-.7-.3-1.4-.9-1.9z"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {showIdeas ? '例をとじる' : 'たとえば'}
          </button>
          {showIdeas && (
            <div className="ideas">
              {IDEAS[k].map((g) => (
                <section key={g.label}>
                  <h3 className="ideas-label">{g.label}</h3>
                  <div className="chip-picker">
                    {g.ideas.map((idea) => (
                      <button
                        key={idea}
                        type="button"
                        className={`chip chip--pick ${name === idea ? 'is-active' : ''}`}
                        aria-pressed={name === idea}
                        onClick={() => pickIdea(idea)}
                      >
                        {idea}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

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
