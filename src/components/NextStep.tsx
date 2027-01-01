export type NextChoice = 'white' | 'black' | 'diary' | 'rest';

interface Props {
  onChoose: (choice: NextChoice) => void;
}

/** 割合を受け止めたあと、これからどうしたいかをたずねる */
export function NextStep({ onChoose }: Props) {
  return (
    <div className="reflection next-step">
      <h2 className="reflection-title">いま、どうしたいですか</h2>
      <div className="reflection-options">
        <button className="option-btn" onClick={() => onChoose('white')}>
          生きやすさを増やしたい
        </button>
        <button className="option-btn" onClick={() => onChoose('black')}>
          生きづらさを軽くしたい
        </button>
        <button className="option-btn" onClick={() => onChoose('diary')}>
          今の気持ちを日記に書く
        </button>
        <button className="option-btn" onClick={() => onChoose('rest')}>
          今は何もしなくていい
        </button>
      </div>
    </div>
  );
}
