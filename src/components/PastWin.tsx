import type { WinRecord } from '../types';
import { daysAgo } from '../format';
import { FishIcon } from './FishIcon';

/** アプリを開いたときに、過去の「できたこと」を1つだけ見せる */
export function PastWin({ win, onClose }: { win: WinRecord; onClose: () => void }) {
  const days = daysAgo(win.createdAt);
  return (
    <div className="past-win">
      <span className="past-win__icon">
        <FishIcon size={30} />
      </span>
      <h2 className="reflection-title">
        <span className="nowrap">{days === 1 ? '昨日' : `${days}日前`}の</span>
        <wbr />
        <span className="nowrap">あなたのできたこと</span>
      </h2>
      <p className="past-win__text">{win.text}</p>
      <button className="text-btn" onClick={onClose}>
        閉じる
      </button>
    </div>
  );
}
