import { useState } from 'react';
import { FEELING_LABELS, type CareRecord, type StateRecord } from '../types';
import { CloseIcon } from './CreatureList';
import { formatDateTime } from '../format';

interface Props {
  stateRecords: StateRecord[];
  careRecords: CareRecord[];
  onClose: () => void;
  onReset: () => void;
}

export function About({ stateRecords, careRecords, onClose, onReset }: Props) {
  const [tab, setTab] = useState<'about' | 'log'>('about');
  const [confirmReset, setConfirmReset] = useState(false);
  const states = [...stateRecords].reverse().slice(0, 50);
  const cares = [...careRecords].reverse().slice(0, 50);

  return (
    <div className="panel">
      <div className="panel-head">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'about'} className={`tab ${tab === 'about' ? 'is-active' : ''}`} onClick={() => setTab('about')}>
            この海について
          </button>
          <button role="tab" aria-selected={tab === 'log'} className={`tab ${tab === 'log' ? 'is-active' : ''}`} onClick={() => setTab('log')}>
            記録
          </button>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="海に戻る">
          <CloseIcon />
        </button>
      </div>

      <div className="panel-scroll">
        {tab === 'about' ? (
          <div className="prose">
            <p>
              心の中を一つの海に見立てて、思考や言葉、感情、行動、人とのつながりを、海に住む生物として眺めるためのセルフケアの場所です。
            </p>
            <p>
              <strong>白い生物</strong>は、あなたの生きやすさに寄与するもの。<br />
              <strong>黒い生物</strong>は、生きづらさにつながっているもの。
            </p>
            <p>
              黒い生物は悪者ではありません。不安や悲しみを消すことではなく、その存在に気づき、ほどよい距離をとり、自分なりの付き合い方を見つけることを大切にしています。
            </p>
            <h3 className="section-title">使い方</h3>
            <ul className="howto">
              <li>海にふれると、白い生物は上に、黒い生物は下に集まります。</li>
              <li>光る境界線をそのまま上下に動かして、今の感覚に近い割合にしてみてください。指を離すと、生物の一覧へゆっくり移ります。</li>
              <li>白い領域・黒い領域にふれると、それぞれの生物の一覧が開きます。</li>
              <li>黒い生物を選び、白い生物をそっと近づけることができます。</li>
              <li>右上の小さな波のボタンで、自由に泳ぐ海に戻ります。左上のボタンで、この説明と記録を開けます。</li>
            </ul>
            <p className="disclaimer">
              割合は、病気の重さや健康度を判定するものではなく、あなた自身が感じている主観的な状態です。
              このアプリは医療や心理療法の代わりではなく、セルフケアを補助するためのものです。
              つらさが続くときや、危険を感じるときは、医療機関や相談窓口など、信頼できる専門家に相談してください。
            </p>
            <div className="reset">
              {confirmReset ? (
                <>
                  <p className="field-error">生物と記録をすべて消して、最初のサンプルに戻します。</p>
                  <div className="detail-actions">
                    <button className="ghost-btn ghost-btn--danger" onClick={onReset}>初期状態に戻す</button>
                    <button className="ghost-btn" onClick={() => setConfirmReset(false)}>やめる</button>
                  </div>
                </>
              ) : (
                <button className="text-btn" onClick={() => setConfirmReset(true)}>データを初期状態に戻す</button>
              )}
            </div>
          </div>
        ) : (
          <div className="log">
            <h3 className="section-title">寄り添いの記録</h3>
            {cares.length === 0 ? (
              <p className="empty">まだ記録はありません。</p>
            ) : (
              <ul className="log-list">
                {cares.map((r) => (
                  <li key={r.id} className="log-item">
                    <span className="log-date">{formatDateTime(r.createdAt)}</span>
                    <span className="log-main">
                      {r.whiteName} → {r.blackName}
                    </span>
                    <span className="chip">{FEELING_LABELS[r.feeling]}</span>
                  </li>
                ))}
              </ul>
            )}
            <h3 className="section-title">心の状態の記録</h3>
            {states.length === 0 ? (
              <p className="empty">境界線を動かすと、ここに記録されます。</p>
            ) : (
              <ul className="log-list">
                {states.map((r) => (
                  <li key={r.id} className="log-item log-item--state">
                    <span className="log-date">{formatDateTime(r.recordedAt)}</span>
                    <span className="log-bar" aria-hidden="true">
                      <span style={{ height: `${r.white}%` }} />
                    </span>
                    <span className="log-main">
                      生きやすさ {r.white}% / 生きづらさ {100 - r.white}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
