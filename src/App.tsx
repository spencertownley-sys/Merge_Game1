import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { anyLevelById } from './journey/remixes';
import { localDayKey } from './daily/dailyGlow';
import { LAND_STORIES } from './journey/stories';
import { SettingsPanel } from './components/SettingsPanel';
import { ToastHost } from './components/Toast';
import { useSettingsHydration } from './hooks/useSettingsHydration';
import { useTuning } from './store/tuningStore';
import { useUi } from './store/uiStore';

// Pixi, Rapier and the journey content only load when a run or the map is opened, so the
// home screen paints from a small React-only chunk (Lighthouse FCP/LCP).
const GameScreen = lazy(() =>
  import('./components/GameScreen').then((m) => ({ default: m.GameScreen })),
);
const AdminScreen = lazy(() =>
  import('./admin/AdminScreen').then((m) => ({ default: m.AdminScreen })),
);
const JourneyMap = lazy(() =>
  import('./journey/JourneyMap').then((m) => ({ default: m.JourneyMap })),
);
import { useGameStore } from './store/gameStore';
import type { SimLevelConfig } from './engine/types';
import type { LandId } from './types';

declare global {
  interface Window {
    __smoosh?: { game: typeof useGameStore; ui: typeof useUi };
  }
}
/** Dev-only hooks (?debug=..., window.__smoosh). Also kept in the e2e build via .env.e2e. */
const DEBUG_HOOKS = import.meta.env.DEV || import.meta.env.VITE_DEBUG_HOOKS === '1';
if (DEBUG_HOOKS) window.__smoosh = { game: useGameStore, ui: useUi };

function ShaderDebug() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!DEBUG_HOOKS) return; // debug harnesses are tree-shaken out of production
      const { mountShaderTest } = await import('./render/debug/ShaderTestScene');
      if (!cancelled && ref.current) await mountShaderTest(ref.current);
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return <div ref={ref} className="p-4" />;
}

function Router({ debugSim, tuningPanel }: { debugSim?: SimLevelConfig; tuningPanel?: boolean }) {
  const screen = useUi((s) => s.screen);
  const navigate = useUi((s) => s.navigate);
  switch (screen.name) {
    case 'home':
      return <HomeScreen />;
    case 'daily':
      return <GameScreen key={screen.runKey} mode="daily" day={screen.day} debugSim={debugSim} />;
    case 'classic':
      return (
        <GameScreen
          key={screen.runKey}
          mode="classic"
          seed={screen.seed}
          debugSim={debugSim}
          tuningPanel={tuningPanel}
        />
      );
    case 'journey':
      return <JourneyMap playStory={screen.story} />;
    case 'level': {
      const level = anyLevelById(screen.levelId);
      if (!level) return <JourneyMap />;
      return <GameScreen key={screen.runKey} mode="journey" level={level} />;
    }
    case 'settings':
      return <SettingsPanel onClose={() => navigate(screen.from)} />;
    case 'admin':
      return <AdminScreen />;
  }
}

function DeterminismDebug() {
  const [result, setResult] = useState<string>('running…');
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!DEBUG_HOOKS) return;
      try {
        const { runDeterminismCheck } = await import('./render/debug/DeterminismHarness');
        const r = await runDeterminismCheck();
        if (cancelled) return;
        window.__determinism = r;
        setResult(JSON.stringify(r, null, 2));
      } catch (err) {
        window.__determinism = { error: String(err) };
        setResult(`error: ${String(err)}`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return (
    <pre className="p-4 text-xs" data-testid="determinism-result">
      {result}
    </pre>
  );
}

export default function App() {
  useSettingsHydration();
  const hydrateTuning = useTuning((s) => s.hydrate);
  const tuningHydrated = useTuning((s) => s.hydrated);
  const navigate = useUi((s) => s.navigate);
  useEffect(() => {
    void hydrateTuning();
  }, [hydrateTuning]);
  // ?admin=1 opens the admin back end directly (it is also reachable from Home). ?story=1 is
  // a shareable link straight into the Journey intro story; ?story=<land id> plays that
  // land's arrival story, and ?story=finale the ending.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const story = params.get('story');
    if (params.get('admin') === '1') navigate({ name: 'admin' });
    // ?play=daily opens today's Daily Glow (the link a Daily Glow share card points to).
    else if (params.get('play') === 'daily')
      navigate({ name: 'daily', day: localDayKey(), runKey: Date.now() });
    else if (story === '1') navigate({ name: 'journey', story: true });
    else if (story === 'finale') navigate({ name: 'journey', story: 'finale' });
    else if (story === 'starlight') {
      useUi.getState().setJourneyView('starlight');
      navigate({ name: 'journey', story: 'starlight' });
    } else if (story && story in LAND_STORIES)
      navigate({ name: 'journey', story: story as LandId });
  }, [navigate]);
  const [debug] = useState(() =>
    DEBUG_HOOKS ? new URLSearchParams(location.search).get('debug') : null,
  );
  if (debug === 'shader') return <ShaderDebug />;
  if (debug === 'determinism') return <DeterminismDebug />;
  // ?debug=fill (dev only): all tier-5 drops so a run overflows quickly in smoke tests.
  const debugSim: SimLevelConfig | undefined =
    debug === 'fill' ? { spawnBag: [0, 0, 0, 0, 20] } : undefined;
  if (!tuningHydrated)
    return <div className="flex h-full items-center justify-center text-ink-soft">Loading…</div>;
  return (
    <div className="mx-auto h-full w-full max-w-[560px]">
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center text-ink-soft">Loading…</div>
        }
      >
        <Router debugSim={debugSim} tuningPanel={debug === 'tuning'} />
      </Suspense>
      <ToastHost />
    </div>
  );
}
