import { useState } from 'react';
import type { Creature } from '../types';
import { CreatureIcon } from './CreatureIcon';
import { BackIcon, CloseIcon } from './CreatureList';
import { needsSupport } from '../data/support';
import { SupportNote } from './Support';
import { formatDateTime } from '../format';

interface Props {
  creature: Creature;
  whites: Creature[];
  onBack: () => void;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onChooseWhite: (white: Creature) => void;
  onCreateWhite: () => void;
  onWriteMessage: () => void;
  onOpenSupport: () => void;
}

export function CreatureDetail({
  creature,
  whites,
  onBack,
  onClose,
  onEdit,
  onDelete,
  onChooseWhite,
  onCreateWhite,
  onWriteMessage,
  onOpenSupport,
}: Props) {
  const [confirming, setConfirming] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const isBlack = creature.kind === 'black';

  return (
    <div className="panel">
      <div className="panel-head">
        <button className="icon-btn" onClick={onBack} aria-label="一覧に戻る">
          <BackIcon />
        </button>
        <span className="panel-title">{isBlack ? '黒のいきもの' : '白のいきもの'}</span>
        <button className="icon-btn" onClick={onClose} aria-label="海に戻る">
          <CloseIcon />
        </button>
      </div>

      <div className="panel-scroll">
        <div className={`detail-hero detail-hero--${creature.kind}`}>
          <CreatureIcon kind={creature.kind} shape={creature.shape} size={96} seed={creature.id} />
          <h2 className="detail-name">{creature.name}</h2>
          {isBlack && creature.message && (
            <section className="self-message">
              <h3>自分へのメッセージ</h3>
              <p>{creature.message}</p>
            </section>
          )}
          {needsSupport(creature) && <SupportNote onOpen={onOpenSupport} />}
          {creature.content && <p className="detail-content">{creature.content}</p>}
          <p className="detail-meta">
            作成 {formatDateTime(creature.createdAt)}
            <br />
            更新 {formatDateTime(creature.updatedAt)}
          </p>
          <div className="detail-actions">
            <button className="ghost-btn" onClick={onEdit}>
              編集
            </button>
            {confirming ? (
              <>
                <button className="ghost-btn ghost-btn--danger" onClick={onDelete}>
                  手放す（削除）
                </button>
                <button className="ghost-btn" onClick={() => setConfirming(false)}>
                  やめる
                </button>
              </>
            ) : (
              <button className="ghost-btn" onClick={() => setConfirming(true)}>
                削除
              </button>
            )}
          </div>
        </div>

        {isBlack && (
          <section className="care-section">
            <h3 className="section-title">どの白のいきものを近づけますか</h3>
            <p className="panel-lead panel-lead--tight">
              追い払うのではなく、そばに寄り添ってもらうイメージで選んでみてください。
            </p>
            {whites.length === 0 ? (
              <p className="empty">まだ白のいきものがいません。</p>
            ) : (
              <ul className="white-picker">
                {whites.map((w) => (
                  <li key={w.id}>
                    <button
                      className={`white-option ${picked === w.id ? 'is-picked' : ''}`}
                      onClick={() => setPicked(w.id)}
                      aria-pressed={picked === w.id}
                    >
                      <CreatureIcon kind="white" shape={w.shape} size={40} seed={w.id} />
                      <span className="white-option__text">
                        <span className="white-option__name">{w.name}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="care-actions">
              <button
                className="primary-btn"
                disabled={!picked}
                onClick={() => {
                  const w = whites.find((x) => x.id === picked);
                  if (w) onChooseWhite(w);
                }}
              >
                この白のいきものを近づける
              </button>
              <button className="ghost-btn ghost-btn--wide" onClick={onCreateWhite}>
                ＋ 新しい白のいきものをつくる
              </button>
              <button className="ghost-btn ghost-btn--wide" onClick={onWriteMessage}>
                {creature.message ? '自分へのメッセージを書き直す' : '自分へのメッセージを書く'}
              </button>
              <button className="text-btn" onClick={onClose}>
                今回は何もせずに海に戻る
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
