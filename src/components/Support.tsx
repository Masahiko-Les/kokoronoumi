import { MAIN_LINE, OFFICIAL_SNS_URL, OFFICIAL_TEL_URL, OTHER_LINES } from '../data/support';
import type { SupportLine } from '../data/support';

function Line({ line }: { line: SupportLine }) {
  return (
    <a className="support-line" href={`tel:${line.tel.replace(/-/g, '')}`}>
      <span className="support-line__name">{line.name}</span>
      <span className="support-line__tel">{line.tel}</span>
      <span className="support-line__note">{line.note}</span>
    </a>
  );
}

/** 設定の「相談できるところ」 */
export function SupportPage() {
  return (
    <>
      <p>つらい気持ちは、一人で抱えなくて大丈夫です。うまく話せなくても、名前を言わなくても相談できます。</p>
      <h2 className="section-title">電話で話す</h2>
      <div className="support-lines">
        {[MAIN_LINE, ...OTHER_LINES].map((l) => (
          <Line key={l.tel} line={l} />
        ))}
      </div>
      <h2 className="section-title">チャットやSNSで話す</h2>
      <p>
        声に出しにくいときは、文字で相談できる窓口もあります。
        <br />
        <a href={OFFICIAL_SNS_URL} target="_blank" rel="noreferrer">
          SNS相談の一覧（厚生労働省）
        </a>
      </p>
      <h2 className="section-title">命の危険を感じるとき</h2>
      <p>
        今すぐ身の安全が心配なときは、<a href="tel:119">119（救急）</a>か<a href="tel:110">110（警察）</a>
        に電話してください。近くに人がいれば、そばにいてもらってください。
      </p>
      <h2 className="section-title">ほかの窓口</h2>
      <p>
        <a href={OFFICIAL_TEL_URL} target="_blank" rel="noreferrer">
          電話相談の一覧（厚生労働省）
        </a>
      </p>
      <p className="detail-meta">
        2026年12月25日時点の情報です。番号や受付時間は変わることがあります。
      </p>
    </>
  );
}

/** 黒のいきものの詳細に、そっと添える案内 */
export function SupportNote({ onOpen }: { onOpen: () => void }) {
  return (
    <section className="support-note" aria-label="相談できるところ">
      <p>とてもつらいときは、一人で抱えずに話してみませんか。</p>
      <Line line={MAIN_LINE} />
      <button className="text-btn" onClick={onOpen}>
        ほかの相談先を見る
      </button>
    </section>
  );
}
