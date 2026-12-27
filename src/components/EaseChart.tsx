import { useMemo, useState } from 'react';
import type { StateRecord } from '../types';
import { formatMonthDay, formatTime } from '../format';

const W = 320;
const H = 104;
const LEFT = 34;
const RIGHT = 12;
const TOP = 8;
const BOTTOM = 20;
/** いちばん新しい記録から、さかのぼって見せる期間 */
const SPAN = 30 * 24 * 60 * 60 * 1000;
/** これより多いときは、最後の1つだけに印をつける */
const MAX_DOTS = 14;

/** 生きやすさの移り変わり。横が時間、縦が割合。なぞると、そのときの値が右上に出る */
export function EaseChart({ records }: { records: StateRecord[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  const points = useMemo(() => {
    const all = records
      .map((r) => ({ at: r.recordedAt, t: Date.parse(r.recordedAt), white: r.white }))
      .filter((r) => !Number.isNaN(r.t))
      .sort((a, b) => a.t - b.t);
    const end = all[all.length - 1]?.t ?? 0;
    const shown = all.filter((r) => r.t >= end - SPAN);
    const start = shown[0]?.t ?? 0;
    return shown.map((r) => ({
      ...r,
      x: end > start ? LEFT + ((r.t - start) / (end - start)) * (W - LEFT - RIGHT) : (LEFT + W - RIGHT) / 2,
      y: yOf(r.white),
    }));
  }, [records]);

  if (points.length === 0) return null;
  const first = points[0];
  const last = points[points.length - 1];
  const current = (picked !== null && points[picked]) || last;
  const sameDay = formatMonthDay(first.at) === formatMonthDay(last.at);
  const label = sameDay ? formatTime : formatMonthDay;
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let near = 0;
    points.forEach((p, i) => {
      if (Math.abs(p.x - x) < Math.abs(points[near].x - x)) near = i;
    });
    setPicked(near);
  };

  return (
    <section className="ease">
      <div className="ease-head">
        <h2>生きやすさ</h2>
        <p>
          <time dateTime={current.at}>
            {formatMonthDay(current.at)} {formatTime(current.at)}
          </time>
          <b>{current.white}%</b>
        </p>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`生きやすさの移り変わり。${formatMonthDay(first.at)}は${first.white}%、${formatMonthDay(last.at)}は${last.white}%`}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerUp={(e) => e.pointerType !== 'mouse' && setPicked(null)}
        onPointerLeave={() => setPicked(null)}
        onPointerCancel={() => setPicked(null)}
      >
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line className="ease-grid" x1={LEFT} x2={W - RIGHT} y1={yOf(v)} y2={yOf(v)} />
            <text x={LEFT - 7} y={yOf(v) + 3} textAnchor="end">
              {v}%
            </text>
          </g>
        ))}
        {points.length > 1 ? (
          <>
            <text x={LEFT} y={H - 5}>
              {label(first.at)}
            </text>
            <text x={W - RIGHT} y={H - 5} textAnchor="end">
              {label(last.at)}
            </text>
          </>
        ) : (
          <text x={first.x} y={H - 5} textAnchor="middle">
            {formatMonthDay(first.at)}
          </text>
        )}
        {picked !== null && <line className="ease-cross" x1={current.x} x2={current.x} y1={TOP} y2={H - BOTTOM} />}
        <polyline className="ease-line" points={points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} />
        {points.length <= MAX_DOTS && points.map((p, i) => <circle key={i} className="ease-dot" cx={p.x} cy={p.y} r="2.2" />)}
        <circle className="ease-dot ease-dot--current" cx={current.x} cy={current.y} r="4" />
      </svg>
    </section>
  );
}

function yOf(white: number) {
  return TOP + (1 - white / 100) * (H - TOP - BOTTOM);
}
