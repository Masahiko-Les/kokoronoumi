import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { OceanEngine, type OceanMode } from './ocean/engine';
import { boundaryY, type Insets } from './ocean/layout';
import { createInitialData, hasSeenIntro, loadData, markIntroSeen, newId, saveData } from './storage';
import type { AppData, Creature, CreatureKind, Feeling } from './types';
import { Intro } from './components/Intro';
import { StateOverlay } from './components/StateOverlay';
import { Sheet } from './components/Sheet';
import { CreatureList } from './components/CreatureList';
import { CreatureDetail } from './components/CreatureDetail';
import { CreatureForm, type CreatureDraft } from './components/CreatureForm';
import { Reflection } from './components/Reflection';
import { About } from './components/About';

type View =
  | { name: 'list'; kind: CreatureKind; slow?: boolean }
  | { name: 'detail'; id: string }
  | { name: 'form'; kind: CreatureKind; editId?: string; careFor?: string; back: View }
  | { name: 'about' };

/** 割合を受け止める言葉を見せてから、一覧へ移るまでの時間 */
const CONFIRM_MS = 3200;

interface CareSession {
  blackId: string;
  whiteId: string;
  blackName: string;
  whiteName: string;
  whiteContent: string;
  phase: 'swimming' | 'reflect';
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  // 案内は初めて開いたときだけ。2回目からはすぐに海を見せる
  const [showIntro] = useState(() => !hasSeenIntro());
  const [started, setStarted] = useState(!showIntro);
  const [mode, setMode] = useState<OceanMode>('free');
  const [view, setViewState] = useState<View | null>(null);
  const [lastView, setLastView] = useState<View | null>(null);
  const setView = useCallback((v: View | null) => {
    setViewState(v);
    if (v) setLastView(v);
  }, []);
  const [care, setCare] = useState<CareSession | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [insets, setInsets] = useState<Insets>({ top: 0, bottom: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const insetProbe = useRef<HTMLDivElement>(null);
  const engineRef = useRef<OceanEngine | null>(null);
  const tap = useRef<{ x: number; y: number; t: number; id: number } | null>(null);

  // ---- 永続化
  useEffect(() => {
    saveData(data);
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
  }, [data.creatures, started]);
  useEffect(() => {
    engineRef.current?.setWhite(data.white);
  }, [data.white]);
  useEffect(() => {
    engineRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    if (!toast) return;
    const tm = window.setTimeout(() => setToast(null), 5200);
    return () => window.clearTimeout(tm);
  }, [toast]);

  // ---- 割合が決まったら、言葉を見せたあと一覧へゆっくり移る
  useEffect(() => {
    if (!confirmed) return;
    const tm = window.setTimeout(() => {
      setConfirmed(false);
      setView({ name: 'list', kind: 'white', slow: true });
    }, CONFIRM_MS);
    return () => window.clearTimeout(tm);
  }, [confirmed, setView]);

  const lineY = boundaryY(size.h, insets, data.white);

  // ---- 海へのタップ
  const onStageDown = (e: React.PointerEvent) => {
    tap.current = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  };
  const onStageUp = (e: React.PointerEvent) => {
    const s = tap.current;
    tap.current = null;
    if (!s || s.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 12 || performance.now() - s.t > 600) return;
    if (view || care || confirmed) return;
    if (mode === 'free') {
      setMode('state');
      return;
    }
    if (mode === 'state') {
      const rect = stageRef.current?.getBoundingClientRect();
      const y = e.clientY - (rect?.top ?? 0);
      if (y < lineY - 20) setView({ name: 'list', kind: 'white' });
      else if (y > lineY + 20) setView({ name: 'list', kind: 'black' });
    }
  };

  // ---- 境界線
  const onRatioChange = useCallback((white: number) => {
    setData((d) => ({ ...d, white }));
  }, []);
  const onRatioCommit = useCallback((white: number, changed: boolean) => {
    if (!changed) return;
    const now = new Date().toISOString();
    setData((d) => ({
      ...d,
      white,
      whiteUpdatedAt: now,
      stateRecords: [...d.stateRecords, { id: newId('s'), white, recordedAt: now }],
    }));
  }, []);

  const onRatioGrab = useCallback(() => {
    setConfirmed(false);
    setToast(null);
  }, []);
  const onRatioConfirm = useCallback(() => {
    setToast(null);
    setConfirmed(true);
  }, []);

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

  // ---- 寄り添い
  const startCare = (black: Creature, white: Creature) => {
    setView(null);
    setMode('care');
    setCare({
      blackId: black.id,
      whiteId: white.id,
      blackName: black.name,
      whiteName: white.name,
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
    setMode('state');
    setToast('必要なら、境界線を動かして今の気持ちに合わせてみてください');
  };

  const closeSheet = useCallback(() => setView(null), [setView]);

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
                  startCare(black, saved);
                  return;
                }
              }
              setView(v.editId ? { name: 'detail', id: saved.id } : { name: 'list', kind: saved.kind });
            }}
          />
        );
      }
      case 'about':
        return (
          <About
            stateRecords={data.stateRecords}
            careRecords={data.careRecords}
            onClose={closeSheet}
            onReset={() => {
              setData(createInitialData());
              setView(null);
              setMode('free');
            }}
          />
        );
    }
  };

  const shownView = view ?? lastView;

  return (
    <div className={`app mode-${mode}`}>
      <div ref={insetProbe} className="inset-probe" aria-hidden="true" />
      <div
        ref={stageRef}
        className="stage"
        onPointerDown={onStageDown}
        onPointerUp={onStageUp}
        onPointerCancel={() => (tap.current = null)}
      >
        <canvas ref={canvasRef} className="ocean-canvas" />
      </div>

      {showIntro && (
        <Intro
          leaving={started}
          onFinish={() => {
            markIntroSeen();
            setStarted(true);
          }}
        />
      )}

      <StateOverlay
        visible={mode === 'state' && !view}
        white={data.white}
        lineY={lineY}
        height={size.h}
        insets={insets}
        onChange={onRatioChange}
        onCommit={onRatioCommit}
        confirmed={confirmed}
        onGrab={onRatioGrab}
        onConfirm={onRatioConfirm}
      />

      <button
        className={`corner-btn corner-btn--left ${mode === 'state' && !view ? 'is-visible' : ''}`}
        onClick={() => {
          setConfirmed(false);
          setView({ name: 'about' });
        }}
        aria-label="この海について・記録"
        tabIndex={mode === 'state' ? 0 : -1}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.1" />
          <path d="M12 11v5.5M12 7.6v.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>

      <button
        className={`corner-btn corner-btn--right ${mode === 'state' && !view ? 'is-visible' : ''}`}
        onClick={() => {
          setConfirmed(false);
          setMode('free');
        }}
        aria-label="生物たちを自由に泳がせる"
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

      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status">
        {toast}
      </div>

      <Sheet
        open={!!view}
        onClose={closeSheet}
        label="生物の一覧"
        slow={shownView?.name === 'list' && shownView.slow}
      >
        {shownView && renderView(shownView)}
      </Sheet>

      <Sheet open={care?.phase === 'reflect'} onClose={() => finishCare(null)} label="振り返り" variant="dialog" dismissible={false}>
        {care && <Reflection blackName={care.blackName} whiteName={care.whiteName} onAnswer={finishCare} />}
      </Sheet>
    </div>
  );
}
