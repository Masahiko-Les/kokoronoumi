import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FEELING_LABELS, isUnanswered, type AppData, type CreatureKind, type CreatureShape, type Feeling } from '../types';
import { formatMonthDay, formatTime, shortName } from '../format';
import { CloseIcon } from './CreatureList';
import { CreatureIcon } from './CreatureIcon';
import { SPAN } from './EaseChart';
import { FishIcon } from './FishIcon';

const DAY = 24 * 60 * 60 * 1000;
const ICON = 32;
/** これより近い印は、1つにまとめて数を添える */
const NEAR = 33;
const NOTE_W = 230;

type Lane = CreatureKind | 'win' | 'post';
/** グラフの下に並べるもの。上の段から順に */
const ROWS: readonly Lane[] = ['win', 'post'];
const ROW_H = 33;

interface Mark {
  id: string;
  lane: Lane;
  at: string;
  t: number;
  text: string;
  feeling?: Feeling;
  shape?: CreatureShape;
}

interface Group {
  key: string;
  lane: Lane;
  x: number;
  marks: Mark[];
}

/** いきものの力を借りたり、寄り添ってもらったり、できたことや日記を書いたりした時を集める */
function collectMarks({ creatures, helpRecords, careRecords, wins, diary }: AppData): Mark[] {
  const shapeOf = (id: string) => creatures.find((c) => c.id === id)?.shape ?? 'clione';
  const marks: Mark[] = [];
  const add = (m: Omit<Mark, 't'>) => {
    const t = Date.parse(m.at);
    if (!Number.isNaN(t)) marks.push({ ...m, t });
  };
  for (const r of helpRecords) {
    // これからやってみるものは、まだ並べない
    if (r.feeling === 'later') continue;
    add({ id: r.id, lane: 'white', at: r.createdAt, text: `「${r.whiteName}」の力を借りました`, feeling: r.feeling, shape: shapeOf(r.whiteId) });
  }
  for (const r of careRecords) {
    const base = { at: r.createdAt, text: `「${r.whiteName}」が「${r.blackName}」に寄り添いました`, feeling: r.feeling };
    add({ ...base, id: `${r.id}-w`, lane: 'white', shape: shapeOf(r.whiteId) });
    add({ ...base, id: `${r.id}-b`, lane: 'black', shape: shapeOf(r.blackId) });
  }
  for (const w of wins) add({ id: w.id, lane: 'win', at: w.createdAt, text: shortName(w.text) });
  for (const p of diary) add({ id: p.id, lane: 'post', at: p.createdAt, text: p.text });
  return marks.sort((a, b) => a.t - b.t);
}

/** 目盛りにする日付。1日に満たないときは、始まりと終わりの時刻 */
function ticksOf(start: number, end: number): { t: number; label: string }[] {
  const iso = (t: number) => new Date(t).toISOString();
  if (end - start < DAY) {
    const ends = end > start ? [start, end] : [start];
    return ends.map((t) => ({ t, label: `${formatMonthDay(iso(t))} ${formatTime(iso(t))}` }));
  }
  const step = Math.max(1, Math.ceil((end - start) / DAY / 7));
  const d = new Date(start);
  d.setHours(24, 0, 0, 0);
  const ticks: { t: number; label: string }[] = [];
  while (d.getTime() <= end) {
    ticks.push({ t: d.getTime(), label: formatMonthDay(d.toISOString()) });
    d.setDate(d.getDate() + step);
  }
  return ticks;
}

