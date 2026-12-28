import { useRef, useState, type ReactNode } from 'react';
import { CreatureIcon } from './CreatureIcon';
import { FishIcon } from './FishIcon';

interface Props {
  leaving: boolean;
  onFinish: () => void;
}

interface Slide {
  art: ReactNode;
  title: string;
  body: string[];
  note?: string;
}

/** アジの群れの、位置・大きさ・濃さ */
const FISH = [
  [84, 14, 34, 0.55],
  [142, 32, 42, 0.8],
  [22, 48, 40, 0.7],
  [82, 66, 52, 1],
  [160, 84, 46, 0.9],
  [30, 106, 42, 0.8],
  [108, 128, 36, 0.6],
] as const;

const SLIDES: Slide[] = [
  {
    art: (
      <div className="intro-art intro-art--many">
        <CreatureIcon kind="white" shape="clione" size={88} seed="intro-1" />
        <CreatureIcon kind="white" shape="jellyfish" size={88} seed="intro-2" />
        <CreatureIcon kind="black" shape="octopus" size={88} seed="intro-3" />
        <CreatureIcon kind="black" shape="starfish" size={88} seed="intro-4" />
      </div>
    ),
    title: '心に住む、いきものたち',
    body: [
      '白のいきものは、あなたの生きやすさを支えるもの。',
      '黒のいきものは、生きづらさにつながるもの。',
      'どちらも、あなたの大切な一部です。',
    ],
  },
  {
    art: (
      <div className="intro-art intro-art--line">
        <CreatureIcon kind="white" shape="clione" size={84} seed="intro-lw" />
        <span className="intro-line" />
        <CreatureIcon kind="black" shape="clione" size={84} seed="intro-lb" />
      </div>
    ),
    title: '今の気持ちを、海に映す',
    body: ['海にふれて、光る線を上下に動かすと、', '今の生きやすさを表せます。'],
  },
  {
    art: (
      <div className="intro-art intro-art--close">
        <CreatureIcon kind="black" shape="clione" size={128} seed="intro-cb" />
        <CreatureIcon kind="white" shape="clione" size={128} seed="intro-cw" />
      </div>
    ),
    title: 'つらいときは、力を借りる',
    body: ['黒のいきものに、白のいきものをそっと近づけてみましょう。', '消そうとしなくて、大丈夫です。'],
  },
  {
    art: (
      <div className="intro-art intro-art--fish">
        {FISH.map(([x, y, size, alpha], i) => (
          <span key={i} style={{ left: x, top: y, opacity: alpha, animationDelay: `${-i * 1.3}s` }}>
            <FishIcon size={size} />
          </span>
        ))}
      </div>
    ),
    title: 'できたことが、アジになる',
    body: ['小さなできたことを1つ書くと、海にアジが1匹増えます。', '歩みと気持ちの移り変わりは、日記で振り返れます。'],
  },
  {
    art: (
      <div className="intro-art intro-art--guide">
        <CreatureIcon kind="white" shape="turtle" size={176} seed="intro-t" />
      </div>
    ),
    title: '旅の案内は、長老の亀に',
    body: ['光をまとった亀にふれると、', 'ほかの海や、海の秘密へ連れていってくれます。'],
    note: 'このアプリは医療の代わりではなく、セルフケアを補助するものです。',
  },
];

const LAST = SLIDES.length;
const SWIPE_PX = 48;
/** 連打で読む前に次へ進まないようにする間隔 */
const GUARD_MS = 400;

/** 初めて開いたときと、設定の「オープニング」を選んだときに表示する、タイトルと5枚の案内 */
export function Intro({ leaving, onFinish }: Props) {
  const [step, setStep] = useState(0); // 0 はタイトル、1〜5 はスライド
  const changedAt = useRef(0);
  const downX = useRef<number | null>(null);
  const swiped = useRef(false);

  const go = (delta: 1 | -1) => {
    const now = performance.now();
    if (leaving || now - changedAt.current < GUARD_MS) return;
    const next = step + delta;
    if (next < 0) return;
    changedAt.current = now;
    if (next > LAST) onFinish();
    else setStep(next);
  };

  const slide = step > 0 ? SLIDES[step - 1] : null;

  return (
    <div
      className={`intro ${leaving ? 'is-leaving' : ''}`}
      onPointerDown={(e) => {
        downX.current = e.clientX;
        swiped.current = false;
      }}
      onPointerUp={(e) => {
        const dx = downX.current === null ? 0 : e.clientX - downX.current;
        downX.current = null;
        if (Math.abs(dx) < SWIPE_PX) return;
        swiped.current = true;
        go(dx < 0 ? 1 : -1);
      }}
      onPointerCancel={() => (downX.current = null)}
      onClick={() => {
        // スワイプの直後に届くクリックは無視する
        if (swiped.current) swiped.current = false;
        else go(1);
      }}
    >
      <div className="intro-body" key={step} aria-live="polite">
        {slide ? (
          <>
            {slide.art}
            <h2 className="intro-heading">{slide.title}</h2>
            <div className="intro-text">
              {slide.body.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            {slide.note && <p className="intro-note">{slide.note}</p>}
          </>
        ) : (
          <>
            <h1 className="intro-title">心の海</h1>
            <div className="intro-text">
              <p>心の中を、ひとつの海に見立てて。</p>
              <p>今の気持ちを静かに眺める、セルフケアのアプリです。</p>
            </div>
          </>
        )}
      </div>

      <div className="intro-foot">
        <div className={`intro-dots ${slide ? 'is-visible' : ''}`} aria-hidden="true">
          {SLIDES.map((s, i) => (
            <span key={s.title} className={i === step - 1 ? 'is-active' : ''} />
          ))}
        </div>
        <button className="intro-next">{step === LAST ? '海に入る' : step === 0 ? 'タップして進む' : '次へ'}</button>
      </div>
    </div>
  );
}
