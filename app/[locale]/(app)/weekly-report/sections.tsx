import type { DayMarker } from '@/lib/progress/report-helpers';

interface T { (key: string, params?: Record<string, string | number>): string; }

const DAY_KEYS: Record<string, string> = {
  Mon: 'mon', Tue: 'tue', Wed: 'wed', Thu: 'thu', Fri: 'fri', Sat: 'sat', Sun: 'sun',
};

const MUSCLE_KEYS: Record<string, string> = {
  push: 'push', pull: 'pull', legs: 'legs', core: 'core', cardio: 'cardio', mobility: 'mobility',
};

function arrow(direction: 'up' | 'down' | 'flat' | string): string {
  return direction === 'up' ? '↑' : direction === 'down' ? '↓' : '→';
}

function deltaTone(direction: 'up' | 'down' | 'flat' | string): string {
  return direction === 'up' ? 'text-success' : direction === 'down' ? 'text-error' : 'text-on-surface-variant';
}

export function ConsistencyPanel({
  trainedDays,
  trainedRatio,
  consistencyDelta,
  dayMarkers,
  t,
}: {
  trainedDays: number;
  trainedRatio: number;
  consistencyDelta: { delta: number; direction: string; label: string } | null;
  dayMarkers: DayMarker[];
  t: T;
}) {
  return (
    <section className="space-y-sm rounded bg-surface-800 p-md">
      <div className="flex items-end justify-between gap-sm">
        <div className="min-w-0">
          <p className="font-label-sm text-label-sm text-on-surface-variant">{t('consistency')}</p>
          <p className="flex items-baseline gap-xs font-headline-md text-headline-md tabular-nums text-on-surface">
            <span>{`${trainedDays}/7`}</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">{`${trainedRatio}%`}</span>
          </p>
        </div>
        {consistencyDelta && (
          <div className="shrink-0 text-right">
            <p className={`font-title text-title tabular-nums ${deltaTone(consistencyDelta.direction)}`}>
              <span aria-hidden="true">{arrow(consistencyDelta.direction)}</span>{' '}
              {consistencyDelta.label}
            </p>
            <p className="font-label-sm text-label-sm text-on-surface-variant">{t('vsLastWeek')}</p>
          </div>
        )}
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={trainedRatio}
        aria-label={t('progressAria', { label: t('consistency'), value: trainedRatio })}
        className="h-2 w-full overflow-hidden rounded bg-surface-700"
      >
        <div className="h-full rounded bg-primary" style={{ width: `${trainedRatio}%` }} />
      </div>
      <div className="flex justify-between gap-xs font-label-sm text-label-sm text-on-surface-variant">
        {dayMarkers.map((m) => (
          <span
            key={m.day}
            className={m.isFuture ? 'opacity-30' : m.trained ? 'text-on-surface' : ''}
          >
            {t(`days.short.${DAY_KEYS[m.day] ?? 'mon'}`)}
          </span>
        ))}
      </div>
    </section>
  );
}

export function TrendAnalysis({
  sessionsCompleted,
  prevSessionsCount,
  averageRpe,
  prevAvg,
  rpeDiff,
  t,
}: {
  sessionsCompleted: number;
  prevSessionsCount: number;
  averageRpe: number | null;
  prevAvg: number | null;
  rpeDiff: number | null;
  t: T;
}) {
  if (sessionsCompleted === 0) return null;

  const sessionsDiff = sessionsCompleted - prevSessionsCount;
  const sessionsSign = sessionsCompleted > prevSessionsCount ? '+' : '';

  return (
    <section className="space-y-sm">
      <h3 className="font-title text-title text-on-surface">{t('previousWeek')}</h3>
      <dl className="divide-y divide-outline-variant rounded bg-surface-800">
        <div className="flex items-center justify-between gap-sm p-sm">
          <dt className="min-w-0 font-body-md text-body-md text-on-surface">
            <span className="block">{t('sessionsThisWeek')}</span>
            <span className="block font-label-sm text-label-sm text-on-surface-variant">
              {`${t('previous')}: ${prevSessionsCount}`}
            </span>
          </dt>
          <dd className="flex shrink-0 items-center gap-xs font-title text-title tabular-nums text-on-surface">
            {sessionsCompleted}
            {prevSessionsCount > 0 && (
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                <span aria-hidden="true">{arrow(sessionsDiff > 0 ? 'up' : sessionsDiff < 0 ? 'down' : 'flat')}</span>{' '}
                {`${sessionsSign}${sessionsDiff}`}
              </span>
            )}
          </dd>
        </div>
        {averageRpe && (
          <div className="flex items-center justify-between gap-sm p-sm">
            <dt className="min-w-0 font-body-md text-body-md text-on-surface">
              <span className="block">{t('averageRpe')}</span>
              <span className="block font-label-sm text-label-sm text-on-surface-variant">
                {`${t('previous')}: ${prevAvg?.toFixed(1) || '—'}`}
              </span>
            </dt>
            <dd className="flex shrink-0 items-center gap-xs font-title text-title tabular-nums text-on-surface">
              {averageRpe.toFixed(1)}
              {rpeDiff != null && (
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  <span aria-hidden="true">{arrow(rpeDiff > 0 ? 'up' : rpeDiff < 0 ? 'down' : 'flat')}</span>{' '}
                  {`${rpeDiff > 0 ? '+' : ''}${rpeDiff.toFixed(1)}`}
                </span>
              )}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

export function MuscleDistribution({
  entries,
  t,
}: {
  entries: [string, number, number][]; // [group, count, percentage]
  t: T;
}) {
  if (entries.length === 0) return null;

  return (
    <section className="space-y-sm">
      <h3 className="font-title text-title text-on-surface">{t('muscleDistribution')}</h3>
      <div className="space-y-md">
        {entries.map(([group, , pct]) => {
          const label = t(`muscle.${MUSCLE_KEYS[group] ?? 'other'}`);
          return (
            <div key={group} className="space-y-xs">
              <div className="flex justify-between gap-sm font-body-md text-body-md text-on-surface">
                <span className="min-w-0 break-words">{label}</span>
                <span className="shrink-0 tabular-nums text-on-surface-variant">{`${pct}%`}</span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                aria-label={t('progressAria', { label, value: pct })}
                className="h-2 w-full overflow-hidden rounded bg-surface-700"
              >
                <div className="h-full rounded bg-primary" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
