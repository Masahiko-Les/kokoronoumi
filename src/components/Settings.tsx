import { useState } from 'react';
import type { AppData, SmallAction } from '../types';
import { ActionsPage } from './ActionsPage';
import { BackupPage } from './BackupPage';
import { BackIcon } from './CreatureList';
import { ChevronIcon } from './SortableCards';
import { SupportPage } from './Support';

type Page = 'howto' | 'actions' | 'support' | 'about' | 'privacy' | 'backup' | 'data';

interface Props {
  data: AppData;
  /** 初めて開いたときの案内を、もう一度見る */
  onOpening: () => void;
  onActions: (actions: SmallAction[]) => void;
  onRestore: (data: AppData) => boolean;
  onClearRecords: () => void;
  onResetAll: () => void;
}

const PAGES: { id: Page | 'opening'; label: string }[] = [
  { id: 'opening', label: 'オープニング' },
  { id: 'howto', label: '使い方' },
  { id: 'actions', label: 'やる気が出ないとき' },
  { id: 'support', label: '相談できるところ' },
  { id: 'about', label: 'このアプリについて' },
  { id: 'privacy', label: 'プライバシーポリシー' },
  { id: 'backup', label: 'データのバックアップ' },
  { id: 'data', label: 'データの削除' },
];

export function Settings({ data, onOpening, onActions, onRestore, onClearRecords, onResetAll }: Props) {
  const [page, setPage] = useState<Page | null>(null);

  if (!page) {
    return (
      <main className="screen">
        <div className="screen-scroll">
          <h1 className="screen-title">設定</h1>
          <ul className="settings-list">
            {PAGES.map((p) => (
              <li key={p.id}>
                <button onClick={() => (p.id === 'opening' ? onOpening() : setPage(p.id))}>
                  {p.label}
                  <ChevronIcon />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </main>
    );
  }

  return (
    <main className="screen" key={page}>
      <div className="screen-scroll">
        <div className="screen-head">
          <button className="icon-btn" onClick={() => setPage(null)} aria-label="設定に戻る">
            <BackIcon />
          </button>
          <h1 className="screen-title">{PAGES.find((p) => p.id === page)?.label}</h1>
          <span className="icon-btn icon-btn--spacer" />
        </div>
        <div className="prose">
          {page === 'howto' && <HowTo />}
          {page === 'actions' && <ActionsPage actions={data.actions} onChange={onActions} />}
          {page === 'support' && <SupportPage />}
          {page === 'about' && <About />}
          {page === 'privacy' && <Privacy />}
          {page === 'backup' && <BackupPage data={data} onRestore={onRestore} />}
          {page === 'data' && <DataPage onClearRecords={onClearRecords} onResetAll={onResetAll} />}
        </div>
      </div>
    </main>
  );
}

function HowTo() {
  return (
    <>
      <h2 className="section-title">心の海</h2>
      <ul className="howto">
        <li>海にふれると、白のいきものは上に、黒のいきものは下に集まります。</li>
        <li>光る境界線を上下に動かして、今の生きやすさを表してみてください。指を離すと海が明るくなり、日記の「記録」に残ります。</li>
        <li>そのあと、生きやすさを増やしたいか、生きづらさを軽くしたいか、今の気持ちを日記に書くか、今は何もしないかを選べます。選んだものに合わせて、いきものの一覧、日記、海へ移ります。</li>
        <li>白い領域・黒い領域にふれても、それぞれのいきものの一覧が開きます。いきものの登録や編集もここでできます。</li>
        <li>一覧のいきものを長押しすると、上下に動かして並び替えられます。</li>
        <li>一覧でいきものの絵にふれると、スターがつきます。スターをつけた大事なものは、いつも上に並びます。</li>
        <li>海に出るのは、白と黒それぞれ10匹までです。増えると少しずつ入れ替わりますが、一覧の上から3匹ずつは、いつも海にいます。</li>
        <li>白のいきものを選んで「このいきものの力を借りる」を押すと、気持ちの変化が日記の「記録」に残り、海に戻ります。すぐにできないことは「やってみてから答える」を選ぶと、あとで海の左下か日記の「記録」から記録できます。</li>
        <li>黒のいきものを選び、白のいきものをそっと近づけることができます。気持ちの変化は、「やってみてから答える」を選ぶと、あとで海の左下か日記の「記録」から記録できます。</li>
        <li>黒のいきものには、それが大きくなったときの自分へ、メッセージを書き残せます。</li>
        <li>右下の魚のボタンから、日々の小さなできたことを書くと、海にアジが1匹増えます。書いたことは日記の「記録」に並び、できたことを書く画面のいちばん下の文字を押すか、このボタンやアジの群れを長押しすると、できたことだけを見られます。アプリを開いたときには、昨日までのできたことを1つ、思い出せるように表示します。</li>
        <li>あたたかい光をまとった亀にふれると、何をしたいかを聞いてくれます。「やる気が出ないとき」を選ぶと、小さな行動をすすめてくれます。チェックをつけると、できたこととして残り、アジが1匹増えます。行動は「設定」で変えられます。「アプリの使い方を知りたい」を選ぶと、使い方を6枚で教えてくれます。「海の秘密を知りたい」を選ぶと、場所を変えながら、心のはたらきを1つずつ話してくれます。</li>
        <li>「ほかの海を一緒に見てみる」を選ぶと、遠くの海へ連れていってくれます。海は6つあり、行き先は亀におまかせです。そこにいる白のいきものから、気に入ったものを自分の海に迎えられます。だれかの海ではなく、試せることを集めた場所です。</li>
        <li>海にはときどき、大きなクジラが通ります。長押しすると、一緒に広い海を泳ぎ、水面で太陽を見て帰ってきます。何も書かず、記録も残りません。</li>
        <li>右上の小さな波のボタンで、自由に泳ぐ海に戻ります。</li>
      </ul>
      <h2 className="section-title">日記</h2>
      <ul className="howto">
        <li>上の「日記」と「記録」で、書く場所と振り返る場所を切り替えられます。</li>
        <li>「記録」のいちばん上に、ここ30日の生きやすさの移り変わりと、最近少し楽になったことが並びます。グラフを押すと、横向きに大きく広がり、いきものの力を借りたときや寄り添ったとき、できたことや日記を書いたときが印で並びます。なぞるとそのときの割合が、印を押すと内容が見られます。</li>
        <li>「日記」には、思ったことを、いつでも何度でも書き記せます。</li>
        <li>「記録」には、生きづらさの割合、寄り添いや力を借りたこと、できたことが、日時とともに並びます。</li>
        <li>それぞれの右上の「…」から、編集や削除ができます。</li>
      </ul>
    </>
  );
}

function About() {
  return (
    <>
      <p>
        心の中を一つの海に見立てて、思考や言葉、感情、行動、人とのつながりを、海に住むいきものとして眺めるためのセルフケアの場所です。
      </p>
      <p>
        <strong>白のいきもの</strong>は、あなたの生きやすさに寄与するもの。
        <br />
        <strong>黒のいきもの</strong>は、生きづらさにつながっているもの。
      </p>
      <p>
        黒のいきものは悪者ではありません。不安や悲しみを消すことではなく、その存在に気づき、ほどよい距離をとり、自分なりの付き合い方を見つけることを大切にしています。
      </p>
      <p className="disclaimer">
        割合は、病気の重さや健康度を判定するものではなく、あなた自身が感じている主観的な状態です。
        このアプリは医療や心理療法の代わりではなく、セルフケアを補助するためのものです。
        つらさが続くときや、危険を感じるときは、医療機関や相談窓口など、信頼できる専門家に相談してください。「設定」の「相談できるところ」に窓口をまとめています。
      </p>
    </>
  );
}

function Privacy() {
  return (
    <>
      <h2 className="section-title">保存する情報</h2>
      <p>
        日記、できたこと、生きやすさ・生きづらさの割合、登録したいきもの、自分へのメッセージ、寄り添いの記録、いきものの力を借りた記録、やる気が出ないときの行動を、お使いの端末のブラウザの中に保存します。
      </p>
      <h2 className="section-title">外部への送信</h2>
      <p>
        これらの内容を、運営者や第三者のサーバーへ送ることはありません。黒のいきものに書かれた言葉に応じて相談先を表示することがありますが、その判定も端末の中だけで行います。会員登録はなく、広告や利用状況を分析する仕組みも使っていません。
      </p>
      <h2 className="section-title">外部のサービス</h2>
      <p>
        アプリの配信に Vercel、文字の表示に Google Fonts を利用しています。画面を開くとき、IPアドレスやブラウザの種類など、通信に必要な情報がこれらのサービスに送られることがあります。日記などの内容は含まれません。
      </p>
      <h2 className="section-title">データの管理と削除</h2>
      <p>
        保存した内容は「設定」の「データの削除」からいつでも消せます。ブラウザの履歴やサイトデータを消したとき、端末を替えたときは、内容が失われます。ブラウザの仕組みにより、長く開かないと自動で消えることもあります。「データのバックアップ」でファイルに保存しておくと、あとから戻せます。
      </p>
      <p>
        バックアップのファイルは、お使いの端末の中で作り、運営者には送られません。書いた内容がそのまま入っているので、保管する場所にご注意ください。
      </p>
      <p>
        端末のロックを解除できる人は、保存した内容を見ることができます。共用の端末ではご注意ください。
      </p>
      <h2 className="section-title">変更について</h2>
      <p>内容を変えるときは、このページでお知らせします。</p>
      <h2 className="section-title">運営者・お問い合わせ</h2>
      <p>
        運営者：ミリエル
        <br />
        メール：<a href="mailto:myriel.jp@gmail.com">myriel.jp@gmail.com</a>
      </p>
      <p className="detail-meta">2026年12月25日 制定<br />2026年12月26日 改定</p>
    </>
  );
}

function DataPage({ onClearRecords, onResetAll }: Pick<Props, 'onClearRecords' | 'onResetAll'>) {
  return (
    <>
      <DangerItem
        title="日記と記録を削除"
        body="日記、できたこと、割合の記録、寄り添いの記録、いきものの力を借りた記録をすべて消します。海のアジもいなくなります。いきものはそのまま残ります。"
        action="日記と記録を削除する"
        onConfirm={onClearRecords}
      />
      <DangerItem
        title="すべてのデータを削除"
        body="日記と記録に加えて、登録したいきものと、やる気が出ないときの行動も消し、いきもののいない最初の海に戻します。"
        action="すべて削除する"
        onConfirm={onResetAll}
      />
    </>
  );
}

function DangerItem({
  title,
  body,
  action,
  onConfirm,
}: {
  title: string;
  body: string;
  action: string;
  onConfirm: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  return (
    <section className="danger-item">
      <h2 className="section-title">{title}</h2>
      <p>{body}</p>
      {confirming ? (
        <>
          <p className="field-error">一度消すと、元に戻せません。</p>
          <div className="entry-actions">
            <button
              className="ghost-btn ghost-btn--danger"
              onClick={() => {
                setConfirming(false);
                onConfirm();
              }}
            >
              {action}
            </button>
            <button className="ghost-btn" onClick={() => setConfirming(false)}>
              やめる
            </button>
          </div>
        </>
      ) : (
        <button className="ghost-btn" onClick={() => setConfirming(true)}>
          削除に進む
        </button>
      )}
    </section>
  );
}
