import { normalizeData } from './storage';
import { FEELING_LABELS, type AppData } from './types';

/**
 * データのバックアップ。JSON のファイルに書き出し、あとから戻せるようにする。
 * 通信はせず、すべて端末の中で行う。
 */

const APP = 'kokoro-no-umi';

interface BackupFile {
  app: typeof APP;
  version: 1;
  exportedAt: string;
  data: AppData;
}

export interface Backup {
  exportedAt: string;
  data: AppData;
}

export function serializeBackup(data: AppData, now = new Date()): string {
  const file: BackupFile = { app: APP, version: 1, exportedAt: now.toISOString(), data };
  return JSON.stringify(file, null, 2);
}

/** 例：kokoro-no-umi-2026-12-26.json */
export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${APP}-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

export function downloadBackup(data: AppData) {
  const url = URL.createObjectURL(new Blob([serializeBackup(data)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName();
  document.body.append(a);
  a.click();
  a.remove();
  // 保存が終わる前に消してしまわないよう、時間をおいて片づける
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// ---- 読み込むファイルの確認

type Check = (v: unknown) => boolean;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const text: Check = (v) => typeof v === 'string';
const flag: Check = (v) => typeof v === 'boolean';
const date: Check = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const kind: Check = (v) => v === 'white' || v === 'black';
const feeling: Check = (v) => typeof v === 'string' && Object.hasOwn(FEELING_LABELS, v);
const percent: Check = (v) => typeof v === 'number' && v >= 0 && v <= 100;
const optional =
  (check: Check): Check =>
  (v) =>
    v === undefined || v === null || check(v);
const shape =
  (fields: Record<string, Check>): Check =>
  (v) =>
    isObject(v) && Object.entries(fields).every(([key, check]) => check(v[key]));

const LISTS: Record<string, Check> = {
  creatures: shape({ id: text, name: text, kind, content: optional(text), message: optional(text), starred: optional(flag), origin: optional(text), createdAt: date, updatedAt: date }),
  stateRecords: shape({ id: text, white: percent, recordedAt: date }),
  careRecords: shape({ id: text, blackId: text, blackName: text, whiteId: text, whiteName: text, feeling, createdAt: date }),
  helpRecords: shape({ id: text, whiteId: text, whiteName: text, feeling, createdAt: date }),
  diary: shape({ id: text, text, about: optional(shape({ id: text, name: text, kind })), createdAt: date, updatedAt: date }),
  wins: shape({ id: text, text, createdAt: date, updatedAt: date }),
  actions: shape({ id: text, text }),
};

/**
 * バックアップのファイルを読む。別のファイルや、壊れた記録が1つでも混ざっているときは null を返す。
 * 気づかないうちに一部だけが失われることのないよう、読める分だけを戻すことはしない。
 */
export function parseBackup(json: string): Backup | null {
  let file: unknown;
  try {
    file = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isObject(file) || file.app !== APP || file.version !== 1 || !date(file.exportedAt) || !isObject(file.data)) return null;
  const { data } = file;
  if (!Array.isArray(data.creatures) || !optional(text)(data.selectedBlackId) || !optional(date)(data.whiteUpdatedAt)) return null;
  for (const [key, check] of Object.entries(LISTS)) {
    const list = data[key];
    // あとの版で加わった記録は、以前のファイルには入っていない
    if (list === undefined) continue;
    if (!Array.isArray(list) || !list.every(check)) return null;
  }
  return { exportedAt: file.exportedAt as string, data: normalizeData(data as Partial<AppData>) };
}
