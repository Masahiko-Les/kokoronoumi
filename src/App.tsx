import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { OceanEngine, type OceanMode } from './ocean/engine';
import type { VoyagePhase } from './ocean/voyage';
import type { TripPhase } from './ocean/guide';
import { pickSea, rememberSea, type FarSea as Sea, type Resident } from './data/seas';
import { boundaryY, type Insets } from './ocean/layout';
import { createInitialData, hasSeenIntro, loadData, markIntroSeen, newId, saveData } from './storage';
import {
  ANSWER_CHOICES,
  FEELING_CHOICES,
  type AppData,
  type CareRecord,
  type Creature,
  type CreatureKind,
  type Feeling,
  type WinRecord,
} from './types';
import { daysAgo, shortName, toTens } from './format';
import { Intro } from './components/Intro';
import { StateOverlay } from './components/StateOverlay';
import { Sheet } from './components/Sheet';
import { CreatureList } from './components/CreatureList';
import { CreatureDetail } from './components/CreatureDetail';
import { CreatureForm, type CreatureDraft } from './components/CreatureForm';
import { BackIcon } from './components/CreatureList';
import { SupportPage } from './components/Support';
import { MessageForm } from './components/MessageForm';
import { FishIcon } from './components/FishIcon';
import { WinForm } from './components/WinForm';
import { PastWin } from './components/PastWin';
import { NextStep, type NextChoice } from './components/NextStep';
import { Reflection } from './components/Reflection';
import { Diary, WinList, type RecordType } from './components/Diary';
import { FarSea } from './components/FarSea';
import { SeaSecret } from './components/SeaSecret';
import { TurtleAsk, type TurtleChoice } from './components/TurtleAsk';
import { SECRETS, nextSecret, rememberSecret, secretPlace } from './data/secrets';
import { Settings } from './components/Settings';
import { TabBar, type Tab } from './components/TabBar';

type View =
  | { name: 'list'; kind: CreatureKind; slow?: boolean }
  | { name: 'detail'; id: string }
  | { name: 'message'; id: string }
  | { name: 'support'; id: string }
  | { name: 'wins' }
  | { name: 'form'; kind: CreatureKind; editId?: string; careFor?: string; back: View };

/** 割合を受け止める言葉を見せてから、どうしたいかをたずねるまでの時間 */
const CONFIRM_MS = 2800;

/** 開いてから、過去の「できたこと」を見せるまでの時間。先に海が見えるようにする */
const RECALL_MS = 1200;

/** アジの群れやクジラ、「できたこと」のボタンを押し続けて、一覧が開いたり、旅が始まったりするまでの時間 */
const HOLD_MS = 500;
/** これより指が動いたら、押したとは見なさない */
const TAP_SLOP = 12;

/** クジラの旅で、順に浮かぶ言葉 */
const VOYAGE_WORDS: { phase: VoyagePhase; lines: string[] }[] = [
  { phase: 'sea', lines: ['この海は、', 'どこまでもつながっています'] },
  { phase: 'air', lines: ['ああ、空気がおいしい'] },
  { phase: 'wish', lines: ['この世界のいきものすべてが', '平和に生きられますように'] },
];

/** 長押しで開いた画面の、指の下にあるものが、離したときに押されないようにする */
function ignoreRelease() {
  const swallow = (e: MouseEvent) => {
    // キーボードからの操作は detail が 0
    if (e.detail === 0) return;
    e.stopPropagation();
    e.preventDefault();
  };
  const stop = () => {
    window.removeEventListener('click', swallow, true);
    window.removeEventListener('pointerdown', stop, true);
    window.removeEventListener('pointerup', onUp, true);
    window.removeEventListener('pointercancel', onUp, true);
  };
  // 離した直後のクリックまで受け止める
  const onUp = () => window.setTimeout(stop, 400);
  window.addEventListener('click', swallow, true);
  window.addEventListener('pointerdown', stop, true);
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('pointercancel', onUp, true);
}

/** 昨日までの「できたこと」から、思い出す1つを選ぶ。まだなければ null */
function pickPastWin(wins: WinRecord[]): WinRecord | null {
  const past = wins.filter((w) => daysAgo(w.createdAt) >= 1);
  return past.length ? past[Math.floor(Math.random() * past.length)] : null;
}

interface CareSession {
  blackId: string;
  whiteId: string;
  blackName: string;
  whiteName: string;
  whiteContent: string;
  phase: 'swimming' | 'reflect';
}

