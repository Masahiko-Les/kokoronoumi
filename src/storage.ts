import { SHAPE_LIST, type AppData, type Creature } from './types';
import { createSeedCreatures, defaultShape, isOldSampleContent } from './data/seed';

const KEY = 'kokoro-no-umi:v1';
const INTRO_KEY = 'kokoro-no-umi:intro-seen';
const RECALLED_KEY = 'kokoro-no-umi:recalled-win';
const MAX_RECORDS = 10000;

export function createInitialData(): AppData {
  return {
    version: 1,
    creatures: createSeedCreatures(),
    white: 70,
    whiteUpdatedAt: null,
    stateRecords: [],
    careRecords: [],
    helpRecords: [],
    diary: [],
    wins: [],
    selectedBlackId: null,
  };
}

/** 以前の形式で保存された生物を、今の形にそろえる */
function upgradeCreature(c: Creature): Creature {
  const content = c.content ?? '';
  // 亀は遠くの海への案内役になったので、亀だったいきものはアザラシの姿にする
  const shape = (c.shape as string) === 'turtle' ? 'seal' : c.shape;
  return {
    ...c,
    shape: SHAPE_LIST.includes(shape) ? shape : defaultShape(c.id),
    content: isOldSampleContent(c.id, content) ? '' : content,
  };
}

/** 以前の形式や欠けている項目を補って、今の形にそろえる */
export function normalizeData(parsed: Partial<AppData>): AppData {
  const base = createInitialData();
  return {
    ...base,
    ...parsed,
    creatures: Array.isArray(parsed.creatures)
      ? parsed.creatures.map(upgradeCreature)
      : base.creatures,
    stateRecords: Array.isArray(parsed.stateRecords) ? parsed.stateRecords : [],
    careRecords: Array.isArray(parsed.careRecords) ? parsed.careRecords : [],
    helpRecords: Array.isArray(parsed.helpRecords) ? parsed.helpRecords : [],
    diary: Array.isArray(parsed.diary) ? parsed.diary : [],
    wins: Array.isArray(parsed.wins) ? parsed.wins : [],
    white:
      typeof parsed.white === 'number'
        ? Math.min(100, Math.max(0, Math.round(parsed.white)))
        : base.white,
    version: 1,
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return createInitialData();
    return normalizeData(JSON.parse(raw) as Partial<AppData>);
  } catch {
    return createInitialData();
  }
}

/** 保存できたかどうかを返す */
export function saveData(data: AppData): boolean {
  try {
    const trimmed: AppData = {
      ...data,
      stateRecords: data.stateRecords.slice(-MAX_RECORDS),
      careRecords: data.careRecords.slice(-MAX_RECORDS),
      helpRecords: data.helpRecords.slice(-MAX_RECORDS),
    };
    localStorage.setItem(KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    // 容量不足などで保存できない場合も、アプリの動作は止めない
    return false;
  }
}

/** 前に開いたときに見せた「できたこと」 */
export function lastRecalledWin(): string | null {
  try {
    return localStorage.getItem(RECALLED_KEY);
  } catch {
    return null;
  }
}

export function rememberRecalledWin(id: string): void {
  try {
    localStorage.setItem(RECALLED_KEY, id);
  } catch {
    // 覚えておけないときは、同じ日のものが続くことがある
  }
}

/** 初回の案内を最後まで見たか */
export function hasSeenIntro(): boolean {
  try {
    return localStorage.getItem(INTRO_KEY) !== null;
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  try {
    localStorage.setItem(INTRO_KEY, '1');
  } catch {
    // 保存できない場合は、次回も案内を表示する
  }
}

export function newId(prefix = 'c'): string {
  const rnd =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rnd}`;
}
