export type NextChoice = 'white' | 'black' | 'rest' | 'adjust';

interface Props {
  onChoose: (choice: NextChoice) => void;
}

/** 割合を受け止めたあと、これからどうしたいかをたずねる */
export function NextStep({ onChoose }: Props) {
  return (
    <div className="reflection">
      <h2 className="reflection-title">いま、どうしたいですか</h2>
      <p className="reflection-note">何もしない、も大切な選択です。</p>
      <div className="reflection-options">
        <button className="option-btn" onClick={() => onChoose('white')}>
          生きやすさを増やしたい
        </button>
        <button className="option-btn" onClick={() => onChoose('black')}>
          生きづらさを軽くしたい
        </button>
        <button className="option-btn" onClick={() => onChoose('rest')}>
          今は何もしなくていい
        </button>
      </div>
      <button className="text-btn" onClick={() => onChoose('adjust')}>
        割合を選び直す
      </button>
    </div>
  );
}
