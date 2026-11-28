'use client';

import { useTranslations } from 'next-intl';
import { Moon, Play } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { exerciseAmount } from '@/components/plan/PlanExerciseList';
import { estimateSessionMinutes, sectionExercises, sessionExercises, SESSION_SECTIONS } from '@/lib/plan/session-summary';
import { resolveDisplayName, type MediaIndex } from '@/lib/exercises/media-index';
import type { PlanDayView } from '@/lib/plan/day-view';

export default function TodayCard({
  view,
  locale,
  mediaIndex = {},
  isCurrent,
  isCompleted,
  startEnabled,
  completing,
  onStart,
  onGoToCurrent,
}: {
  view: PlanDayView;
  locale: string;
  mediaIndex?: MediaIndex;
  isCurrent: boolean;
  isCompleted: boolean;
  startEnabled: boolean;
  completing: boolean;
  onStart?: () => void;
  onGoToCurrent?: () => void;
}) {
  const t = useTranslations('dashboard.plan');
  const th = useTranslations('home');
  if (!view.day) return null;

  if (view.isRest || !view.day.session) {
    return (
      <div className="brutalist-border bg-surface-800 p-md text-center space-y-sm">
        <Moon className="mx-auto text-primary" size={28} />
        <h2 className="font-headline-md text-headline-md text-on-surface">{t('todayRestTitle')}</h2>
        <p className="text-on-surface-variant font-body-md">{t('restBody')}</p>
        <Button as="a" href={`/${locale}/program`} className="w-full">{th('weekCta')}</Button>
      </div>
    );
  }

  const session = view.day.session;
  const minutes = estimateSessionMinutes(session);
  const exercises = sessionExercises(session);

  if (isCompleted) {
    return (
      <div className="brutalist-border bg-surface-800 p-md space-y-sm border-l-4 border-l-success">
        <h2 className="font-headline-md text-headline-md text-on-surface">{t('todayTitle')}</h2>
        <p className="text-on-surface-variant font-body-md">{th('doneBody')}</p>
        <Button as="a" href={`/${locale}/progress`} className="w-full">{th('progressCta')}</Button>
      </div>
    );
  }

  return (
    <div className="brutalist-border bg-surface-800 p-md space-y-sm border-l-4 border-l-primary">
      <span className="inline-block px-3 py-1 bg-surface-900 border border-outline font-label-bold text-label-sm text-primary">
        {t(`dayTypes.${view.day.type}`)}
      </span>
      <h2 className="font-headline-md text-headline-md text-on-surface">{t('todayTitle')}</h2>
      <p className="text-on-surface-variant font-body-md">
        {t('estimatedMinutes', { minutes })} · {t('exerciseCount', { count: exercises.length })}
      </p>
      {isCurrent ? (
        onStart && startEnabled ? (
          <Button onClick={onStart} disabled={completing} iconRight={Play} className="w-full !py-5 !text-body-lg">
            {t('startTraining')}
          </Button>
        ) : (
          <Button disabled iconRight={Play} className="w-full opacity-50">
            {t('startSessionComingSoon')}
          </Button>
        )
      ) : (
        <Button onClick={onGoToCurrent} className="w-full !py-5 !text-body-lg">{t('goToCurrentDay')}</Button>
      )}
      <details className="border-t border-border pt-sm">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center text-label-bold text-text-primary">
          {th('planSummary', { count: exercises.length })}
        </summary>
        <div className="divide-y divide-border">
          {SESSION_SECTIONS.map((section) => {
            const items = sectionExercises(session, section);
            if (!items.length) return null;
            return (
              <section key={section} className="py-xs">
                <h3 className="py-xs font-label-bold text-label-sm text-on-surface-variant">
                  {t(section)}
                </h3>
                <ul className="divide-y divide-border">
                  {items.map((ex, i) => (
                    <li key={i} className="flex items-center justify-between gap-sm py-xs text-label-sm">
                      <span className="text-on-surface">{resolveDisplayName(ex.exercise, locale, mediaIndex)}</span>
                      <span className="shrink-0 whitespace-nowrap text-on-surface-variant">{exerciseAmount(ex)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </details>
    </div>
  );
}