/** 日記を書いた印 */
function PenIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 19l1-4.2L16.2 4.6a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3L9.2 18 5 19zM14.4 6.4l3.2 3.2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 画面いっぱいの横向きのグラフ。縦に持っているときは、中身を回して横長に見せる */
export function EaseFull({ data, onClose }: { data: AppData; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0, top: 0, right: 0, bottom: 0, left: 0 });
  const [scrub, setScrub] = useState<number | null>(null);
  const [opened, setOpened] = useState<string | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      if (!root.current || !probe.current) return;
      const cs = getComputedStyle(probe.current);
      const px = (v: string) => parseFloat(v) || 0;
      setBox({
        w: root.current.clientWidth,
        h: root.current.clientHeight,
        top: px(cs.paddingTop),
        right: px(cs.paddingRight),
        bottom: px(cs.paddingBottom),
        left: px(cs.paddingLeft),
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (root.current) ro.observe(root.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { states, marks, start, end } = useMemo(() => {
    const allStates = data.stateRecords
      .map((r) => ({ at: r.recordedAt, t: Date.parse(r.recordedAt), white: r.white }))
      .filter((r) => !Number.isNaN(r.t))
      .sort((a, b) => a.t - b.t);
    const allMarks = collectMarks(data);
    const newest = Math.max(allStates[allStates.length - 1]?.t ?? 0, allMarks[allMarks.length - 1]?.t ?? 0);
    const recent = <T extends { t: number }>(list: T[]) => list.filter((x) => x.t >= newest - SPAN);
    const s = recent(allStates);
    const m = recent(allMarks);
    return { states: s, marks: m, start: Math.min(s[0]?.t ?? newest, m[0]?.t ?? newest), end: newest };
  }, [data]);

  // 縦に持っているときは、時計回りに回す。中身の左が画面の上、右が画面の下になる
  const turned = box.h > box.w;
  const W = turned ? box.h : box.w;
  const H = turned ? box.w : box.h;
  const padL = turned ? box.top : box.left;
  const padR = turned ? box.bottom : box.right;
  const padB = turned ? box.left : box.bottom;
  const x0 = padL + 58;
  const x1 = W - padR - 34;
  const y0 = 66;
  const base = H - padB - 26;
  // いちばん下に、できたことの魚と、日記の印が並ぶ段をとる。まだ書いていないものの段は作らない
  const rows = ROWS.filter((lane) => marks.some((m) => m.lane === lane));
  const y1 = base - 5 - ROW_H * Math.max(1, rows.length);
  const xOf = (t: number) => (end > start ? x0 + ((t - start) / (end - start)) * (x1 - x0) : (x0 + x1) / 2);
  const yOf = (white: number) => y0 + (1 - white / 100) * (y1 - y0);

  /** その時刻の線の高さ。記録と記録の間は、線の上の値をとる */
  const lineAt = (x: number) => {
    const i = states.findIndex((s) => xOf(s.t) >= x);
    if (i < 0) return yOf(states[states.length - 1]?.white ?? 50);
    if (i === 0) return yOf(states[0].white);
    const a = states[i - 1];
    const b = states[i];
    const k = (x - xOf(a.t)) / (xOf(b.t) - xOf(a.t) || 1);
    return yOf(a.white + (b.white - a.white) * k);
  };

  const groups: Group[] = [];
  for (const lane of ['white', 'black', 'win', 'post'] as const) {
    let last: Group | undefined;
    for (const m of marks) {
      if (m.lane !== lane) continue;
      const x = xOf(m.t);
      if (last && x - last.x < NEAR) last.marks.push(m);
      else groups.push((last = { key: m.id, lane, x, marks: [m] }));
    }
  }
  // 白は線の上、黒は線の下、できたことと日記はいちばん下
  const markY = (g: Group) => {
    const row = rows.indexOf(g.lane);
    if (row >= 0) return y1 + 21 + ROW_H * row;
    const y = lineAt(g.x);
    return g.lane === 'white' ? Math.max(y0 - 4, y - 32) : Math.min(y1 - 12, y + 32);
  };

  const current = (scrub !== null && states[scrub]) || states[states.length - 1];
  const picked = groups.find((g) => g.key === opened);
  const pick = (e: React.PointerEvent) => {
    const x = turned ? e.clientY : e.clientX;
    let near = 0;
    states.forEach((s, i) => {
      if (Math.abs(xOf(s.t) - x) < Math.abs(xOf(states[near].t) - x)) near = i;
    });
    setOpened(null);
    setScrub(near);
  };
  const noteAbove = picked ? markY(picked) > (y0 + base) / 2 : false;

  return createPortal(
    <div ref={root} className="ease-full" role="dialog" aria-modal="true" aria-label="生きやすさの大きなグラフ">
      <div ref={probe} className="ease-full__probe" />
      {W > 0 && (
        <div
          className="ease-full__page"
          style={{ width: W, height: H, transform: turned ? `translateX(${box.w}px) rotate(90deg)` : undefined }}
        >
          <svg
            width={W}
            height={H}
            onPointerDown={pick}
            onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons > 0) && !opened && pick(e)}
            role="img"
            aria-label={current ? `生きやすさ ${current.white}%` : undefined}
          >
            {[0, 50, 100].map((v) => (
              <g key={v}>
                <line className="ease-grid" x1={x0 - 14} x2={x1 + 14} y1={yOf(v)} y2={yOf(v)} />
                <text x={x0 - 22} y={yOf(v) + 4} textAnchor="end">
                  {v}%
                </text>
              </g>
            ))}
            {ticksOf(start, end).map(({ t, label }, i, all) => (
              <text
                key={t}
                x={xOf(t)}
                y={base + 14}
                textAnchor={end - start < DAY && all.length > 1 ? (i ? 'end' : 'start') : 'middle'}
              >
                {label}
              </text>
            ))}
            {groups.map((g) => (
              <line
                key={g.key}
                className="ease-stem"
                x1={g.x}
                x2={g.x}
                y1={ROWS.includes(g.lane) ? y1 + 4 : lineAt(g.x)}
                y2={ROWS.includes(g.lane) ? y1 : markY(g)}
              />
            ))}
            {scrub !== null && current && (
              <line className="ease-cross" x1={xOf(current.t)} x2={xOf(current.t)} y1={y0} y2={y1} />
            )}
            <polyline className="ease-line" points={states.map((s) => `${xOf(s.t).toFixed(1)},${yOf(s.white).toFixed(1)}`).join(' ')} />
            {current && <circle className="ease-dot ease-dot--current" cx={xOf(current.t)} cy={yOf(current.white)} r="5" />}
          </svg>

          {groups.map((g) => {
            const m = g.marks[g.marks.length - 1];
            return (
              <button
                key={g.key}
                className={`ease-mark ${opened === g.key ? 'is-picked' : ''}`}
                style={{ left: g.x, top: markY(g) }}
                aria-label={`${formatMonthDay(m.at)} ${m.text}${g.marks.length > 1 ? ` ほか${g.marks.length - 1}件` : ''}`}
                aria-expanded={opened === g.key}
                onClick={() => setOpened((k) => (k === g.key ? null : g.key))}
              >
                {g.lane === 'win' ? (
                  <FishIcon size={26} />
                ) : g.lane === 'post' ? (
                  <PenIcon />
                ) : (
                  <CreatureIcon kind={g.lane} shape={m.shape ?? 'clione'} size={ICON} seed={m.id} still />
                )}
                {g.marks.length > 1 && <span className="ease-mark__count">{g.marks.length}</span>}
              </button>
            );
          })}

          <div className="ease-full__head" style={{ left: padL + 20, right: padR + 8 }}>
            <h2>生きやすさ</h2>
            {current && (
              <p>
                <time dateTime={current.at}>
                  {formatMonthDay(current.at)} {formatTime(current.at)}
                </time>
                <b>{current.white}%</b>
              </p>
            )}
            <button ref={close} className="icon-btn" onClick={onClose} aria-label="グラフを閉じる">
              <CloseIcon />
            </button>
          </div>

          {picked && (
            <ul
              className="ease-note"
              style={{
                left: Math.min(Math.max(padL + 10, picked.x - NOTE_W / 2), W - padR - NOTE_W - 10),
                ...(noteAbove ? { bottom: H - markY(picked) + 24 } : { top: markY(picked) + 24 }),
              }}
            >
              {[...picked.marks].reverse().map((m) => (
                <li key={m.id}>
                  <time dateTime={m.at}>
                    {formatMonthDay(m.at)} {formatTime(m.at)}
                  </time>
                  <p>{m.text}</p>
                  {m.feeling && !isUnanswered(m.feeling) && <p>{FEELING_LABELS[m.feeling]}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
