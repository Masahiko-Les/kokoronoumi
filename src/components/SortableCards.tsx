import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Creature } from '../types';
import { shortName } from '../format';
import { CreatureIcon } from './CreatureIcon';

interface Props {
  list: Creature[];
  selectedBlackId: string | null;
  /** 並び替えモードかどうか */
  sorting: boolean;
  onStartSorting: () => void;
  onReorder: (ids: string[]) => void;
  onToggleStar: (c: Creature) => void;
  onSelect: (c: Creature) => void;
}

const HOLD_MS = 450;
/** 長押しと見なす前に、これより動いたらスクロールと判断する(px) */
const HOLD_SLOP = 8;
const SETTLE_MS = 200;
/** 画面の端に近づいたら、一覧を自動で送る範囲(px) */
const EDGE = 64;

interface Slot {
  top: number;
  height: number;
}

interface Drag {
  id: string;
  from: number;
  to: number;
  /** 動かせる範囲。スターつきと、それ以外は混ざらない */
  range: [number, number];
  offset: number;
  slots: Slot[];
  /** 指を離したあと、決まった位置へ滑り込んでいる間 */
  settling: boolean;
}

interface Gesture {
  pointerId: number;
  startY: number;
  y: number;
  startScroll: number;
  drag: Drag;
}

/** 指の位置から、どこに入るかを決める */
function targetIndex(d: Drag): number {
  const self = d.slots[d.from];
  const center = self.top + self.height / 2 + d.offset;
  let to = 0;
  d.slots.forEach((s, i) => {
    // 端まで運んだときに確実に入るよう、少しだけ余裕を持たせる
    if (i !== d.from && s.top + s.height / 2 < center + (i > d.from ? 1 : -1)) to++;
  });
  return Math.min(d.range[1], Math.max(d.range[0], to));
}

/** 決まった位置まで動かす量 */
function restOffset(d: Drag): number {
  const self = d.slots[d.from];
  const goal = d.slots[d.to];
  return d.to > d.from ? goal.top + goal.height - self.height - self.top : goal.top - self.top;
}

function moved(ids: string[], from: number, to: number): string[] {
  const next = [...ids];
  const [id] = next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
}

