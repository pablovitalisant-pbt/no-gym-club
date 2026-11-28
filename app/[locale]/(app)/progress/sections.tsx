import { ChevronDown, RefreshCw } from 'lucide-react';
import { countImprovedMarkers } from '@/lib/progress/report-helpers';
import { Button } from '@/components/ui/Button';
import type { Database } from '@/lib/supabase/types';

type AssessmentRow = Database['public']['Tables']['assessment_results']['Row'];

/** Minimal t() shape (pass from parent page — never call getTranslations in sub-components). */
interface T {
  (key: string, params?: Record<string, string | number>): string;
}

const EXERCISES = [
  { key: 'max_pushups', label: 'pushups', isSeconds: false },
  { key: 'max_pullups', label: 'pullups', isSeconds: false },
  { key: 'max_squats', label: 'squats', isSeconds: false },
  { key: 'max_dips', label: 'dips', isSeconds: false },
  { key: 'plank_seconds', label: 'plank', isSeconds: true },
] as const;

function formatDateBox(date: Date, locale: string): string {
  const loc = locale === 'es' ? 'es-AR' : 'en-US';
  return date.toLocaleDateString(loc, { month: 'short', day: 'numeric' }).replace(',', '');
}

/** Re-assessment prompt banner (shown when 30+ days since last assessment). */
export function ReassessmentBanner({
  daysAgo,
  reassessHref,
  t,
}: {
  daysAgo: number;
  reassessHref: string;
  t: T;
}) {
  return (
    <section className="flex flex-col justify-between gap-sm rounded bg-surface-800 p-md md:flex-row md:items-center">
      <div className="flex items-start gap-sm">
        <RefreshCw className="mt-1 shrink-0 text-accent" size={20} aria-hidden="true" />
        <div className="space-y-xs">
          <h2 className="font-title text-title text-on-surface">{t('reassessmentLabel')}</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {t('reassessmentPrompt', { days: daysAgo })}
          </p>
        </div>
      </div>
      <Button as="a" href={reassessHref} className="w-full shrink-0 md:w-auto">
        {t('reassessButton')}
      </Button>
    </section>
  );
}

/** Assessment comparison: one row per exercise with current value and signed delta. */
export function ComparisonTable({
  latest,
  previous,
  t,
}: {
  latest: AssessmentRow;
  previous: AssessmentRow | null;
  t: T;
}) {
  if (!previous) return null;

  return (
    <section className="space-y-sm">
      <h2 className="font-title text-title text-on-surface">{t('comparison')}</h2>
      <ul className="divide-y divide-outline-variant rounded bg-surface-800">
        {EXERCISES.map(({ key, label, isSeconds }) => {
          const cur = (latest[key as keyof AssessmentRow] as number) || 0;
          const prev = (previous[key as keyof AssessmentRow] as number) || 0;
          const delta = cur - prev;
          const pct = prev > 0 ? Math.round(((cur - prev) / prev) * 100) : cur > 0 ? 100 : 0;
          const arrow = delta > 0 ? '↑' : delta < 0 ? '↓' : '→';
          const tone =
            delta > 0
              ? 'text-success'
              : delta < 0
                ? 'text-error'
                : 'text-on-surface-variant';
          return (
            <li key={key} className="flex items-center justify-between gap-sm p-sm">
              <span className="font-body-md text-body-md text-on-surface">{t(label)}</span>
              <span className="flex items-baseline gap-sm text-right">
                <span className="font-title text-title tabular-nums text-on-surface">
                  {isSeconds ? `${cur}s` : cur}
                </span>
                <span className={`font-label-bold text-label-bold tabular-nums ${tone}`}>
                  <span aria-hidden="true">{arrow} </span>
                  {pct >= 0 ? '+' : ''}
                  {pct}%
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Collapsed history: one row per assessment, oldest is the baseline. */
export function HistoryList({
  results,
  t,
  locale,
}: {
  results: AssessmentRow[];
  t: T;
  locale: string;
}) {
  if (results.length === 0) return null;

  return (
    <details className="group rounded bg-surface-800">
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-sm p-sm font-title text-title text-on-surface [&::-webkit-details-marker]:hidden">
        {t('historySummary', { count: results.length })}
        <ChevronDown
          className="shrink-0 text-on-surface-variant transition-transform group-open:rotate-180"
          size={18}
          aria-hidden="true"
        />
      </summary>
      <ul className="divide-y divide-outline-variant px-sm pb-sm">
        {results.map((a, i) => {
          const isFirst = i === results.length - 1;
          const nextA = results[i + 1];
          const date = new Date(a.assessed_at!);

          let summary = '';
          if (nextA) {
            const markers = countImprovedMarkers(a, nextA);
            if (markers.improved === markers.total) {
              summary = t('historyImprovedAll', { total: markers.total });
            } else if (markers.improved > markers.declined && markers.improved > 0) {
              summary = t('historyImproved', { count: markers.improved, total: markers.total });
            } else if (markers.declined > markers.improved && markers.improved === 0) {
              summary = t('historyDeclined', { count: markers.declined, total: markers.total });
            } else if (markers.declined > 0 && markers.improved > 0) {
              summary = t('historyMixed', { up: markers.improved, down: markers.declined });
            }
          }

          const name = isFirst
            ? t('historyInitialBaseline')
            : t('historyAssessmentNumber', { number: results.length - i });

          return (
            <li key={a.id} className="flex items-center gap-sm py-sm">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-surface-700 text-center font-label-bold text-label-bold tabular-nums text-on-surface-variant">
                {formatDateBox(date, locale)}
              </div>
              <div>
                <p className="font-label-bold text-label-bold text-on-surface">{name}</p>
                {summary && (
                  <p className="font-body-md text-label-sm text-on-surface-variant">{summary}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
