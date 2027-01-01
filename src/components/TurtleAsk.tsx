import { useState } from 'react';
import { LESSONS } from '../data/lessons';
import type { SmallAction } from '../types';
import { ActionSteps } from './ActionSteps';
import { CreatureIcon } from './CreatureIcon';

export type TurtleChoice = 'seas' | 'secrets';

interface Props {
  actions: SmallAction[];
  onDone: (text: string) => string;
  onUndo: (winId: string) => void;
  onChoose: (choice: TurtleChoice) => void;
  onClose: () => void;
}

/** 亀にふれると、何をしたいかを聞いてくる。小さな行動と使い方は、旅に出ずにその場で教えてくれる */
export function TurtleAsk({ actions, onDone, onUndo, onChoose, onClose }: Props) {
  // 教えてもらっている使い方の番号。null は、何をしたいかを聞いているところ
  const [lesson, setLesson] = useState<number | null>(null);
  const [acting, setActing] = useState(false);

  if (acting) return <ActionSteps actions={actions} onDone={onDone} onUndo={onUndo} onClose={onClose} />;

  if (lesson !== null) {
    const { title, lines } = LESSONS[lesson];
    const last = lesson === LESSONS.length - 1;
    return (
      <div className="reflection next-step lesson">
        <CreatureIcon kind="white" shape="turtle" size={84} seed="turtle" />
        <div className="lesson__body" key={lesson} aria-live="polite">
          <p className="lesson__count">
            使い方　{lesson + 1} / {LESSONS.length}
          </p>
          <h2 className="reflection-title">{title}</h2>
          {lines.map((line) => (
            <p key={line} className="lesson__line">
              {line}
            </p>
          ))}
        </div>
        <button className="primary-btn" onClick={() => (last ? onClose() : setLesson(lesson + 1))}>
          {last ? '海に戻る' : '次へ'}
        </button>
        <button className="text-btn" onClick={() => setLesson(lesson ? lesson - 1 : null)}>
          前に戻る
        </button>
      </div>
    );
  }

  return (
    <div className="reflection next-step">
      <CreatureIcon kind="white" shape="turtle" size={84} seed="turtle" />
      <h2 className="reflection-title">何をしましょうか</h2>
      <div className="reflection-options">
        <button className="option-btn" onClick={() => onChoose('seas')}>
          ほかの海を一緒に見てみる
        </button>
        <button className="option-btn" onClick={() => onChoose('secrets')}>
          海の秘密を知りたい
        </button>
        <button className="option-btn" onClick={() => setActing(true)}>
          やる気が出ないとき
        </button>
        <button className="option-btn" onClick={() => setLesson(0)}>
          アプリの使い方を知りたい
        </button>
      </div>
    </div>
  );
}
