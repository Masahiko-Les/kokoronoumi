import type { CreatureShape } from '../types';
import { SEAS, type FarSea } from './seas';

/** 亀が場所を変えながら話してくれる、心のはたらき。認知行動療法でよく取り上げられるものを選んだ */
export interface Secret {
  id: string;
  title: string;
  shape: CreatureShape;
  /** そこにいる黒のいきものの、つぶやき */
  says: string;
  text: string;
  /** 試してみられること */
  tip: string;
}

export const SECRETS: Secret[] = [
  {
    id: 'link',
    title: '考えと気持ち',
    shape: 'jellyfish',
    says: '返事が来ない。嫌われたのかな',
    text: '「嫌われた」と思うと悲しくなり、「忙しいのかな」と思うと少し落ち着く。同じ出来事でも、考えによって気持ちは変わります。',
    tip: '気持ちがゆれたら、「今、何を考えた？」と聞いてみる。',
  },
  {
    id: 'automatic',
    title: '自動思考',
    shape: 'clione',
    says: 'どうせ、うまくいかない',
    text: '考えは、泡のように勝手に浮かんできます。自分で選んだものではなく、いつも事実とも限りません。',
    tip: '「…と思った」をうしろにつけて、少し離れて見てみる。',
  },
  {
    id: 'black-white',
    title: '白黒思考',
    shape: 'octopus',
    says: '一度失敗した。もう全部だめだ',
    text: '疲れているときほど、完ぺきか失敗かの、両極端で見やすくなります。でも、白と黒の間には、たくさんの色があります。',
    tip: '「0か100か」ではなく、「何点くらい？」と考えてみる。',
  },
  {
    id: 'should',
    title: 'べき思考',
    shape: 'starfish',
    says: 'いつも、ちゃんとするべきだ',
    text: '「〜すべき」の奥には、大切にしたいことがあります。ただ、強くなりすぎると、守れない自分や人を責めてしまいます。',
    tip: '「〜できたらいいな」に、言いかえてみる。',
  },
  {
    id: 'mind-reading',
    title: '心の読みすぎ',
    shape: 'seahorse',
    says: 'きっと、変な人だと思われた',
    text: '人の気持ちは、外からは見えません。見えないところを、不安が悪いほうへ埋めてしまうことがあります。',
    tip: '「ほかの見方があるとしたら？」と、もう1つ考えてみる。',
  },
  {
    id: 'worst',
    title: '最悪の予想',
    shape: 'jellyfish',
    says: 'このまま、全部だめになる',
    text: '人の心は、危険に早く気づこうとします。そのため、起こるか分からないことまで、大きく見えることがあります。',
    tip: '「いちばんありそうなのは？」と考えてみる。',
  },
  {
    id: 'filter',
    title: '心のフィルター',
    shape: 'clione',
    says: 'あの一言が、頭から離れない',
    text: '10のうち9つがうまくいっても、残りの1つだけを見続けてしまうことがあります。ほかの9つも、なくなってはいません。',
    tip: '今日あったよかったことを、小さくても1つ探してみる。',
  },
  {
    id: 'overgeneral',
    title: '一般化のしすぎ',
    shape: 'octopus',
    says: 'いつも、うまくいかない',
    text: '一度か二度のことから、「いつも」「絶対」と決めてしまう見方です。つらいときほど、例外は見えにくくなります。',
    tip: '「そうでなかったときは？」と、思い返してみる。',
  },
  {
    id: 'personal',
    title: '自分のせい',
    shape: 'starfish',
    says: 'あの人の機嫌が悪いのは、わたしのせいだ',
    text: 'よくないことを、全部自分のせいだと感じることがあります。けれど多くの場合、いくつもの理由が重なっています。',
    tip: '自分のほかに、どんな理由がありそうか並べてみる。',
  },
  {
    id: 'negativity',
    title: '悪いことほど残る',
    shape: 'seahorse',
    says: '注意されたことばかり、思い出す',
    text: '人の心は、よいことより悪いことに強く引かれやすいといわれています。あなたが弱いからではありません。',
    tip: 'うれしかったことを、10秒だけゆっくり思い出してみる。',
  },
  {
    id: 'wave',
    title: '気持ちは波',
    shape: 'jellyfish',
    says: 'このつらさは、ずっと続く',
    text: '強い気持ちも、波のように、高くなったり低くなったりします。今の高さが、ずっと続くとは限りません。',
    tip: '波が通るまで、息を長く吐いて待ってみる。',
  },
  {
    id: 'action',
    title: '動くと変わる',
    shape: 'clione',
    says: 'やる気が出たら、動こう',
    text: 'やる気は、動いたあとについてくることもあります。気分が沈んだときは、小さな行動が、抜け出すきっかけになります。',
    tip: '1分で終わることを、1つだけ。できない日は、休んで大丈夫。',
  },
];

/** その話をする場所。景色は、遠くの海を順に借りる */
export function secretPlace(index: number): FarSea {
  const { floor, colors, tones } = SEAS[index % SEAS.length];
  const { id, title, shape } = SECRETS[index];
  return { id, name: title, floor, colors, tones, secret: true, residents: [{ id, name: title, shape, kind: 'black', hint: '' }] };
}

const NEXT_KEY = 'kokoro-no-umi:next-secret';

/** 前に聞いた話の、続きの番号 */
export function nextSecret(): number {
  try {
    const n = Number(localStorage.getItem(NEXT_KEY));
    return Number.isInteger(n) && n > 0 && n < SECRETS.length ? n : 0;
  } catch {
    return 0;
  }
}

export function rememberSecret(index: number) {
  try {
    localStorage.setItem(NEXT_KEY, String((index + 1) % SECRETS.length));
  } catch {
    // 覚えておけないときは、次も初めから
  }
}
