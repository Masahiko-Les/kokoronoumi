interface Props {
  leaving: boolean;
  onStart: () => void;
}

/** 起動時のタイトル画面。ボタン以外の場所をタップしても始められる */
export function TitleScreen({ leaving, onStart }: Props) {
  return (
    <div className={`title-screen ${leaving ? 'is-leaving' : ''}`} onClick={onStart}>
      <h1 className="title-screen__name">心の海</h1>
      <button className="title-screen__start">タップしてはじめる</button>
    </div>
  );
}
