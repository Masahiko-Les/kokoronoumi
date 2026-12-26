import { FEELING_LABELS, type Feeling } from '../types';

interface Props {
  /** 振り返りの対象になったいきものの名前 */
  names: string[];
  choices: readonly Feeling[];
  /** 答えずに戻るボタンの言葉 */
  leaveLabel?: string;
  onAnswer: (feeling: Feeling | null) => void;
}

export function Reflection({ names, choices, leaveLabel = '記録せずに戻る', onAnswer }: Props) {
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
        {choices.map((f) => (
          <button key={f} className="option-btn" onClick={() => onAnswer(f)}>
            {FEELING_LABELS[f]}
          </button>
        ))}
      </div>
      <button className="text-btn" onClick={() => onAnswer(null)}>
        {leaveLabel}
      </button>
    </div>
  );
}
