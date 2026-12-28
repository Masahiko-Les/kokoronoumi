import type { CreatureKind, CreatureShape } from '../types';

/** 遠くの海にいる、白のいきもの */
export interface Resident {
  /** 自分の海に迎えたあと、すでに迎えたかを見分けるための印 */
  id: string;
  name: string;
  shape: CreatureShape;
  /** 省くと白 */
  kind?: CreatureKind;
  /** ことばを贈る海だけにある。ふれたときに読め、迎えると、このことばが名前になる */
  words?: string;
  /** 試し方の説明。words があるときは出典で、ないものは空 */
  hint: string;
}

export interface FarSea {
  id: string;
  name: string;
  /** 亀が海の秘密を話す場所。亀と、黒のいきものが1匹だけいる */
  secret?: boolean;
  /** 海の底にあるもの */
  floor: 'weed' | 'coral' | 'shell' | 'anemone' | 'lily' | 'column';
  /** 水面から底までの色。STOPS の位置に対応する */
  colors: string[];
  /** 底の色。奥と手前 */
  tones: [string, string];
  /**
   * 5匹。6つある居場所の最後の1つには、亀が待つ。
   * 10匹いる海では、訪れるたびに n 番目と n+5 番目のどちらかがいる
   */
  residents: Resident[];
}

/**
 * 亀が連れていってくれる、遠くの海。だれかの海ではなく、試せることや、支えになることばを集めた場所。
 * 古典のことばは、原典をもとに、このアプリのために現代の言葉にしたもの
 */