interface Answering {
  type: 'care' | 'help';
  id: string;
  /** 「やってみてから答える」を選んだ記録か */
  later: boolean;
  open: boolean;
}
/** 海に「気持ちを記録」を出しておく期間。過ぎたあとは「記録」から答えられる */
const WAIT_MS = 3 * 24 * 60 * 60 * 1000;
const LATER_TOAST = 'あとで、左下のボタンから答えられます';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  // 案内は初めて開いたときだけ。2回目からはすぐに海を見せる
  const [firstTime] = useState(() => !hasSeenIntro());
  // 案内を見せた回数。設定の「オープニング」から、もう一度見られる
  const [introRun, setIntroRun] = useState(firstTime ? 1 : 0);
  const [started, setStarted] = useState(!firstTime);
  const [tab, setTab] = useState<Tab>('sea');
  const [draft, setDraft] = useState('');
  const [mode, setMode] = useState<OceanMode>('free');
  // クジラについていく旅が、いまどこか
  const [voyage, setVoyage] = useState<VoyagePhase>('quiet');
  // 亀と行く遠くの海と、そこから一緒に帰るもの
  const [trip, setTrip] = useState<{ sea: Sea; phase: TripPhase; joined: string[]; secret?: number } | null>(null);
  // 亀が、何をしたいかを聞いている間。使い方を教えている間も続く
  const [asking, setAsking] = useState(false);
  const [view, setViewState] = useState<View | null>(null);
  const [lastView, setLastView] = useState<View | null>(null);
  const setView = useCallback((v: View | null) => {
    setViewState(v);
    if (v) setLastView(v);
  }, []);
  const [care, setCare] = useState<CareSession | null>(null);
  // 境界線を動かしている間の、10%刻みにする前の値。指になめらかについていくために使う
  const [sliding, setSliding] = useState<number | null>(null);
  const slide = useRef(0);
  const white = sliding ?? toTens(data.white);
  const [confirmed, setConfirmed] = useState(false);
  const [choosing, setChoosing] = useState(false);
  // 割合のあとに「日記に書く」を選んだとき、すぐ書き始められるようにする
  const [writing, setWriting] = useState(false);
  // 白のいきものの力を借りたあと、気持ちの変化をたずねている間
  const [helping, setHelping] = useState(false);
  // 「できたこと」を書いている間。書きかけは、閉じても残しておく
  const [winning, setWinning] = useState(false);
  const [winDraft, setWinDraft] = useState('');
  // 開いたときに1つだけ見せる、過去の「できたこと」
  const [pastWin] = useState(() => (firstTime ? null : pickPastWin(data.wins)));
  const [recalling, setRecalling] = useState(false);
  const releasing = useRef(0);
  // あとから気持ちの変化に答えている記録。閉じる動きの間も中身を見せるため、open を分けて持つ
  const [answering, setAnswering] = useState<Answering | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<string | null>(null);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [insets, setInsets] = useState<Insets>({ top: 0, bottom: 0 });

  // 言葉を見せている間の記録。触れ直して調整したときは、同じ記録を書き換える
  const pendingStateId = useRef<string | null>(null);

  // 自分へのメッセージの書きかけ。保存せずに戻っても、開き直せば続きから書ける
  const [messageDrafts, setMessageDrafts] = useState<Record<string, string | undefined>>({});

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const insetProbe = useRef<HTMLDivElement>(null);
  const engineRef = useRef<OceanEngine | null>(null);
  const hold = useRef<number | undefined>(undefined);
  const winPress = useRef({ x: 0, y: 0 });
  const tap = useRef<{ x: number; y: number; t: number; id: number } | null>(null);

  // ---- 永続化
  useEffect(() => {
    if (!saveData(data)) setToast('端末の空きが足りず、保存できませんでした');
  }, [data]);

  // ---- 画面サイズとセーフエリア
  useLayoutEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      if (stage) {
        const r = stage.getBoundingClientRect();
        setSize({ w: Math.round(r.width), h: Math.round(r.height) });
      }
      const probe = insetProbe.current;
      if (probe) {
        const cs = getComputedStyle(probe);
        const next = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
        setInsets((prev) => (prev.top === next.top && prev.bottom === next.bottom ? prev : next));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, []);

  // ---- 描画エンジン
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new OceanEngine(canvasRef.current);
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setInsets(insets);
  }, [insets]);
  useEffect(() => {
    // 初回の案内では海だけを見せ、始まってから生物たちが現れる
    engineRef.current?.setCreatures(started ? data.creatures : []);
    engineRef.current?.setTurtle(started);
  }, [data.creatures, started]);
  useEffect(() => {
    // 亀と話している間に増えたアジは、海に戻ってから泳いでくる
    if (asking) return;
    engineRef.current?.setSchool(started ? data.wins.length : 0, releasing.current);
    releasing.current = 0;
  }, [data.wins.length, started, asking]);
  useEffect(() => {
    engineRef.current?.setWhite(white);
  }, [white]);
  useEffect(() => {
    engineRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    if (!toast) return;
    const tm = window.setTimeout(() => setToast(null), 5200);
    return () => window.clearTimeout(tm);
  }, [toast]);

  // 先に何かを始めていたら、邪魔をしないで出さない
  const idle = tab === 'sea' && mode === 'free' && !view && !care && !winning && !asking && !answering?.open;
  const recalled = useRef(false);
  useEffect(() => {
    if (!pastWin || recalled.current) return;
    if (!idle) {
      recalled.current = true;
      return;
    }
    const tm = window.setTimeout(() => {
      recalled.current = true;
      // ちょうど海に触れていたときは、その指の続きで何も起きないようにする
      window.clearTimeout(hold.current);
      tap.current = null;
      ignoreRelease();
      setRecalling(true);
    }, RECALL_MS);
    return () => window.clearTimeout(tm);
  }, [idle, pastWin]);

  // 開き直したときに、返事待ちの期限を見直す
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState === 'visible') setNow(Date.now());
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);

  const settle = useCallback(() => {
    setConfirmed(false);
    setChoosing(false);
    pendingStateId.current = null;
  }, []);

  // ---- 割合が決まったら、言葉を見せたあと、どうしたいかをたずねる
  useEffect(() => {
    if (!confirmed) return;
    const tm = window.setTimeout(() => setChoosing(true), CONFIRM_MS);
    return () => window.clearTimeout(tm);
  }, [confirmed]);

  // 枠の外を押したら、割合の画面に戻る。同じ記録を書き換えられるよう、記録の番号は残しておく
  const closeNext = () => {
    setChoosing(false);
    setConfirmed(false);
  };
  const chooseNext = (choice: NextChoice) => {
    settle();
    if (choice === 'diary') {
      selectTab('diary');
      setWriting(true);
      return;
    }
    if (choice === 'rest') setMode('free');
    else setView({ name: 'list', kind: choice, slow: true });
  };

  const lineY = boundaryY(size.h, insets, white);

  // ---- 海へのタップ
  const cancelHold = () => window.clearTimeout(hold.current);
  const openWins = () => {
    ignoreRelease();
    tap.current = null;
    setToast(null);
    setView({ name: 'wins' });
  };
  const onStageDown = (e: React.PointerEvent) => {
    cancelHold();
    tap.current = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    if (mode !== 'free' || view || care) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const at = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const engine = engineRef.current;
    if (!engine) return;
    if (!engine.isNearSchool(at.x, at.y)) {
      if (!engine.isNearWhale(at.x, at.y)) return;
      hold.current = window.setTimeout(() => {
        const started = engine.startVoyage(at, (phase) => {
          if (phase === 'done') setMode('free');
          else setVoyage(phase);
        });
        if (!started) return;
        tap.current = null;
        setToast(null);
        setVoyage('quiet');
        setMode('voyage');
      }, HOLD_MS);
      return;
    }
    hold.current = window.setTimeout(openWins, HOLD_MS);
  };
  const onStageMove = (e: React.PointerEvent) => {
    const s = tap.current;
    if (s?.id === e.pointerId && Math.hypot(e.clientX - s.x, e.clientY - s.y) > TAP_SLOP) cancelHold();
  };
  // ---- 亀と行く、遠くの海
  const startTrip = (choice: TurtleChoice) => {
    setAsking(false);
    const secret = choice === 'secrets' ? nextSecret() : undefined;
    const sea = secret === undefined ? pickSea() : secretPlace(secret);
    const going = engineRef.current?.startTrip(sea, (phase) => {
      if (phase !== 'done') {
        setTrip((t) => t && { ...t, phase });
        return;
      }
      setTrip(null);
      setMode('free');
    });
    if (!going) return;
    if (secret === undefined) rememberSea(sea);
    setToast(null);
    setTrip({ sea, phase: 'going', joined: [], secret });
    setMode('trip');
  };
  // 着いたら、次に聞くときは続きから始められるようにする
  const heard = trip?.phase === 'there' ? trip.secret : undefined;
  useEffect(() => {
    if (heard !== undefined) rememberSecret(heard);
  }, [heard]);
  const nextPlace = () => {
    if (trip?.phase !== 'there' || trip.secret === undefined) return;
    const secret = (trip.secret + 1) % SECRETS.length;
    const sea = secretPlace(secret);
    // 文字が消えてから、次の話に入れ替わるようにする
    engineRef.current?.moveOn(sea);
    window.setTimeout(() => setTrip((t) => t && { ...t, sea, secret }), 1000);
  };
  const welcome = (r: Resident) => {
    const now = new Date().toISOString();
    const id = newId('w');
    engineRef.current?.welcome(r.id, id);
    const created: Creature = { id, name: r.words ?? r.name, kind: 'white', shape: r.shape, content: r.hint, origin: r.id, createdAt: now, updatedAt: now };
    setData((d) => ({ ...d, creatures: [...d.creatures, created] }));
    setTrip((t) => t && { ...t, joined: [...t.joined, r.id] });
  };

  const onStageUp = (e: React.PointerEvent) => {
    cancelHold();
    const s = tap.current;
    tap.current = null;
    if (!s || s.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > TAP_SLOP || performance.now() - s.t > 600) return;
    if (view || care || confirmed) return;
    if (mode === 'free') {
      const rect = e.currentTarget.getBoundingClientRect();
      if (engineRef.current?.touchesTurtle(e.clientX - rect.left, e.clientY - rect.top)) {
        setToast(null);
        setAsking(true);
        return;
      }
      window.cancelAnimationFrame(slide.current);
      setSliding(null);
      setMode('state');
      return;
    }
    if (mode === 'state') {
      const rect = stageRef.current?.getBoundingClientRect();
      const y = e.clientY - (rect?.top ?? 0);
      if (Math.abs(y - lineY) > 20) settle();
      if (y < lineY - 20) setView({ name: 'list', kind: 'white' });
      else if (y > lineY + 20) setView({ name: 'list', kind: 'black' });
    }
  };

  // ---- 「できたこと」のボタン。短く押すと書く画面、長押しで一覧
  const onWinDown = (e: React.PointerEvent) => {
    cancelHold();
    winPress.current = { x: e.clientX, y: e.clientY };
    hold.current = window.setTimeout(openWins, HOLD_MS);
  };
  const onWinMove = (e: React.PointerEvent) => {
    if (Math.hypot(e.clientX - winPress.current.x, e.clientY - winPress.current.y) > TAP_SLOP) cancelHold();
  };

  // ---- 境界線
  const onRatioChange = useCallback((white: number) => {
    window.cancelAnimationFrame(slide.current);
    setSliding(white);
  }, []);
  const onRatioGrab = useCallback(() => {
    setConfirmed(false);
    setToast(null);
  }, []);
  const onRatioConfirm = useCallback((from: number) => {
    const white = toTens(from);
    // 離したところから近い10%へ、線をそっと動かす
    const t0 = performance.now();
    const move = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 600));
      setSliding(k < 1 ? from + (white - from) * k * k * (3 - 2 * k) : null);
      if (k < 1) slide.current = window.requestAnimationFrame(move);
    };
    window.cancelAnimationFrame(slide.current);
    slide.current = window.requestAnimationFrame(move);
    const now = new Date().toISOString();
    const pending = pendingStateId.current;
    const id = pending ?? newId('s');
    pendingStateId.current = id;
    setData((d) => ({
      ...d,
      white,
      whiteUpdatedAt: now,
      stateRecords: [...d.stateRecords.filter((r) => r.id !== id), { id, white, recordedAt: now }],
    }));
    setToast(null);
    setConfirmed(true);
  }, []);

  // ---- タブ
  const selectTab = (next: Tab) => {
    settle();
    setToast(null);
    // 海を離れるときと、海のタブをもう一度押したときは、自由に泳ぐ海に戻す
    if (next !== 'sea' || tab === 'sea') setMode('free');
    setWriting(false);
    setTab(next);
  };

  // ---- 日記
  const postDiary = () => {
    const now = new Date().toISOString();
    const post = { id: newId('d'), text: draft.trim(), about: null, createdAt: now, updatedAt: now };
    setData((d) => ({ ...d, diary: [...d.diary, post] }));
    setDraft('');
  };
  const addWin = (text: string) => {
    const now = new Date().toISOString();
    const win = { id: newId('a'), text, createdAt: now, updatedAt: now };
    releasing.current++;
    setData((d) => ({ ...d, wins: [...d.wins, win] }));
    return win.id;
  };
  const undoWin = (id: string) => {
    releasing.current--;
    deleteRecord('win', id);
  };
  const postWin = () => {
    addWin(winDraft.trim());
    setWinDraft('');
    setWinning(false);
  };
  const editDiary = (type: 'post' | 'win', id: string, text: string) => {
    const updatedAt = new Date().toISOString();
    if (type === 'win') {
      setData((d) => ({ ...d, wins: d.wins.map((w) => (w.id === id ? { ...w, text, updatedAt } : w)) }));
      return;
    }
    setData((d) => ({ ...d, diary: d.diary.map((p) => (p.id === id ? { ...p, text, updatedAt } : p)) }));
  };
  const deleteRecord = (type: RecordType, id: string) => {
    setData((d) => {
      if (type === 'post') return { ...d, diary: d.diary.filter((p) => p.id !== id) };
      if (type === 'win') return { ...d, wins: d.wins.filter((w) => w.id !== id) };
      if (type === 'state') return { ...d, stateRecords: d.stateRecords.filter((r) => r.id !== id) };
      if (type === 'help') return { ...d, helpRecords: d.helpRecords.filter((r) => r.id !== id) };
      return { ...d, careRecords: d.careRecords.filter((r) => r.id !== id) };
    });
  };

  // ---- 生物の登録・編集・削除
  const saveCreature = (draft: CreatureDraft, editId?: string): Creature => {
    const now = new Date().toISOString();
    if (editId) {
      const prev = data.creatures.find((c) => c.id === editId);
      const updated: Creature = { ...(prev as Creature), ...draft, updatedAt: now };
      setData((d) => ({ ...d, creatures: d.creatures.map((c) => (c.id === editId ? updated : c)) }));
      return updated;
    }
    const created: Creature = { id: newId(draft.kind === 'white' ? 'w' : 'b'), ...draft, createdAt: now, updatedAt: now };
    const next = [...data.creatures, created];
    setData((d) => ({ ...d, creatures: [...d.creatures, created] }));
    engineRef.current?.setCreatures(next);
    return created;
  };

  const deleteCreature = (id: string) => {
    const c = data.creatures.find((x) => x.id === id);
    setData((d) => ({
      ...d,
      creatures: d.creatures.filter((x) => x.id !== id),
      selectedBlackId: d.selectedBlackId === id ? null : d.selectedBlackId,
    }));
    setView({ name: 'list', kind: c?.kind ?? 'white' });
  };

  // 同じ種類の中だけで並び替える。もう一方の種類の位置は変えない
  const reorderCreatures = (kind: CreatureKind, ids: string[]) => {
    setData((d) => {
      const rank = new Map(ids.map((id, i) => [id, i]));
      const sorted = d.creatures
        .filter((c) => c.kind === kind)
        .sort((a, b) => (rank.get(a.id) ?? ids.length) - (rank.get(b.id) ?? ids.length));
      let i = 0;
      return { ...d, creatures: d.creatures.map((c) => (c.kind === kind ? sorted[i++] : c)) };
    });
  };

  // スターをつけると上のまとまりの最後へ、外すと残りの先頭へ移る。一覧の並びは、いつもスターが上
  const toggleStar = (target: Creature) => {
    setData((d) => {
      const group = d.creatures
        .filter((c) => c.kind === target.kind)
        .map((c) => (c.id === target.id ? { ...c, starred: !c.starred } : c));
      const sorted = [...group.filter((c) => c.starred), ...group.filter((c) => !c.starred)];
      let i = 0;
      return { ...d, creatures: d.creatures.map((c) => (c.kind === target.kind ? sorted[i++] : c)) };
    });
  };

  // ---- 寄り添い
  const startCare = (black: Creature, white: Creature) => {
    setView(null);
    setMode('care');
    setCare({
      blackId: black.id,
      whiteId: white.id,
      blackName: shortName(black.name),
      whiteName: shortName(white.name),
      whiteContent: white.content,
      phase: 'swimming',
    });
    setData((d) => ({ ...d, selectedBlackId: black.id }));
    // 一覧を閉じるアニメーションと重ならないよう、少し間をおいて泳ぎ始める
    window.setTimeout(() => {
      engineRef.current?.startCare(black.id, white.id, () => {
        setCare((c) => (c ? { ...c, phase: 'reflect' } : c));
      });
    }, 450);
  };

  const finishCare = (feeling: Feeling | null) => {
    if (care && feeling) {
      const now = new Date().toISOString();
      const record = {
        id: newId('r'),
        blackId: care.blackId,
        blackName: care.blackName,
        whiteId: care.whiteId,
        whiteName: care.whiteName,
        feeling,
        createdAt: now,
      };
      setData((d) => ({ ...d, careRecords: [...d.careRecords, record] }));
    }
    setCare(null);
    // 割合はたずねず、いきものたちが自由に泳ぐ海へ戻る
    setMode('free');
    if (feeling === 'later') setToast(LATER_TOAST);
    else if (feeling) setToast('記録に残しました');
  };

  // ---- 気持ちの変化に、あとから答える
  const waits = (r: { feeling: Feeling; createdAt: string }) =>
    r.feeling === 'later' && now - Date.parse(r.createdAt) < WAIT_MS;
  const waitingCare = data.careRecords.findLast(waits);
  const waitingHelp = data.helpRecords.findLast(waits);
  // どちらもあるときは、新しいほうからたずねる
  const waiting: Pick<Answering, 'type' | 'id'> | undefined =
    waitingHelp && (!waitingCare || waitingHelp.createdAt > waitingCare.createdAt)
      ? { type: 'help', id: waitingHelp.id }
      : waitingCare && { type: 'care', id: waitingCare.id };
  const openAnswer = (type: Answering['type'], id: string) => {
    const r = (type === 'care' ? data.careRecords : data.helpRecords).find((x) => x.id === id);
    if (r) setAnswering({ type, id, later: r.feeling === 'later', open: true });
  };
  const answered =
    answering &&
    (answering.type === 'care'
      ? data.careRecords.find((r) => r.id === answering.id)
      : data.helpRecords.find((r) => r.id === answering.id));
  const answeredNames: string[] = [];
  if (answered) {
    answeredNames.push(answered.whiteName);
    if ('blackName' in answered) answeredNames.push((answered as CareRecord).blackName);
  }
  const closeAnswer = () => setAnswering((a) => (a ? { ...a, open: false } : a));
  const finishAnswer = (choice: Feeling | null) => {
    closeAnswer();
    if (!answering) return;
    // まだやっていないことをやめておくときは、力を借りた記録として残さない
    if (!choice && answering.later && answering.type === 'help') {
      deleteRecord('help', answering.id);
      return;
    }
    // 今回はやめておくときは、責めずに「まだ分からない」へ戻す。「記録」からは、また答えられる
    const feeling = choice ?? (answering.later ? 'unsure' : null);
    if (!feeling) return;
    const { type, id } = answering;
    const put = <T extends { id: string; feeling: Feeling }>(list: T[]) =>
      list.map((r) => (r.id === id ? { ...r, feeling } : r));
    setData((d) =>
      type === 'care' ? { ...d, careRecords: put(d.careRecords) } : { ...d, helpRecords: put(d.helpRecords) },
    );
    if (choice && tab === 'sea') setToast('記録に残しました');
  };

  const finishHelp = (white: Creature, feeling: Feeling | null) => {
    setHelping(false);
    if (!feeling) return;
    const record = {
      id: newId('h'),
      whiteId: white.id,
      whiteName: shortName(white.name),
      feeling,
      createdAt: new Date().toISOString(),
    };
    setData((d) => ({ ...d, helpRecords: [...d.helpRecords, record] }));
    // 答えたら、寄り添いのあとと同じように、いきものたちが自由に泳ぐ海へ戻る
    settle();
    setView(null);
    setMode('free');
    setToast(feeling === 'later' ? LATER_TOAST : '記録に残しました');
  };

  const closeSheet = useCallback(() => {
    setHelping(false);
    setView(null);
  }, [setView]);

  // ---- シートの内容
  const renderView = (v: View) => {
    switch (v.name) {
      case 'list':
        return (
          <CreatureList
            kind={v.kind}
            creatures={data.creatures}
            selectedBlackId={data.selectedBlackId}
            onKindChange={(kind) => setView({ name: 'list', kind })}
            onSelect={(c) => {
              if (c.kind === 'black') setData((d) => ({ ...d, selectedBlackId: c.id }));
              setView({ name: 'detail', id: c.id });
            }}
            onAdd={(kind) => setView({ name: 'form', kind, back: v })}
            onReorder={reorderCreatures}
            onToggleStar={toggleStar}
            onClose={closeSheet}
          />
        );
      case 'detail': {
        const c = data.creatures.find((x) => x.id === v.id);
        if (!c) return null;
        return (
          <CreatureDetail
            key={c.id}
            creature={c}
            whites={data.creatures.filter((x) => x.kind === 'white')}
            onBack={() => setView({ name: 'list', kind: c.kind })}
            onClose={closeSheet}
            onEdit={() => setView({ name: 'form', kind: c.kind, editId: c.id, back: v })}
            onDelete={() => deleteCreature(c.id)}
            onChooseWhite={(w) => startCare(c, w)}
            onCreateWhite={() => setView({ name: 'form', kind: 'white', careFor: c.id, back: v })}
            onWriteMessage={() => setView({ name: 'message', id: c.id })}
            cares={data.careRecords.filter((r) => r.blackId === c.id)}
            helps={data.helpRecords.filter((r) => r.whiteId === c.id)}
            onHelped={() => setHelping(true)}
            onOpenSupport={() => setView({ name: 'support', id: c.id })}
          />
        );
      }
      case 'wins':
        return <WinList wins={data.wins} onEdit={editDiary} onDelete={deleteRecord} onClose={closeSheet} />;
      case 'support':
        return (
          <div className="panel">
            <div className="panel-head">
              <button className="icon-btn" onClick={() => setView({ name: 'detail', id: v.id })} aria-label="戻る">
                <BackIcon />
              </button>
              <span className="panel-title">相談できるところ</span>
              <span className="icon-btn icon-btn--spacer" />
            </div>
            <div className="panel-scroll">
              <div className="prose">
                <SupportPage />
              </div>
            </div>
          </div>
        );
      case 'message': {
        const c = data.creatures.find((x) => x.id === v.id);
        if (!c) return null;
        return (
          <MessageForm
            key={c.id}
            creature={c}
            draft={messageDrafts[c.id]}
            onDraftChange={(text) => setMessageDrafts((m) => ({ ...m, [c.id]: text }))}
            onBack={() => setView({ name: 'detail', id: c.id })}
            onSave={(message) => {
              setMessageDrafts((m) => ({ ...m, [c.id]: undefined }));
              const updatedAt = new Date().toISOString();
              setData((d) => ({
                ...d,
                creatures: d.creatures.map((x) => (x.id === c.id ? { ...x, message, updatedAt } : x)),
              }));
              setView({ name: 'detail', id: c.id });
            }}
          />
        );
      }
      case 'form': {
        const editing = v.editId ? data.creatures.find((x) => x.id === v.editId) : undefined;
        return (
          <CreatureForm
            key={`${v.editId ?? 'new'}-${v.kind}-${v.careFor ?? ''}`}
            initial={editing}
            kind={v.kind}
            lockKind={!!v.careFor}
            submitLabel={v.careFor ? '迎えて、近づける' : undefined}
            onCancel={() => setView(v.back)}
            onSubmit={(draft) => {
              const saved = saveCreature(draft, v.editId);
              if (v.careFor) {
                const black = data.creatures.find((x) => x.id === v.careFor);
                if (black) {
                  engineRef.current?.startBirth(saved.id, true);
                  startCare(black, saved);
                  return;
                }
              }
              if (v.editId) {
                setView({ name: 'detail', id: saved.id });
                return;
              }
              // 海に戻り、光の中から生まれるところを見せる
              settle();
              setView(null);
              setMode('free');
              engineRef.current?.startBirth(saved.id);
            }}
          />
        );
      }
    }
  };

  const shownView = view ?? lastView;
  const helped = shownView?.name === 'detail' ? data.creatures.find((c) => c.id === shownView.id) : undefined;

  return (
    <div className={`app mode-${mode}`}>
      <div ref={insetProbe} className="inset-probe" aria-hidden="true" />
      <div
        ref={stageRef}
        className="stage"
        onPointerDown={onStageDown}
        onPointerUp={onStageUp}
        onPointerMove={onStageMove}
        onPointerCancel={() => {
          cancelHold();
          tap.current = null;
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas ref={canvasRef} className="ocean-canvas" />
      </div>

      {introRun > 0 && (
        <Intro
          key={introRun}
          leaving={started}
          onFinish={() => {
            markIntroSeen();
            setStarted(true);
          }}
        />
      )}

      <StateOverlay
        visible={mode === 'state' && !view}
        white={white}
        lineY={lineY}
        height={size.h}
        insets={insets}
        onChange={onRatioChange}
        confirmed={confirmed}
        choosing={choosing}
        onGrab={onRatioGrab}
        onConfirm={onRatioConfirm}
      />

      <button
        className={`corner-btn corner-btn--right ${mode === 'state' && !view ? 'is-visible' : ''}`}
        onClick={() => {
          settle();
          setMode('free');
        }}
        aria-label="いきものたちを自由に泳がせる"
        tabIndex={mode === 'state' ? 0 : -1}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <div className={`care-caption ${care?.phase === 'swimming' ? 'is-visible' : ''}`} aria-live="polite">
        {care && (
          <>
            <p className="care-caption__line">
              <span className="nowrap">「{care.whiteName}」が</span>
              <wbr />
              <span className="nowrap">「{care.blackName}」に、</span>
              <wbr />
              <span className="nowrap">そっと寄り添っています</span>
            </p>
            {care.whiteContent && <p className="care-caption__words">{care.whiteContent}</p>}
          </>
        )}
      </div>
      {care?.phase === 'swimming' && (
        <button className="skip-btn" onClick={() => engineRef.current?.skipCare()}>
          スキップ
        </button>
      )}

      {mode === 'voyage' &&
        VOYAGE_WORDS.map(({ phase, lines }) => (
          <p
            key={phase}
            className={`voyage-words ${phase === 'sea' ? '' : 'voyage-words--sky'} ${voyage === phase ? 'is-visible' : ''}`}
            aria-hidden={voyage !== phase}
          >
            {lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
        ))}
      {mode === 'voyage' && voyage !== 'leaving' && (
        <button className="skip-btn" onClick={() => engineRef.current?.leaveVoyage()}>
          海に戻る
        </button>
      )}

      {mode === 'trip' && trip && (
        <>
          {trip.secret === undefined ? (
            <FarSea
              sea={trip.sea}
              here={trip.phase === 'there'}
              size={size}
              insets={insets}
              owned={new Set(data.creatures.flatMap((c) => c.origin ?? []))}
              joined={trip.joined}
              onWelcome={welcome}
            />
          ) : (
            <SeaSecret index={trip.secret} here={trip.phase === 'there'} size={size} insets={insets} onNext={nextPlace} />
          )}
          {trip.phase !== 'returning' && (
            <button className="skip-btn" onClick={() => engineRef.current?.leaveTrip()}>
              自分の海に帰る
            </button>
          )}
        </>
      )}

      {tab === 'diary' && (
        <Diary
          data={data}
          writing={writing}
          draft={draft}
          onDraftChange={setDraft}
          onPost={postDiary}
          onEdit={editDiary}
          onDelete={deleteRecord}
          onAnswer={openAnswer}
        />
      )}
      {tab === 'settings' && (
        <Settings
          onOpening={() => {
            // データには触れず、海だけを見せて案内をはじめから流す
            setToast(null);
            setMode('free');
            setTab('sea');
            setStarted(false);
            setIntroRun((n) => n + 1);
          }}
          data={data}
          onActions={(actions) => setData((d) => ({ ...d, actions }))}
          onRestore={(restored) => {
            // 先に保存できるかを確かめ、できないときは今の内容を残す
            if (!saveData(restored)) return false;
            setData(restored);
            setWinDraft('');
            setDraft('');
            setMessageDrafts({});
            setToast('バックアップの内容に戻しました');
            return true;
          }}
          onClearRecords={() => {
            setData((d) => ({ ...d, diary: [], wins: [], stateRecords: [], careRecords: [], helpRecords: [] }));
            setToast('日記と記録を削除しました');
          }}
          onResetAll={() => {
            setData(createInitialData());
            setWinDraft('');
            setDraft('');
            setMessageDrafts({});
            setToast('すべてのデータを削除しました');
          }}
        />
      )}
      <button
        className={`win-btn win-btn--left ${waiting && started && tab === 'sea' && mode === 'free' && !view && !care ? 'is-visible' : ''}`}
        onClick={() => waiting && openAnswer(waiting.type, waiting.id)}
      >
        <span className="win-btn__icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 19.5C7.2 16 4 13 4 9.4 4 7 5.8 5.2 8 5.2c1.7 0 3.2 1 4 2.5.8-1.5 2.3-2.5 4-2.5 2.2 0 4 1.8 4 4.2 0 3.6-3.2 6.6-8 10.1z"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        気持ちを記録
      </button>

      <button
        className={`win-btn ${started && tab === 'sea' && mode === 'free' && !view && !care ? 'is-visible' : ''}`}
        onPointerDown={onWinDown}
        onPointerMove={onWinMove}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(e) => e.preventDefault()}
        onClick={() => setWinning(true)}
      >
        <span className="win-btn__icon">
          <FishIcon />
        </span>
        できたこと
      </button>

      <TabBar tab={tab} visible={started && !care && !view && mode !== 'voyage' && mode !== 'trip'} onSelect={selectTab} />

      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status">
        {toast}
      </div>

      <Sheet
        open={!!view}
        onClose={closeSheet}
        label={shownView?.name === 'wins' ? 'できたことの一覧' : 'いきものの一覧'}
        slow={shownView?.name === 'list' && shownView.slow}
      >
        {shownView && renderView(shownView)}
      </Sheet>

      <Sheet open={asking} onClose={() => setAsking(false)} label="亀の案内" variant="dialog" solid>
        <TurtleAsk
          actions={data.actions}
          onDone={addWin}
          onUndo={undoWin}
          onChoose={startTrip}
          onClose={() => setAsking(false)}
        />
      </Sheet>

      <Sheet open={winning} onClose={() => setWinning(false)} label="できたこと" variant="dialog" solid>
        <WinForm
          count={data.wins.length}
          text={winDraft}
          onChange={setWinDraft}
          onSubmit={postWin}
          onOpenList={() => {
            setWinning(false);
            setToast(null);
            setView({ name: 'wins' });
          }}
        />
      </Sheet>

      <Sheet open={recalling} onClose={() => setRecalling(false)} label="過去のできたこと" variant="dialog" solid>
        {pastWin && <PastWin win={pastWin} onClose={() => setRecalling(false)} />}
      </Sheet>

      <Sheet open={choosing} onClose={closeNext} label="いま、どうしたいですか" variant="dialog" solid>
        <NextStep onChoose={chooseNext} />
      </Sheet>

      <Sheet open={helping} onClose={() => setHelping(false)} label="振り返り" variant="dialog" dismissible={false} solid>
        {helped && <Reflection names={[shortName(helped.name)]} choices={FEELING_CHOICES} onAnswer={(feeling) => finishHelp(helped, feeling)} />}
      </Sheet>

      <Sheet open={care?.phase === 'reflect'} onClose={() => finishCare(null)} label="振り返り" variant="dialog" dismissible={false} solid>
        {care && <Reflection names={[care.whiteName, care.blackName]} choices={FEELING_CHOICES} onAnswer={finishCare} />}
      </Sheet>

      <Sheet open={!!answering?.open} onClose={closeAnswer} label="気持ちの変化を記録" variant="dialog" solid>
        {answering && answered && (
          <Reflection
            names={answeredNames}
            choices={ANSWER_CHOICES}
            leaveLabel={answering.later ? '今回はやめておく' : '閉じる'}
            onAnswer={finishAnswer}
          />
        )}
      </Sheet>
    </div>
  );
}
