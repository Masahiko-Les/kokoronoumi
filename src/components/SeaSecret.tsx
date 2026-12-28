import { SECRETS } from '../data/secrets';
import { secretSpots, type Insets } from '../ocean/layout';

interface Props {
  index: number;
  /** その場所に着いている間 */
  here: boolean;
  size: { w: number; h: number };
  insets: Insets;
  onNext: () => void;
}

/** 亀が話してくれる、海の秘密。亀と黒のいきものの絵は Canvas が描く */
export function SeaSecret({ index, here, size, insets, onNext }: Props) {
  const { title, says, text, tip } = SECRETS[index];
  const { below } = secretSpots(size.w, size.h, insets, 1);
  return (
    <div className={`far-sea ${here ? 'is-here' : ''}`} aria-hidden={!here}>
      <div className="far-sea__head secret__head" aria-live="polite">
        <p>
          海の秘密　{index + 1} / {SECRETS.length}
        </p>
        <h2>{title}</h2>
      </div>
      <div className="secret" style={{ top: below }}>
        <div className="secret__body">
          <p className="secret__says">「{says}」</p>
          <p className="secret__text">{text}</p>
          <p className="secret__tip">{tip}</p>
        </div>
        <button className="primary-btn" tabIndex={here ? 0 : -1} onClick={onNext}>
          次の場所へ
        </button>
      </div>
    </div>
  );
}
