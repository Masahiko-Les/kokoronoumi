import { useMemo, useState } from 'react';
import {
  FEELING_LABELS,
  isUnanswered,
  type AppData,
  type CareRecord,
  type DiaryPost,
  type Feeling,
  type HelpRecord,
  type StateRecord,
  type WinRecord,
} from '../types';
import { CloseIcon } from './CreatureList';
import { EaseChart } from './EaseChart';
import { EaseFull } from './EaseFull';
import { RecentRelief } from './RecentRelief';
import { FishIcon } from './FishIcon';
import { formatDay, formatTime, toTens } from '../format';

export type RecordType = 'post' | 'win' | 'state' | 'care' | 'help';

type Entry =
  | { type: 'post'; id: string; at: string; post: DiaryPost }
  | { type: 'win'; id: string; at: string; win: WinRecord }
  | { type: 'state'; id: string; at: string; state: StateRecord }
  | { type: 'care'; id: string; at: string; care: CareRecord }
  | { type: 'help'; id: string; at: string; help: HelpRecord };

interface Props {
  data: AppData;
  /** 開いたらすぐ、書く欄に文字を打てるようにする */
  writing: boolean;
  draft: string;
  onDraftChange: (draft: string) => void;
  onPost: () => void;
  onEdit: (type: 'post' | 'win', id: string, text: string) => void;
  onDelete: (type: RecordType, id: string) => void;
  /** 気持ちの変化に、あとから答える */
  onAnswer: (type: 'care' | 'help', id: string) => void;
}

const newestFirst = (a: Entry, b: Entry) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0);

const PAGE = 50;
const MAX_LENGTH = 5000;

type Page = 'diary' | 'records';

const PAGES: { id: Page; label: string }[] = [
  { id: 'diary', label: '日記' },
  { id: 'records', label: '記録' },
];