/** いきものの一覧。長押しすると並び替えモードになり、そのまま上下に動かせる */
export function SortableCards({ list, selectedBlackId, sorting, onStartSorting, onReorder, onToggleStar, onSelect }: Props) {
  const ulRef = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const cleanup = useRef<(() => void) | null>(null);

  useEffect(() => {
    // 動かしている間だけ、画面のスクロールを止める(iOS では passive でない touchmove が必要)
    const ul = ulRef.current;
    const onTouchMove = (e: TouchEvent) => {
      if (gesture.current && e.cancelable) e.preventDefault();
    };
    ul?.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      ul?.removeEventListener('touchmove', onTouchMove);
      cleanup.current?.();
    };
  }, []);

  // スターをつけ外ししたとき、カードが元の場所から新しい場所へ滑るように動く
  const before = useRef<Map<string, number> | null>(null);
  const cards = () => [...(ulRef.current?.children ?? [])] as HTMLElement[];
  const toggleStar = (c: Creature) => {
    before.current = new Map(cards().map((li, i) => [list[i].id, li.offsetTop]));
    onToggleStar(c);
  };
  useLayoutEffect(() => {
    const tops = before.current;
    before.current = null;
    if (!tops || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cards().forEach((li, i) => {
      const dy = (tops.get(list[i].id) ?? li.offsetTop) - li.offsetTop;
      if (dy) li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' });
    });
  }, [list]);

  const starCount = list.filter((c) => c.starred).length;
  const rangeOf = (i: number): [number, number] => (i < starCount ? [0, starCount - 1] : [starCount, list.length - 1]);

  const press = (e: React.PointerEvent, index: number, immediate: boolean) => {
    if (!e.isPrimary || e.button !== 0 || cleanup.current) return;
    const { pointerId } = e;
    const startX = e.clientX;
    const startY = e.clientY;
    const ul = ulRef.current;
    const scroller = ul?.closest<HTMLElement>('.panel-scroll');
    if (!ul || !scroller) return;
    const ids = list.map((c) => c.id);
    let y = startY;
    let hold = 0;
    let raf = 0;
    let settle = 0;

    const refresh = (g: Gesture) => {
      // 一覧の外まで引っぱると、何もない所へ画面が送られ続けるので、一覧の中にとどめる
      const { slots, from, range } = g.drag;
      const last = slots[range[1]];
      const min = slots[range[0]].top - slots[from].top;
      const max = last.top + last.height - slots[from].top - slots[from].height;
      const raw = g.y - g.startY + scroller.scrollTop - g.startScroll;
      const offset = Math.min(max, Math.max(min, raw));
      const next = { ...g.drag, offset };
      next.to = targetIndex(next);
      g.drag = next;
      setDrag(next);
    };
    const autoScroll = () => {
      const g = gesture.current;
      if (!g) return;
      const r = scroller.getBoundingClientRect();
      const up = r.top + EDGE - g.y;
      const down = g.y - (r.bottom - EDGE);
      const speed = up > 0 ? -Math.min(up, EDGE) : down > 0 ? Math.min(down, EDGE) : 0;
      if (speed) {
        const before = scroller.scrollTop;
        scroller.scrollTop += speed * 0.12;
        if (scroller.scrollTop !== before) refresh(g);
      }
      raf = requestAnimationFrame(autoScroll);
    };
    const lift = () => {
      const slots = [...ul.children].map((li) => ({
        top: (li as HTMLElement).offsetTop,
        height: (li as HTMLElement).offsetHeight,
      }));
      const g: Gesture = {
        pointerId,
        startY: y,
        y,
        startScroll: scroller.scrollTop,
        drag: { id: ids[index], from: index, to: index, range: rangeOf(index), offset: 0, slots, settling: false },
      };
      gesture.current = g;
      setDrag(g.drag);
      onStartSorting();
      raf = requestAnimationFrame(autoScroll);
    };

    const stop = () => {
      window.clearTimeout(hold);
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      y = ev.clientY;
      const g = gesture.current;
      if (g) {
        g.y = y;
        refresh(g);
      } else if (Math.hypot(ev.clientX - startX, y - startY) > HOLD_SLOP) {
        stop();
        cleanup.current = null;
      }
    };
    const onEnd = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      stop();
      const g = gesture.current;
      gesture.current = null;
      if (!g) {
        cleanup.current = null;
        return;
      }
      const d = g.drag;
      setDrag({ ...d, offset: restOffset(d), settling: true });
      settle = window.setTimeout(() => {
        cleanup.current = null;
        setDrag(null);
        if (d.to !== d.from) onReorder(moved(ids, d.from, d.to));
      }, SETTLE_MS);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    cleanup.current = () => {
      stop();
      window.clearTimeout(settle);
      gesture.current = null;
      cleanup.current = null;
    };
    if (immediate) lift();
    else hold = window.setTimeout(lift, HOLD_MS);
  };

  const shift = (i: number): number => {
    if (!drag) return 0;
    if (i === drag.from) return drag.offset;
    const step = drag.slots[drag.from].height + 10;
    if (i > drag.from && i <= drag.to) return -step;
    if (i < drag.from && i >= drag.to) return step;
    return 0;
  };

  const nudge = (e: React.KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1;
    const [first, last] = rangeOf(i);
    if (to < first || to > last) return;
    e.preventDefault();
    onReorder(moved(list.map((c) => c.id), i, to));
  };

  return (
    <ul
      ref={ulRef}
      className={`card-list ${sorting ? 'is-sorting' : ''} ${drag ? 'is-dragging' : ''}`}
      onContextMenu={(e) => e.preventDefault()}
    >
      {list.map((c, i) => (
        <li
          key={c.id}
          className={drag?.id === c.id ? `is-lifted ${drag.settling ? 'is-settling' : ''}` : ''}
          style={drag ? { transform: `translateY(${shift(i)}px)` } : undefined}
        >
          <button
            className={`creature-card creature-card--${c.kind} ${c.id === selectedBlackId ? 'is-selected' : ''}`}
            onPointerDown={(e) => press(e, i, false)}
            onClick={() => {
              if (!sorting) onSelect(c);
            }}
          >
            <CreatureIcon kind={c.kind} shape={c.shape} size={52} seed={c.id} />
            <span className="creature-card__name">{c.name}</span>
            {!sorting && <ChevronIcon />}
          </button>
          <button
            className={`star-btn ${c.starred ? 'is-on' : ''}`}
            aria-pressed={!!c.starred}
            aria-label={`「${shortName(c.name)}」にスターをつける`}
            onPointerDown={(e) => press(e, i, false)}
            onClick={() => {
              if (!sorting) toggleStar(c);
            }}
          >
            <StarIcon />
          </button>
          {sorting && (
            <button
              className="grip"
              aria-label={`「${shortName(c.name)}」を動かす（上下の矢印キーでも動かせます）`}
              onPointerDown={(e) => press(e, i, true)}
              onKeyDown={(e) => nudge(e, i)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 9h14M5 15h14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function StarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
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
