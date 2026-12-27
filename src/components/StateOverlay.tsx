import { useRef, useState } from 'react';
import { whiteFromY, type Insets } from '../ocean/layout';
import { toTens } from '../format';

interface Props {
  visible: boolean;
  white: number;
  lineY: number;
  height: number;
  insets: Insets;
  onChange: (white: number) => void;
  /** 割合が決まり、受け止める言葉を見せている間 */
  confirmed: boolean;
  /** どうしたいかをたずねる画面が開いている間 */
  choosing: boolean;
  onGrab: () => void;
  onConfirm: (white: number) => void;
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
  confirmed,
  choosing,
  onGrab,
  onConfirm,
}: Props) {
  const drag = useRef<{ id: number; offset: number; last: number } | null>(null);
  const [grabbed, setGrabbed] = useState(false);
  const shown = toTens(white);
  const black = 100 - shown;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!visible) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    onGrab();
    setGrabbed(true);
    drag.current = { id: e.pointerId, offset: e.clientY - lineY, last: white };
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
    setGrabbed(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    if (e.type === 'pointerup') onConfirm(d.last);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onConfirm(white);
      return;
    }
    let v = white;
    if (e.key === 'ArrowDown') v = Math.min(100, shown + 10);
    else if (e.key === 'ArrowUp') v = Math.max(0, shown - 10);
    else return;
    e.preventDefault();
    onGrab();
    onChange(v);
  };

  return (
    <div
      className={`state-overlay ${visible ? 'is-visible' : ''} ${grabbed ? 'is-grabbed' : ''} ${confirmed ? 'is-confirmed' : ''} ${choosing ? 'is-choosing' : ''}`}
      aria-hidden={!visible}
    >
      <div className="touch-glow" style={{ top: lineY }} aria-hidden="true" />
      {confirmed && (
        <div className="release-light" aria-hidden="true">
          <div className="release-light__wash" />
          <div className="release-light__bloom" style={{ top: lineY }} />
          <div className="release-light__ring" style={{ top: lineY }} />
          <div className="release-light__ring release-light__ring--late" style={{ top: lineY }} />
        </div>
      )}
      <div className="ratio-label ratio-label--white" style={{ top: lineY }}>
        <span className="ratio-caption">生きやすさ</span>
        <span className="ratio-number">
          {shown}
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
        aria-valuenow={shown}
        aria-valuetext={`生きやすさ ${shown}%、生きづらさ ${black}%`}
        tabIndex={visible ? 0 : -1}
        onKeyDown={onKeyDown}
      >
        <div className="boundary-handle">
          <span className="boundary-handle__core" />
        </div>
      </div>

      <p className="state-message" role="status">
        <span className="state-message__text" key={confirmed ? 'confirmed' : 'prompt'}>
          {confirmed ? `あなたの今の生きやすさは\n${shown}%ですね` : 'あなたの今の生きやすさを\n表してみてください'}
        </span>
      </p>
    </div>
  );
}
