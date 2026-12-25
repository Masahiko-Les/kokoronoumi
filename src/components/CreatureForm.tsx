import { useState } from 'react';
import {
  SHAPE_LABELS,
  SHAPE_LIST,
  SPECIES_LIST,
  type Creature,
  type CreatureKind,
  type CreatureShape,
  type CreatureSpecies,
} from '../types';
import { BackIcon } from './CreatureList';
import { CreatureIcon } from './CreatureIcon';

export interface CreatureDraft {
  name: string;
  species: CreatureSpecies;
  kind: CreatureKind;
  shape: CreatureShape;
  content: string;
}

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
  const [species, setSpecies] = useState<CreatureSpecies>(initial?.species ?? (kind === 'white' ? '行動' : '思考'));
  const [k, setK] = useState<CreatureKind>(initial?.kind ?? kind);
  const [shape, setShape] = useState<CreatureShape>(initial?.shape ?? 'clione');
  const [content, setContent] = useState(initial?.content ?? '');
  const [touched, setTouched] = useState(false);
  const valid = name.trim().length > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    onSubmit({ name: name.trim(), species, kind: k, shape, content: content.trim() });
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
                白いいきもの
                <small>生きやすさに寄与する</small>
              </button>
              <button type="button" className={k === 'black' ? 'is-active' : ''} onClick={() => setK('black')}>
                黒いいきもの
                <small>生きづらさにつながる</small>
              </button>
            </div>
          </div>
        )}

        <label className="field">
          <span className="field-label">名前</span>
          <input
            className="input"
            value={name}
            maxLength={30}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder={k === 'white' ? '例：深呼吸' : '例：先回りの心配'}
          />
          {touched && !valid && <span className="field-error">名前を入力してください</span>}
        </label>

        <div className="field">
          <span className="field-label">内容の種類</span>
          <div className="chip-picker">
            {SPECIES_LIST.map((s) => (
              <button
                key={s}
                type="button"
                className={`chip chip--pick ${species === s ? 'is-active' : ''}`}
                onClick={() => setSpecies(s)}
                aria-pressed={species === s}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span className="field-label">思考・言葉・行動などの内容</span>
          <textarea
            className="input input--area"
            value={content}
            maxLength={200}
            rows={3}
            onChange={(e) => setContent(e.target.value)}
            placeholder={k === 'white' ? '例：ゆっくり3回、息を吐いてみる。' : '例：まだ起きていないことを考えてしまう。'}
          />
        </label>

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
