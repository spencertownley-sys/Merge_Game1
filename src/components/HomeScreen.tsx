// Home / main menu (UI_UX_NOTES.md §3): get into a run fast. Play Classic is the primary
// CTA; Journey and Settings below. "My Skins" arrives with Phase 1.5, not here.

import { useEffect, useState } from 'react';
import { BRAND_NAME } from '../config/brand';
import { runRepository, type DailyStats } from '../persistence/RunRepository';
import { dailyLand, dayLabel, dayNumber, localDayKey } from '../daily/dailyGlow';
import { landDef } from '../journey/lands';
import { newRunSeed, useUi } from '../store/uiStore';
import { TierChip } from './HUD';

export function HomeScreen() {
  const navigate = useUi((s) => s.navigate);
  const [best, setBest] = useState<number | null>(null);
  const [titleTaps, setTitleTaps] = useState(0);
  // Today's Daily Glow, fixed for as long as this screen is open.
  const [today] = useState(() => localDayKey());
  const [daily, setDaily] = useState<DailyStats | null>(null);

  useEffect(() => {
    let live = true;
    runRepository
      .getBestScore('classic')
      .then((b) => live && setBest(b))
      .catch(() => live && setBest(0));
    runRepository
      .getDailyStats(dayNumber(today))
      .then((d) => live && setDaily(d))
      .catch(() => live && setDaily({ todayBest: 0, todayRuns: 0, daysPlayed: 0 }));
    return () => {
      live = false;
    };
  }, [today]);

  return (
    <div className="flex h-full flex-col items-center justify-between px-6 py-8">
      <div className="flex flex-col items-center gap-3 pt-6 text-center">
        <div className="flex gap-2" aria-hidden>
          {[1, 3, 5, 7, 9].map((t) => (
            <TierChip key={t} tier={t} size={28 + t * 2} />
          ))}
        </div>
        <h1
          className="font-display text-5xl font-bold tracking-tight text-ink select-none"
          onClick={() => {
            // Hidden admin entry: tap the title five times.
            const n = titleTaps + 1;
            setTitleTaps(n);
            if (n >= 5) {
              setTitleTaps(0);
              navigate({ name: 'admin' });
            }
          }}
        >
          {BRAND_NAME}
        </h1>
        <p className="max-w-xs text-sm text-ink-soft">
          Gather the scattered light. Merge motes into brighter ones and bring colour back to the
          lands.
        </p>
        <div
          className="card mt-2 flex min-w-40 flex-col items-center px-5 py-2"
          data-testid="best-score"
          aria-busy={best === null}
        >
          <span className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
            Best score
          </span>
          {best === null ? (
            <span className="mt-1 h-7 w-16 animate-pulse rounded bg-ink/10" />
          ) : (
            <span className="font-display text-2xl font-bold tabular-nums">{best}</span>
          )}
        </div>
      </div>

      <div className="flex w-full max-w-xs flex-col gap-3">
        <button
          type="button"
          className="btn-primary w-full text-xl"
          onClick={() => navigate({ name: 'classic', seed: newRunSeed(), runKey: Date.now() })}
          data-testid="play-classic"
        >
          Play Classic
        </button>
        <button
          type="button"
          className="btn-secondary w-full flex-col gap-0 py-2"
          onClick={() => navigate({ name: 'daily', day: today, runKey: Date.now() })}
          data-testid="play-daily"
        >
          <span>✦ Daily Glow</span>
          <span className="font-body text-xs font-semibold text-ink-soft">
            {dayLabel(today)} · {landDef(dailyLand(today)).name}
            {daily && (daily.todayRuns > 0 ? ` · today's best ${daily.todayBest}` : ' · new today')}
          </span>
        </button>
        <button
          type="button"
          className="btn-secondary w-full"
          onClick={() => navigate({ name: 'journey' })}
        >
          Journey
        </button>
        {daily && daily.daysPlayed > 0 && (
          <p className="text-center text-xs text-ink-soft" data-testid="days-played">
            You've played the Daily Glow on {daily.daysPlayed}{' '}
            {daily.daysPlayed === 1 ? 'day' : 'days'}.
          </p>
        )}
        <button
          type="button"
          className="btn-ghost w-full"
          onClick={() => navigate({ name: 'settings', from: { name: 'home' } })}
        >
          Settings
        </button>
      </div>
    </div>
  );
}