/** 「日記」は思ったことを書く場所。「記録」は、割合・いきもの・できたことの振り返り */
export function Diary({ data: saved, writing, draft, onDraftChange, onPost, onEdit, onDelete, onAnswer }: Props) {
  const [page, setPage] = useState<Page>('diary');
  const [expanded, setExpanded] = useState(false);
  // 以前の細かい割合も、10%刻みで見せる。保存した値は変えない
  const data = useMemo(
    () => ({ ...saved, stateRecords: saved.stateRecords.map((r) => ({ ...r, white: toTens(r.white) })) }),
    [saved],
  );
  const { diary, wins, stateRecords, careRecords, helpRecords } = data;

  const posts = useMemo<Entry[]>(
    () => diary.map((post): Entry => ({ type: 'post', id: post.id, at: post.createdAt, post })).sort(newestFirst),
    [diary],
  );
  const records = useMemo<Entry[]>(
    () =>
      [
        ...wins.map((win): Entry => ({ type: 'win', id: win.id, at: win.createdAt, win })),
        ...stateRecords.map((state): Entry => ({ type: 'state', id: state.id, at: state.recordedAt, state })),
        ...careRecords.map((care): Entry => ({ type: 'care', id: care.id, at: care.createdAt, care })),
        ...helpRecords.map((help): Entry => ({ type: 'help', id: help.id, at: help.createdAt, help })),
      ].sort(newestFirst),
    [wins, stateRecords, careRecords, helpRecords],
  );

  return (
    <main className="screen screen--tabbed">
      <div className="tabs diary-tabs" role="tablist">
        {PAGES.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={page === p.id}
            className={`tab ${page === p.id ? 'is-active' : ''}`}
            onClick={() => setPage(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="screen-scroll" key={page}>
        {page === 'diary' ? (
          <>
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                onPost();
              }}
            >
              <textarea
                className="input input--area"
                rows={3}
                maxLength={MAX_LENGTH}
                autoFocus={writing}
                value={draft}
                onChange={(e) => onDraftChange(e.target.value)}
                placeholder="今、思っていることを書いてみる"
                aria-label="日記の本文"
              />
              <div className="composer-foot">
                <button type="submit" className="post-btn" disabled={!draft.trim()}>
                  書き記す
                </button>
              </div>
            </form>

            {posts.length === 0 && <p className="empty diary-empty">ここに、書いたことが並んでいきます。</p>}
            <Timeline entries={posts} onEdit={onEdit} onDelete={onDelete} />
          </>
        ) : (
          <>
            <EaseChart records={stateRecords} onOpen={() => setExpanded(true)} />
            <RecentRelief data={data} />

            {records.length === 0 && (
              <p className="empty diary-empty">
                ここに、そのときの生きやすさや
                <br />
                できたことが並んでいきます。
              </p>
            )}
            <Timeline entries={records} onEdit={onEdit} onDelete={onDelete} onAnswer={onAnswer} />
          </>
        )}
      </div>
      {expanded && <EaseFull data={data} onClose={() => setExpanded(false)} />}
    </main>
  );
}

interface TimelineProps {
  entries: Entry[];
  onEdit: Props['onEdit'];
  onDelete: Props['onDelete'];
  onAnswer?: Props['onAnswer'];
}

/** 日ごとにまとめて並べる */
function Timeline({ entries, onEdit, onDelete, onAnswer }: TimelineProps) {
  const [limit, setLimit] = useState(PAGE);
  const days: { day: string; entries: Entry[] }[] = [];
  for (const e of entries.slice(0, limit)) {
    const day = formatDay(e.at);
    const last = days[days.length - 1];
    if (last?.day === day) last.entries.push(e);
    else days.push({ day, entries: [e] });
  }
  return (
    <>
      {days.map((d) => (
        <section key={d.day} className="day">
          <h2 className="day-title">{d.day}</h2>
          <ul className="timeline">
            {d.entries.map((e) => (
              <TimelineItem key={`${e.type}-${e.id}`} entry={e} onEdit={onEdit} onDelete={onDelete} onAnswer={onAnswer} />
            ))}
          </ul>
        </section>
      ))}
      {entries.length > limit && (
        <button className="add-btn" onClick={() => setLimit((n) => n + PAGE)}>
          もっと前を見る
        </button>
      )}
    </>
  );
}

/** アジの群れか「できたこと」のボタンを長押しすると開く、これまでの「できたこと」 */
export function WinList({
  wins,
  onEdit,
  onDelete,
  onClose,
}: Pick<Props, 'onEdit' | 'onDelete'> & { wins: WinRecord[]; onClose: () => void }) {
  const entries = useMemo(
    () => wins.map((win): Entry => ({ type: 'win', id: win.id, at: win.createdAt, win })).sort(newestFirst),
    [wins],
  );
  return (
    <div className="panel win-list">
      <div className="panel-head">
        <span className="icon-btn icon-btn--spacer" />
        <span className="panel-title">できたこと</span>
        <button className="icon-btn" onClick={onClose} aria-label="閉じる">
          <CloseIcon />
        </button>
      </div>
      <div className="panel-scroll">
        {entries.length === 0 && <p className="empty">まだ、できたことはありません。</p>}
        <Timeline entries={entries} onEdit={onEdit} onDelete={onDelete} />
      </div>
    </div>
  );
}

function FeelingResult({ feeling, onAnswer }: { feeling: Feeling; onAnswer: () => void }) {
  return (
    <>
      {feeling !== 'later' && <span className="chip">{FEELING_LABELS[feeling]}</span>}
      {isUnanswered(feeling) && (
        <button className="ghost-btn entry-answer" onClick={onAnswer}>
          気持ちを記録
        </button>
      )}
    </>
  );
}

function TimelineItem({
  entry,
  onEdit,
  onDelete,
  onAnswer,
}: {
  entry: Entry;
  onEdit: Props['onEdit'];
  onDelete: Props['onDelete'];
  onAnswer?: Props['onAnswer'];
}) {
  const [menu, setMenu] = useState<'closed' | 'open' | 'confirm'>('closed');
  const [editing, setEditing] = useState<string | null>(null);
  const written = entry.type === 'post' ? entry.post.text : entry.type === 'win' ? entry.win.text : null;

  return (
    <li className={`entry entry--${entry.type}`}>
      <div className="entry-head">
        <time dateTime={entry.at}>{formatTime(entry.at)}</time>
        {/* 以前、いきものを選んで書いた日記には、その名前を残す */}
        {entry.type === 'post' && entry.post.about && (
          <span className={`subject subject--${entry.post.about.kind}`}>
            <span className="subject-name">{entry.post.about.name}</span>
          </span>
        )}
        {entry.type === 'win' && (
          <span className="entry-win">
            <FishIcon size={20} />
            できたこと
          </span>
        )}
        <button
          className="entry-more"
          aria-label="この記録の操作"
          aria-expanded={menu !== 'closed'}
          onClick={() => setMenu((m) => (m === 'closed' ? 'open' : 'closed'))}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="19" cy="12" r="1.5" />
          </svg>
        </button>
      </div>

      {written !== null &&
        (editing === null ? (
          <p className="entry-text">{written}</p>
        ) : (
          <div className="entry-edit">
            <textarea
              className="input input--area"
              rows={4}
              maxLength={entry.type === 'post' ? MAX_LENGTH : undefined}
              value={editing}
              onChange={(e) => setEditing(e.target.value)}
              aria-label="書いたことを編集"
            />
            <div className="entry-actions">
              <button
                className="ghost-btn"
                disabled={!editing.trim()}
                onClick={() => {
                  if (entry.type === 'post' || entry.type === 'win') onEdit(entry.type, entry.id, editing.trim());
                  setEditing(null);
                }}
              >
                保存
              </button>
              <button className="ghost-btn" onClick={() => setEditing(null)}>
                やめる
              </button>
            </div>
          </div>
        ))}

      {entry.type === 'state' && (
        <>
          <div className="entry-ratio">
            <span>
              生きづらさ<b>{100 - entry.state.white}%</b>
            </span>
            <span>
              生きやすさ<b>{entry.state.white}%</b>
            </span>
          </div>
          <div className="entry-bar" aria-hidden="true">
            <span style={{ width: `${100 - entry.state.white}%` }} />
          </div>
        </>
      )}

      {entry.type === 'care' && (
        <p className="entry-care">
          「{entry.care.whiteName}」が「{entry.care.blackName}」に寄り添いました
          <FeelingResult feeling={entry.care.feeling} onAnswer={() => onAnswer?.('care', entry.id)} />
        </p>
      )}

      {entry.type === 'help' && (
        <p className="entry-care">
          「{entry.help.whiteName}」の力を{entry.help.feeling === 'later' ? '借りてみます' : '借りました'}
          <FeelingResult feeling={entry.help.feeling} onAnswer={() => onAnswer?.('help', entry.id)} />
        </p>
      )}

      {menu !== 'closed' && editing === null && (
        <div className="entry-actions">
          {menu === 'open' ? (
            <>
              {written !== null && (
                <button
                  className="ghost-btn"
                  onClick={() => {
                    setEditing(written);
                    setMenu('closed');
                  }}
                >
                  編集
                </button>
              )}
              <button className="ghost-btn" onClick={() => setMenu('confirm')}>
                削除
              </button>
            </>
          ) : (
            <>
              <button className="ghost-btn ghost-btn--danger" onClick={() => onDelete(entry.type, entry.id)}>
                この記録を削除する
              </button>
              <button className="ghost-btn" onClick={() => setMenu('closed')}>
                やめる
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}