export const SEAS: FarSea[] = [
  {
    id: 'quiet',
    name: 'しずかな海',
    floor: 'weed',
    colors: ['176,206,238', '116,158,214', '72,112,182', '46,76,146', '30,50,110', '20,34,82'],
    tones: ['44,70,132', '22,38,88'],
    residents: [
      { id: 'quiet-breath', name: '息を長く吐く', shape: 'jellyfish', hint: '楽に吸って、それより少し長く吐いてみる。' },
      { id: 'quiet-five', name: '5つ数える', shape: 'starfish', hint: '目に見えるものを5つ、心の中で数えてみる。' },
      { id: 'quiet-shoulder', name: '肩の力を抜く', shape: 'octopus', hint: '肩を軽く上げて、すとんと下ろしてみる。' },
      { id: 'quiet-listen', name: '耳をすます', shape: 'seahorse', hint: '聞こえてくる音に、しばらく耳を向けてみる。' },
      { id: 'quiet-feet', name: '足の裏を感じる', shape: 'clione', hint: '床にふれている足の裏に、そっと気持ちを向けてみる。' },
    ],
  },
  {
    id: 'sunny',
    name: 'ひだまりの海',
    floor: 'coral',
    colors: ['206,152,100', '182,134,114', '116,132,152', '62,110,146', '30,74,114', '16,46,82'],
    tones: ['74,98,128', '34,58,96'],
    residents: [
      { id: 'sunny-light', name: '外の光を浴びる', shape: 'jellyfish', hint: '窓ぎわや外で、少しのあいだ光にあたってみる。' },
      { id: 'sunny-walk', name: '5分だけ歩く', shape: 'penguin', hint: '行き先は決めずに、5分だけ歩いてみる。' },
      { id: 'sunny-stretch', name: '体をのばす', shape: 'starfish', hint: '両手を上へ、気持ちいいところまでのばしてみる。' },
      { id: 'sunny-song', name: '好きな曲を聴く', shape: 'octopus', hint: '1曲だけ、ほかのことをせずに聴いてみる。' },
      { id: 'sunny-warm', name: 'あたたかいものを飲む', shape: 'seal', hint: '湯気をながめながら、ゆっくりひと口飲んでみる。' },
    ],
  },
  {
    id: 'words',
    name: 'ことばの海',
    floor: 'shell',
    colors: ['212,188,222', '162,140,202', '112,98,176', '76,68,144', '48,44,108', '30,28,78'],
    tones: ['82,72,146', '42,38,98'],
    residents: [
      { id: 'words-friend', name: '友だちに言うなら', shape: 'clione', hint: '同じことで悩む友だちに、なんと声をかけるか考えてみる。' },
      { id: 'words-thought', name: '「と思った」を足す', shape: 'seahorse', hint: 'つらい考えが浮かんだら、最後に「と思った」を足してみる。' },
      { id: 'words-paper', name: '紙に書き出す', shape: 'octopus', hint: '頭の中にあることを、そのまま紙に出してみる。' },
      { id: 'words-enough', name: '今日はここまで', shape: 'jellyfish', hint: '「今日はここまで」と声に出して、区切りをつけてみる。' },
      { id: 'words-well', name: 'よくやってるね', shape: 'starfish', hint: '自分に「よくやってるね」と、そっと言ってみる。' },
    ],
  },
  {
    id: 'links',
    name: 'つながりの海',
    floor: 'anemone',
    colors: ['172,214,194', '98,174,156', '44,132,126', '24,96,104', '14,62,80', '8,40,60'],
    tones: ['32,98,108', '14,56,74'],
    residents: [
      { id: 'links-message', name: 'ひとこと送る', shape: 'jellyfish', hint: '「元気？」だけでも、だれかに送ってみる。' },
      { id: 'links-lean', name: '頼ってみる', shape: 'octopus', hint: '小さなことを1つ、だれかにお願いしてみる。' },
      { id: 'links-recall', name: '好きな人を思い出す', shape: 'seal', hint: '一緒にいて、ほっとした時間を思い出してみる。' },
      { id: 'links-thanks', name: 'ありがとうを言う', shape: 'clione', hint: '家族やお店の人に、いつもより少しはっきり言ってみる。' },
      { id: 'links-place', name: '人のいる場所へ行く', shape: 'penguin', hint: '話さなくても大丈夫。カフェや図書館で、少し過ごしてみる。' },
    ],
  },
  {
    id: 'gentle',
    name: 'やさしい海',
    floor: 'lily',
    colors: ['222,172,190', '196,136,164', '152,108,156', '102,80,138', '62,54,106', '36,34,76'],
    tones: ['106,74,134', '56,46,98'],
    residents: [
      {
        id: 'gentle-tired',
        name: 'つかれたとき',
        shape: 'jellyfish',
        words: 'ここまで、よくがんばってきましたね。\n今日は、もう休んで大丈夫です。',
        hint: '',
      },
      {
        id: 'gentle-blame',
        name: '自分を責めるとき',
        shape: 'seal',
        words: 'そんなに自分を責めなくていいですよ。\nあなたは、できることをしてきました。',
        hint: '',
      },
      {
        id: 'gentle-alone',
        name: 'さみしいとき',
        shape: 'clione',
        words: 'さみしいと感じるのは、自然なことです。\nここで、ゆっくりしていってください。',
        hint: '',
      },
      {
        id: 'gentle-tears',
        name: '涙が出るとき',
        shape: 'octopus',
        words: '泣いてもいいんですよ。\n涙が止まるまで、急がなくて大丈夫です。',
        hint: '',
      },
      {
        id: 'gentle-still',
        name: '何もできない日',
        shape: 'starfish',
        words: '何もできない日があっても、\nあなたの大切さは変わりません。',
        hint: '',
      },
      {
        id: 'gentle-worry',
        name: '不安なとき',
        shape: 'jellyfish',
        words: '先のことを、今ぜんぶ決めなくて大丈夫です。\n今は、ひと息つくだけで十分です。',
        hint: '',
      },
      {
        id: 'gentle-fail',
        name: '失敗したとき',
        shape: 'seal',
        words: 'うまくいかない日は、だれにでもあります。\nそれで、あなたの価値は決まりません。',
        hint: '',
      },
      {
        id: 'gentle-compare',
        name: '比べてしまうとき',
        shape: 'clione',
        words: 'あなたには、あなたの歩く速さがあります。\nゆっくりで大丈夫です。',
        hint: '',
      },
      {
        id: 'gentle-endure',
        name: 'がまんしているとき',
        shape: 'octopus',
        words: 'つらいときは、つらいと言っていいんですよ。\nだれかに頼っても、大丈夫です。',
        hint: '',
      },
      {
        id: 'gentle-night',
        name: '眠れない夜',
        shape: 'starfish',
        words: '眠れない夜も、ありますよね。\n目を閉じて、横になっているだけでもいいんですよ。',
        hint: '',
      },
    ],
  },
  {
    id: 'classic',
    name: '古典の海',
    floor: 'column',
    colors: ['190,180,142', '146,144,118', '94,110,110', '56,78,92', '34,52,72', '20,32,52'],
    tones: ['66,84,94', '30,46,62'],
    residents: [
      {
        id: 'classic-laozi',
        name: '老子',
        shape: 'octopus',
        words: '激しい風も、朝のあいだ吹き続けはしない。\nにわか雨も、一日中は降り続かない。',
        hint: '『老子』第23章\n二千年以上前の中国の書物',
      },
      {
        id: 'classic-epictetus',
        name: 'エピクテトス',
        shape: 'seahorse',
        words: '人の心を乱すのは、出来事そのものではなく、\n出来事についての考えである。',
        hint: '『エンケイリディオン』第5章\n奴隷の身から哲学者になった人の教え',
      },
      {
        id: 'classic-psalm',
        name: '詩篇',
        shape: 'jellyfish',
        words: '夜は涙とともに過ごしても、\n朝には喜びが来る。',
        hint: '旧約聖書「詩篇」第30篇\n古代から歌い継がれてきた祈りの歌',
      },
      {
        id: 'classic-kiyosuke',
        name: '藤原清輔',
        shape: 'penguin',
        words: '生きていれば、つらい今のことも、\nいつか懐かしく思い出すのだろうか。',
        hint: '「ながらへば またこのごろや しのばれむ\n憂しと見し世ぞ 今は恋しき」\n『新古今和歌集』、百人一首 第84番',
      },
      {
        id: 'classic-seneca',
        name: 'セネカ',
        shape: 'starfish',
        words: '私たちは、現実よりも想像の中で、\n苦しむことのほうが多い。',
        hint: '『ルキリウスへの手紙』第13\n古代ローマの哲学者が、友へ送った手紙',
      },
      {
        id: 'classic-zhuangzi',
        name: '荘子',
        shape: 'octopus',
        words: '人はみな、役に立つものの大切さは知っている。\nけれど、役に立たないものの大切さは知らない。',
        hint: '『荘子』人間世篇\n切られずに大きく育った木の話から',
      },
      {
        id: 'classic-marcus',
        name: '皇帝マルクス',
        shape: 'seahorse',
        words: '未来のことで、心を乱さなくていい。\nそのときも、今と同じ力で向き合える。',
        hint: 'マルクス・アウレリウス『自省録』第7巻\n自分を支えるために書いた言葉',
      },
      {
        id: 'classic-matthew',
        name: 'マタイ福音書',
        shape: 'jellyfish',
        words: '明日のことは、明日にまかせよう。\n今日の苦労は、今日の分だけで十分だ。',
        hint: '新約聖書「マタイによる福音書」第6章',
      },
      {
        id: 'classic-luyou',
        name: '陸游',
        shape: 'penguin',
        words: '山と川が重なり、もう道はないかと思ったとき、\n柳が茂り、花の咲く村が、また一つ現れた。',
        hint: '「山西の村に遊ぶ」\n役人の職を失い、故郷にいたころの詩',
      },
      {
        id: 'classic-virgil',
        name: 'ウェルギリウス',
        shape: 'starfish',
        words: 'いつか、このことさえも、\n懐かしく思い出せる日が来るかもしれない。',
        hint: '『アエネーイス』第1巻\n嵐で難破した仲間を、はげます場面の言葉',
      },
    ],
  },
];

