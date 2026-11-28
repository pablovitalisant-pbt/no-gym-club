type T = (key: string, params?: Record<string, string | number>) => string;

function formatDateRange(weekStart: Date, locale: string): string {
  const loc = locale === 'es' ? 'es-AR' : 'en-US';
  const start = weekStart.toLocaleDateString(loc, { month: 'short', day: 'numeric' });
  const end = new Date(weekStart);
  end.setDate(end.getDate() + 6);
  const endStr = end.toLocaleDateString(loc, { month: 'short', day: 'numeric', year: 'numeric' });
  return `${start} — ${endStr}`;
}

/** Weekly hero: sessions this week as the single protagonist number. */
export function WeekHero({ sessions, weekStart, locale, t }: {
  sessions: number; weekStart: Date; locale: string; t: T;
}) {
  return (
    <section className="min-w-0 space-y-xs">
      <p className="font-display-lg text-display-lg tabular-nums text-on-surface">{sessions}</p>
      <p className="font-title text-title text-on-surface">{t('hero.sessions')}</p>
      <p className="font-body-md text-body-md text-on-surface-variant">
        {t('hero.range', { range: formatDateRange(weekStart, locale) })}
      </p>
    </section>
  );
}

/** Weekly metrics: RPE / sets / days as a three-row definition list. */
export function WeekMetrics({ rpe, sets, days, t }: {
  rpe: number | null; sets: number; days: number; t: T;
}) {
  const rows = [
    { label: t('metrics.rpe'), value: rpe != null ? rpe.toFixed(1) : '—' },
    { label: t('metrics.sets'), value: sets },
    { label: t('metrics.days'), value: `${days}/7` },
  ];
  return (
    <dl className="divide-y divide-outline-variant rounded bg-surface-800">
      {rows.map(({ label, value }) => (
        <div key={label} className="flex items-center justify-between gap-sm p-sm">
          <dt className="font-body-md text-body-md text-on-surface-variant">{label}</dt>
          <dd className="font-title text-title tabular-nums text-on-surface">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
