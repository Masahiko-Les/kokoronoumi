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
          <span key={i}>{name}</span>
        ))}
      </p>
      <h2 className="reflection-title reflection-title--ask">
        <span className="nowrap">気持ちに</span>
        <wbr />
        <span className="nowrap">変化はありましたか</span>
      </h2>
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