const VISITED_KEY = 'kokoro-no-umi:last-sea';

/** 今回のめぐりで行った海の番号。行った順に並び、最後が前に行った海。全部そろったら、次から新しいめぐりになる */
function visitedSeas(): string[] {
  try {
    const ids = (localStorage.getItem(VISITED_KEY) ?? '').split(',');
    return ids.filter((id, i) => SEAS.some((s) => s.id === id) && ids.indexOf(id) === i);
  } catch {
    // 読めないときは、どの海にも行けることにする
    return [];
  }
}

/** 行き先は、亀におまかせ。ひと通りめぐるまで、同じ海には行かない */
export function pickSea(): FarSea {
  const visited = visitedSeas();
  // 新しいめぐりの初めも、前に行った海が続かないようにする
  const skip = visited.length < SEAS.length ? visited : visited.slice(-1);
  const seas = SEAS.filter((s) => !skip.includes(s.id));
  const sea = seas[Math.floor(Math.random() * seas.length)];
  const all = sea.residents;
  if (all.length <= 5) return sea;
  return { ...sea, residents: all.slice(0, 5).map((r, i) => (Math.random() < 0.5 ? r : (all[i + 5] ?? r))) };
}

export function rememberSea(sea: FarSea) {
  const visited = visitedSeas();
  try {
    localStorage.setItem(VISITED_KEY, [...(visited.length < SEAS.length ? visited : []), sea.id].join(','));
  } catch {
    // 覚えておけなくても、旅はできる
  }
}
