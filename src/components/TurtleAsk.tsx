import { CreatureIcon } from './CreatureIcon';

export type TurtleChoice = 'seas' | 'secrets';

/** 亀にふれると、どこへ行きたいかを聞いてくる */
export function TurtleAsk({ onChoose }: { onChoose: (choice: TurtleChoice) => void }) {
  return (
    <div className="reflection next-step">
      <CreatureIcon kind="white" shape="turtle" size={84} seed="turtle" />
      <h2 className="reflection-title">どこへ行きましょうか</h2>
      <div className="reflection-options">
        <button className="option-btn" onClick={() => onChoose('seas')}>
          ほかの海を一緒に見てみる
        </button>
        <button className="option-btn" onClick={() => onChoose('secrets')}>
          海の秘密を知りたい
        </button>
      </div>
    </div>
  );
}
