import type { Creature, CreatureKind } from '../types';
import { CreatureIcon } from './CreatureIcon';

interface Props {
  kind: CreatureKind;
  creatures: Creature[];
  selectedBlackId: string | null;
  onKindChange: (k: CreatureKind) => void;
  onSelect: (c: Creature) => void;
  onAdd: (k: CreatureKind) => void;
  onClose: () => void;
}

export function CreatureList({ kind, creatures, selectedBlackId, onKindChange, onSelect, onAdd, onClose }: Props) {
  const list = creatures.filter((c) => c.kind === kind);

  return (
    <div className="panel">
      <div className="panel-head">
        <div className="tabs" role="tablist">
          <button
            role="tab"
            aria-selected={kind === 'white'}
            className={`tab ${kind === 'white' ? 'is-active' : ''}`}
            onClick={() => onKindChange('white')}
          >
            白い生物
          </button>
          <button
            role="tab"
            aria-selected={kind === 'black'}
            className={`tab ${kind === 'black' ? 'is-active' : ''}`}
            onClick={() => onKindChange('black')}
          >
            黒い生物
          </button>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="海に戻る">
          <CloseIcon />
        </button>
      </div>

      <p className="panel-lead">
        {kind === 'white'
          ? 'あなたの生きやすさを支えるいきものたち。仲間を増やしていきましょう。'
          : '今、いちばん生きづらさにつながっている生物を選んでみてください。黒い生物は悪者ではありません。'}
      </p>

      <div className="panel-scroll">
        {list.length === 0 && (
          <p className="empty">
            {kind === 'white' ? 'まだ白い生物はいません。' : '今、黒い生物はいません。'}
          </p>
        )}
        <ul className="card-list">
          {list.map((c) => (
            <li key={c.id}>
              <button
                className={`creature-card creature-card--${c.kind} ${c.id === selectedBlackId ? 'is-selected' : ''}`}
                onClick={() => onSelect(c)}
              >
                <CreatureIcon kind={c.kind} shape={c.shape} size={52} seed={c.id} />
                <span className="creature-card__body">
                  <span className="creature-card__top">
                    <span className="creature-card__name">{c.name}</span>
                    <span className="chip">{c.species}</span>
                  </span>
                  <span className="creature-card__content">{c.content || '—'}</span>
                </span>
                <ChevronIcon />
              </button>
            </li>
          ))}
        </ul>
        <button className="add-btn" onClick={() => onAdd(kind)}>
          <span aria-hidden="true">＋</span> 新しい{kind === 'white' ? '白い' : '黒い'}生物を迎える
        </button>
      </div>
    </div>
  );
}

export function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function ChevronIcon() {
  return (
    <svg className="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BackIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
