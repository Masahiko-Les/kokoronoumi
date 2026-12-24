import { useRef } from 'react';
import { whiteFromY, type Insets } from '../ocean/layout';

interface Props {
  visible: boolean;
  white: number;
  lineY: number;
  height: number;
  insets: Insets;
  onChange: (white: number) => void;
  onCommit: (white: number, changed: boolean) => void;
  /** 割合が決まり、受け止める言葉を見せている間 */
  confirmed: boolean;
  onGrab: () => void;
  onConfirm: () => void;
}

/**
 * 境界線の上下の割合表示と、境界線を直接ドラッグするための操作領域。
 * 境界線そのものの発光は Canvas 側で描画している。
 */
export function StateOverlay({
  visible,
  white,
  lineY,
  height,
  insets,
  onChange,
  onCommit,
  confirmed,
  onGrab,
  onConfirm,
}: Props) {
  const drag = useRef<{ id: number; offset: number; start: number; last: number } | null>(null);
  const black = 100 - white;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!visible) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    onGrab();
    drag.current = { id: e.pointerId, offset: e.clientY - lineY, start: white, last: white };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    e.preventDefault();
    const v = whiteFromY(height, insets, e.clientY - d.offset);
    if (v !== d.last) {
      d.last = v;
      onChange(v);
    }
  };

  const end = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    onCommit(d.last, d.last !== d.start);
    if (e.type === 'pointerup') onConfirm();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onConfirm();
      return;
    }
    const step = e.shiftKey ? 10 : 1;
    let v = white;
    if (e.key === 'ArrowDown') v = Math.min(100, white + step);
    else if (e.key === 'ArrowUp') v = Math.max(0, white - step);
    else return;
    e.preventDefault();
    onGrab();
    onChange(v);
    onCommit(v, v !== white);
  };

  return (
    <div className={`state-overlay ${visible ? 'is-visible' : ''}`} aria-hidden={!visible}>
      <div className="ratio-label ratio-label--white" style={{ top: lineY }}>
        <span className="ratio-caption">生きやすさ</span>
        <span className="ratio-number">
          {white}
          <small>%</small>
        </span>
      </div>
      <div className="ratio-label ratio-label--black" style={{ top: lineY }}>
        <span className="ratio-caption">生きづらさ</span>
        <span className="ratio-number">
          {black}
          <small>%</small>
        </span>
      </div>

      <div
        className="boundary-hit"
        style={{ top: lineY }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
        role="slider"
        aria-orientation="vertical"
        aria-label="生きやすさと生きづらさの境界線"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={white}
        aria-valuetext={`生きやすさ ${white}%、生きづらさ ${black}%`}
        tabIndex={visible ? 0 : -1}
        onKeyDown={onKeyDown}
      >
        <div className="boundary-handle">
          <span className="boundary-handle__core" />
        </div>
      </div>

      <p className="state-message" key={confirmed ? 'confirmed' : 'prompt'} role="status">
        {confirmed ? (
          `あなたの今の生きやすさは${white}%ですね`
        ) : (
          <>
            <span className="nowrap">あなたの今の生きやすさを</span>
            <wbr />
            <span className="nowrap">表してみてください</span>
          </>
        )}
      </p>
    </div>
  );
}
