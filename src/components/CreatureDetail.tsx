import { useState } from 'react';
import { FEELING_LABELS, type CareRecord, type Creature, type HelpRecord } from '../types';
import { CreatureIcon } from './CreatureIcon';
import { BackIcon, CloseIcon } from './CreatureList';
import { needsSupport } from '../data/support';
import { SupportNote } from './Support';
import { formatDate, formatDateTime, isLongText, shortName } from '../format';

interface Props {
  creature: Creature;
  whites: Creature[];
  /** この白のいきものの力を借りた記録 */
  helps: HelpRecord[];
  /** この黒のいきものに、白のいきものが寄り添った記録 */
  cares: CareRecord[];
  onBack: () => void;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onChooseWhite: (white: Creature) => void;
  onCreateWhite: () => void;
  onWriteMessage: () => void;
  onOpenSupport: () => void;
  onHelped: () => void;
}

/** 詳細に並べる記録の数。それより前のものは「記録」で見られる */
const SHOWN_HELPS = 5;
/** 「以前、少し楽になったとき」に並べる白のいきものの数 */
const SHOWN_RELIEFS = 3;

interface Relief {
  whiteId: string;
  /** 記録したときの名前。いきものを手放したあとも、何が支えになったか分かるように使う */
  name: string;
  count: number;
  lastAt: string;
}

/** 少し楽になった記録を白のいきものごとにまとめ、回数の多い順（同じなら新しい順）に並べる */
function summarizeReliefs(cares: CareRecord[]): Relief[] {
  const map = new Map<string, Relief>();
  for (const c of cares) {
    if (c.feeling !== 'better') continue;
    const prev = map.get(c.whiteId);
    if (prev && prev.lastAt > c.createdAt) prev.count += 1;
    else map.set(c.whiteId, { whiteId: c.whiteId, name: c.whiteName, count: (prev?.count ?? 0) + 1, lastAt: c.createdAt });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || (a.lastAt < b.lastAt ? 1 : -1));
}

export function CreatureDetail({
  creature,
  whites,
  helps,
  cares,
  onBack,
  onClose,
  onEdit,
  onDelete,
  onChooseWhite,
  onCreateWhite,
  onWriteMessage,
  onOpenSupport,
  onHelped,
}: Props) {
  const [confirming, setConfirming] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  // 「以前、少し楽になったとき」から選んだら、その場で近づけられるようにする。
  // あとで下の一覧から選び直しても、画面がずれないよう、ボタンは出したままにする
  const [reliefTapped, setReliefTapped] = useState(false);
  const bringPicked = () => {
    const w = whites.find((x) => x.id === picked);
    if (w) onChooseWhite(w);
  };
  const done = helps.filter((h) => h.feeling !== 'later');
  const better = helps.filter((h) => h.feeling === 'better').length;
  const isBlack = creature.kind === 'black';
  const reliefs = isBlack ? summarizeReliefs(cares).slice(0, SHOWN_RELIEFS) : [];

  // 白のいきものでは、することが先に目に入るよう、いちばん下に置く
  const manage = (
    <>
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
    </>
  );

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
          <h2 className={`detail-name ${isLongText(creature.name) ? 'detail-name--long' : ''}`}>{creature.name}</h2>
          {isBlack && creature.message && (
            <section className="self-message">
              <h3>自分へのメッセージ</h3>
              <p>{creature.message}</p>
            </section>
          )}
          {needsSupport(creature) && <SupportNote onOpen={onOpenSupport} />}
          {reliefs.length > 0 && (
            <section className="reliefs">
              <h3>以前、少し楽になったとき</h3>
              <ul>
                {reliefs.map((r) => {
                  const w = whites.find((x) => x.id === r.whiteId);
                  const text = (
                    <span className="reliefs-text">
                      <span className="reliefs-name">{w ? shortName(w.name) : r.name}</span>
                      <span className="reliefs-meta">
                        {r.count > 1 ? `${r.count}回・最近は ` : ''}
                        {formatDate(r.lastAt)}
                      </span>
                    </span>
                  );
                  return (
                    <li key={r.whiteId}>
                      {w ? (
                        <button
                          className={`white-option ${picked === w.id ? 'is-picked' : ''}`}
                          aria-pressed={picked === w.id}
                          onClick={() => {
                            setPicked(w.id);
                            setReliefTapped(true);
                          }}
                        >
                          <CreatureIcon kind="white" shape={w.shape} size={40} seed={w.id} />
                          {text}
                        </button>
                      ) : (
                        // もう手放したいきものは、記録だけを見せる
                        <div className="reliefs-gone">{text}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {reliefTapped && (
                <button
                  className="primary-btn reliefs-bring"
                  disabled={!reliefs.some((r) => r.whiteId === picked)}
                  onClick={bringPicked}
                >
                  この白のいきものを近づける
                </button>
              )}
            </section>
          )}
          {creature.content && <p className="detail-content">{creature.content}</p>}
          {isBlack && manage}
        </div>

        {!isBlack && (
          <section className="help-section">
            <p className="help-guide">
              <span className="nowrap">やってみるか、</span>
              <wbr />
              <span className="nowrap">思い浮かべてみてください。</span>
              <br />
              <span className="nowrap">気持ちの変化は、</span>
              <wbr />
              <span className="nowrap">あとからでも答えられます。</span>
            </p>
            <button className="primary-btn" onClick={onHelped}>
              このいきものの力を借りる
            </button>
            {/* これからやってみるものは、まだ回数に入れない */}
            {done.length > 0 && (
              <>
                <p className="help-note">
                  <span className="nowrap">これまでに{done.length}回、力を借りました。</span>
                  {better > 0 && (
                    <>
                      <wbr />
                      <span className="nowrap">{better}回、少し楽になりました。</span>
                    </>
                  )}
                </p>
                <ul className="help-list">
                  {done
                    .slice(-SHOWN_HELPS)
                    .reverse()
                    .map((h) => (
                      <li key={h.id}>
                        <time dateTime={h.createdAt}>{formatDateTime(h.createdAt)}</time>
                        <span>{FEELING_LABELS[h.feeling]}</span>
                      </li>
                    ))}
                </ul>
                <p className="help-note help-note--foot">日記の「記録」にも並びます。</p>
              </>
            )}
          </section>
        )}
        {!isBlack && <div className="detail-manage">{manage}</div>}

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
                onClick={bringPicked}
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
