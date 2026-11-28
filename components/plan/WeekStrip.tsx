'use client';

import { useTranslations } from 'next-intl';
import { buildCalendar } from '@/lib/plan/calendar';
import { dayInfo } from '@/lib/plan/plan';
import type { PlanData } from '@/lib/types/plan';

export default function WeekStrip({
  plan,
  currentDayIndex,
  completedDayIndexes,
  locale,
}: {
  plan: PlanData;
  currentDayIndex: number;
  completedDayIndexes: number[];
  locale: string;
}) {
  const t = useTranslations('home');
  const week = dayInfo(currentDayIndex).week;
  const cells = buildCalendar(plan, currentDayIndex, completedDayIndexes, locale)
    .flatMap((block) => block.cells)
    .filter((cell) => cell.week === week);

  function status(cell: (typeof cells)[number]): string {
    if (cell.current) return t('statusCurrent');
    if (cell.completed) return t('statusDone');
    if (cell.rest) return t('statusRest');
    return t('statusPending');
  }

  return (
    <section aria-label={t('weekTitle')} className="space-y-xs">
      <h2 className="font-label-bold text-label-sm text-text-muted">{t('weekTitle')}</h2>
      <ol className="grid grid-cols-7 gap-xs">
        {cells.map((cell) => {
          const label = t('cellAria', {
            week: cell.week,
            day: cell.weekday + 1,
            status: status(cell),
          });
          const tone = cell.current
            ? 'border-accent text-accent'
            : cell.completed
              ? 'border-success text-success'
              : 'border-border text-text-muted';
          return (
            <li key={cell.idx}>
              <a
                href={`/${locale}/program?day=${cell.idx}`}
                aria-label={label}
                aria-current={cell.current ? 'step' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center border bg-surface-800 text-label-sm ${tone}`}
              >
                <span aria-hidden="true">{cell.weekday + 1}</span>
                <span className="sr-only">{status(cell)}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
