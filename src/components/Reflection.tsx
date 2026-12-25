import { Fragment } from 'react';
import { FEELING_LABELS, type Feeling } from '../types';

interface Props {
  /** 振り返りの対象になったいきものの名前 */
  names: string[];
  onAnswer: (feeling: Feeling | null) => void;
}

const ORDER: Feeling[] = ['better', 'same', 'worse', 'unsure'];

export function Reflection({ names, onAnswer }: Props) {
  return (
    <div className="reflection">
      <p className="reflection-pair">
        {names.map((name, i) => (
          <Fragment key={i}>
            {i > 0 && (
              <span className="reflection-dot" aria-hidden="true">
                ·
              </span>
            )}
            <span>{name}</span>
          </Fragment>
        ))}
      </p>
      <h2 className="reflection-title">気持ちに、変化はありましたか</h2>
      <p className="reflection-note">どの答えも、そのままで大丈夫です。</p>
      <div className="reflection-options">
        {ORDER.map((f) => (
          <button key={f} className="option-btn" onClick={() => onAnswer(f)}>
            {FEELING_LABELS[f]}
          </button>
        ))}
      </div>
      <button className="text-btn" onClick={() => onAnswer(null)}>
        記録せずに戻る
      </button>
    </div>
  );
}
