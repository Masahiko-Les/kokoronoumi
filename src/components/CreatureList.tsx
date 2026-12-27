import { useState } from 'react';
import type { Creature, CreatureKind } from '../types';
import { SortableCards } from './SortableCards';

interface Props {
  kind: CreatureKind;
  creatures: Creature[];
  selectedBlackId: string | null;
  onKindChange: (k: CreatureKind) => void;
  onSelect: (c: Creature) => void;
  onAdd: (k: CreatureKind) => void;
  onReorder: (k: CreatureKind, ids: string[]) => void;
  onToggleStar: (c: Creature) => void;
  onClose: () => void;
}

export function CreatureList({ kind, creatures, selectedBlackId, onKindChange, onSelect, onAdd, onReorder, onToggleStar, onClose }: Props) {
  const [sorting, setSorting] = useState(false);
  const switchTo = (k: CreatureKind) => {
    setSorting(false);
    onKindChange(k);
  };
  const list = creatures.filter((c) => c.kind === kind);

  return (
    <div className="panel">
      <div className="panel-head">
        <div className="tabs" role="tablist">
          <button
            role="tab"
            aria-selected={kind === 'white'}
            className={`tab ${kind === 'white' ? 'is-active' : ''}`}
            onClick={() => switchTo('white')}
          >
            白のいきもの
          </button>
          <button
            role="tab"
            aria-selected={kind === 'black'}
            className={`tab ${kind === 'black' ? 'is-active' : ''}`}
            onClick={() => switchTo('black')}
          >
            黒のいきもの
          </button>
        </div>
        {sorting ? (
          <button className="done-btn" onClick={() => setSorting(false)}>
            完了
          </button>
        ) : (
          <button className="icon-btn" onClick={onClose} aria-label="海に戻る">
            <CloseIcon />
          </button>
        )}
      </div>

      <p className="panel-lead">
        {kind === 'white' ? (
          <>
            あなたの生きやすさを支えてくれるいきものたち。
            <br />
            今、力を借りたいいきものを1つ選んでみてください。
          </>
        ) : (
          '今、いちばん生きづらさにつながっているいきものを選んでみてください。'
        )}
      </p>

      <div className="panel-scroll">
        <button className="add-btn" disabled={sorting} onClick={() => onAdd(kind)}>
          <span aria-hidden="true">＋</span> 新しい{kind === 'white' ? '白の' : '黒の'}いきものを迎える
        </button>
        {list.length === 0 && (
          <p className="empty">
            {kind === 'white' ? 'まだ白のいきものはいません。' : '今、黒のいきものはいません。'}
          </p>
        )}
        <SortableCards
          key={kind}
          list={list}
          selectedBlackId={selectedBlackId}
          sorting={sorting}
          onStartSorting={() => setSorting(true)}
          onReorder={(ids) => onReorder(kind, ids)}
          onToggleStar={onToggleStar}
          onSelect={onSelect}
        />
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

export function BackIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
