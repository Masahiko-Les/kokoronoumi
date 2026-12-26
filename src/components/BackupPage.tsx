import { useRef, useState } from 'react';
import { downloadBackup, parseBackup, type Backup } from '../backup';
import { formatDateTime } from '../format';
import type { AppData } from '../types';

interface Props {
  data: AppData;
  /** 端末に保存できたら true */
  onRestore: (data: AppData) => boolean;
}

export function BackupPage({ data, onRestore }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Backup | null>(null);
  const [error, setError] = useState<string | null>(null);

  const read = async (file: File) => {
    setPicked(null);
    setError(null);
    try {
      const backup = parseBackup(await file.text());
      if (backup) setPicked(backup);
      else setError('このファイルは読み込めませんでした。「心の海」で保存したバックアップを選んでください。');
    } catch {
      setError('ファイルを開けませんでした。もう一度選んでみてください。');
    }
  };

  const d = picked?.data;

  return (
    <>
      <section className="danger-item">
        <h2 className="section-title">バックアップを保存</h2>
        <p>いきもの、日記、できたこと、これまでの記録を、1つのファイル（JSON形式）に保存します。</p>
        <p>書いた内容がそのまま入るので、人に見られない場所に置いてください。</p>
        <button className="ghost-btn" onClick={() => downloadBackup(data)}>
          ファイルに保存する
        </button>
      </section>

      <section className="danger-item">
        <h2 className="section-title">バックアップから戻す</h2>
        <p>保存しておいたファイルを選ぶと、そのときの内容に戻せます。</p>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="バックアップのファイル"
          onChange={(e) => {
            const file = e.target.files?.[0];
            // 同じファイルをもう一度選べるようにする
            e.target.value = '';
            if (file) void read(file);
          }}
        />
        {picked && d ? (
          <>
            <p className="backup-summary">
              {formatDateTime(picked.exportedAt)} のバックアップ
              <br />
              いきもの {d.creatures.length}・日記 {d.diary.length}・できたこと {d.wins.length}
            </p>
            <p className="field-error">今の内容は、このバックアップに置き換わります。</p>
            <div className="entry-actions">
              <button
                className="ghost-btn ghost-btn--danger"
                onClick={() => {
                  setPicked(null);
                  if (!onRestore(d)) setError('端末の空きが足りず、戻せませんでした。今の内容はそのまま残っています。');
                }}
              >
                この内容に戻す
              </button>
              <button className="ghost-btn" onClick={() => setPicked(null)}>
                やめる
              </button>
            </div>
          </>
        ) : (
          <button className="ghost-btn" onClick={() => input.current?.click()}>
            ファイルを選ぶ
          </button>
        )}
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </section>
    </>
  );
}
