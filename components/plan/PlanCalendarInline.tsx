'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/components/ui/Button';
import { planDayView } from '@/lib/plan/day-view';
import { needsNextPhase, TOTAL_DAYS } from '@/lib/plan/plan';
import type { PlanRow } from '@/lib/types/plan';
import DayView from './DayView';
import PlanCalendar from './PlanCalendar';
import CreatePlanCard from './CreatePlanCard';
import { completePlanDay, setCurrentPlanDay, startPlanSession } from '@/app/[locale]/(app)/dashboard/plan-actions';

/** Calendario del programa siempre visible + detalle del dia, sin la TodayCard del dashboard. */
export default function PlanCalendarInline({
  locale,
  plan,
  hasAssessment,
  assessmentHref = '/assessment',
  initialDay,
  startEnabled = false,
  generatingMessagesEnabled = false,
}: {
  locale: string;
  plan: PlanRow | null;
  hasAssessment: boolean;
  assessmentHref?: string;
  initialDay?: number | null;
  startEnabled?: boolean;
  generatingMessagesEnabled?: boolean;
}) {
  const t = useTranslations('dashboard.plan');
  const tp = useTranslations('program');
  const router = useRouter();
  const [current, setCurrent] = useState(plan?.current_day_index ?? 0);
  const [viewIdx, setViewIdx] = useState(initialDay ?? plan?.current_day_index ?? 0);
  const [completed, setCompleted] = useState<number[]>(plan?.completed_day_indexes ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  if (!hasAssessment) {
    return (
      <div className="brutalist-border bg-surface-800 p-md text-center space-y-sm">
        <h2 className="font-headline-md text-headline-md text-on-surface">{t('assessmentTitle')}</h2>
        <p className="text-on-surface-variant font-body-md">{t('assessmentBody')}</p>
        <Link href={assessmentHref} className="inline-block">
          <Button>{t('assessmentCta')}</Button>
        </Link>
      </div>
    );
  }

  if (!plan || plan.plan_data.phases.length === 0) {
    return <CreatePlanCard messagesEnabled={generatingMessagesEnabled} />;
  }

  const planId = plan.id;
  const view = planDayView(plan.plan_data, viewIdx, locale);
  const nextPhase = needsNextPhase(plan.plan_data, { current_day_index: current, completed_day_indexes: completed });

  async function handleSetCurrent() {
    setBusy(true);
    setError(false);
    const res = await setCurrentPlanDay(planId, viewIdx);
    setBusy(false);
    if (!res.success) return setError(true);
    setCurrent(res.current_day_index);
    router.refresh();
  }

  async function handleStart() {
    setBusy(true);
    setError(false);
    const res = await startPlanSession(planId, viewIdx);
    setBusy(false);
    if (!res.success) return setError(true);
    router.push(`/session/${res.sessionId}`);
  }

  async function handleComplete() {
    setBusy(true);
    setError(false);
    const res = await completePlanDay(planId, viewIdx);
    setBusy(false);
    if (!res.success) return setError(true);
    setCurrent(res.current_day_index);
    setCompleted(res.completed_day_indexes);
    setViewIdx(res.current_day_index);
    router.refresh();
  }

  return (
    <div className="space-y-lg">
      <PlanCalendar
        inline
        plan={plan.plan_data}
        viewedIdx={viewIdx}
        currentDayIndex={current}
        completedDayIndexes={completed}
        locale={locale}
        onSelect={setViewIdx}
      />
      <section aria-label={tp('detailTitle')} className="space-y-md">
        <DayView
          view={view}
          idx={viewIdx}
          currentDayIndex={current}
          completedDayIndexes={completed}
          locale={locale}
          onGoToCurrent={() => setViewIdx(current)}
          onPrev={() => setViewIdx((i) => Math.max(0, i - 1))}
          onNext={() => setViewIdx((i) => Math.min(TOTAL_DAYS - 1, i + 1))}
          onComplete={handleComplete}
          onSetCurrent={handleSetCurrent}
          onStart={startEnabled ? handleStart : undefined}
          completing={busy}
        />
        {nextPhase && (
          <CreatePlanCard phaseIndex={plan.plan_data.phases.length} messagesEnabled={generatingMessagesEnabled} />
        )}
        {error && <p className="text-error font-body-md">{t('actionError')}</p>}
        <p className="text-label-sm text-on-surface-variant">
          {t('completedCount', { done: completed.length, total: TOTAL_DAYS })}
        </p>
      </section>
    </div>
  );
}
