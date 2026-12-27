import { AutoTextarea } from './AutoTextarea';

interface Props {
  /** これまでに書いた「できたこと」の数 */
  count: number;
  text: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
  /** これまでの「できたこと」の一覧を開く */
  onOpenList: () => void;
}

/** 日々の小さなできたことを書く。1つ書くと、海にアジが1匹増える */
export function WinForm({ count, text, onChange, onSubmit, onOpenList }: Props) {
  return (
    <form
      className="win-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onSubmit();
      }}
    >
      <label className="reflection-title" htmlFor="win-text">
        今日、できたことは？
      </label>
      <AutoTextarea
        id="win-text"
        rows={2}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder="お風呂に入れた"
      />
      <button type="submit" className="primary-btn" disabled={!text.trim()}>
        海に放す
      </button>
      {count > 0 && (
        <button type="button" className="text-btn win-count" onClick={onOpenList}>
          いま、{count}匹のアジが泳いでいます
        </button>
      )}
    </form>
  );
}
