import type { Creature } from '../types';

export interface SupportLine {
  name: string;
  tel: string;
  note: string;
}

/**
 * 厚生労働省「まもろうよ こころ」の掲載内容をもとにした相談先。
 * 番号や時間は変わることがあるので、定期的に見直す(最終確認 2026-12-25)。
 */
export const MAIN_LINE: SupportLine = {
  name: 'よりそいホットライン',
  tel: '0120-279-338',
  note: '24時間・通話無料。どんな悩みでも相談できます。',
};

export const OTHER_LINES: SupportLine[] = [
  {
    name: 'よりそいホットライン（福島県から）',
    tel: '0120-279-226',
    note: '24時間・通話無料。',
  },
  {
    name: '#いのちSOS',
    tel: '0120-061-338',
    note: '通話無料。受付時間は、下の厚生労働省のページで確かめてください。',
  },
  {
    name: 'チャイルドライン（18歳まで）',
    tel: '0120-99-7777',
    note: '毎日 16時〜21時・通話無料。12月29日〜1月3日はお休みです。',
  },
];

export const OFFICIAL_TEL_URL = 'https://www.mhlw.go.jp/mamorouyokokoro/soudan/tel/';
export const OFFICIAL_SNS_URL = 'https://www.mhlw.go.jp/mamorouyokokoro/soudan/sns/';

const SIGNS =
  /(死|し)にたい|(死|し)にたく(なる|なって|なった)|死のう|死んでしまいたい|消えたい|きえたい|消えたく(なる|なって|なった)|消えてしまいたい|いなくなりたい|自殺|自死|自傷|リストカット|リスカ|(生|い)きていたくない|(生|い)きたくない|(生|い)きるのをやめたい/;

/** 命にかかわるつらさを思わせる言葉があるか。判定は端末の中だけで行う */
export function needsSupport(c: Creature): boolean {
  return c.kind === 'black' && SIGNS.test([c.name, c.content, c.message].join('\n').replace(/[ \t　]/g, ''));
}
