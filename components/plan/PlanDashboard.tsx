'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from '@/i18n/navigation';
import { Button } from '@/components/ui/Button';
import { planDayView } from '@/lib/plan/day-view';
import type { PlanRow } from '@/lib/types/plan';
export type { PlanRow };
import type { MediaIndex } from '@/lib/exercises/media-index';
import DayView from './DayView';
import WeekStrip from './WeekStrip';
import CreatePlanCard from './CreatePlanCard';
import { startPlanSession } from '@/app/[locale]/(app)/dashboard/plan-actions';

export default function PlanDashboard({
  locale,
  plan,
  hasAssessment,
  assessmentHref = '/assessment',
  startEnabled = false, mediaIndex = {}, generatingMessagesEnabled = false,
}: {
  locale: string;
  plan: PlanRow | null;
  hasAssessment: boolean;
  assessmentHref?: string;
  startEnabled?: boolean;
  mediaIndex?: MediaIndex; generatingMessagesEnabled?: boolean;
}) {
  const t = useTranslations('dashboard.plan');
  const th = useTranslations('home');
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  if (!hasAssessment) {
    return (
      <div className="brutalist-border bg-surface-800 p-md text-center space-y-sm">
        <h2 className="font-headline-md text-headline-md text-on-surface">{t('assessmentTitle')}</h2>
        <p className="text-on-surface-variant font-body-md">{t('assessmentBody')}</p>
        <Link href={assessmentHref} className="inline-block"><Button>{t('assessmentCta')}</Button></Link>
      </div>
    );
  }

  if (!plan || plan.plan_data.phases.length === 0) {
    return <CreatePlanCard messagesEnabled={generatingMessagesEnabled} />;
  }

  const planId = plan.id;
  const current = plan.current_day_index;
  const completed = plan.completed_day_indexes;
  const view = planDayView(plan.plan_data, current, locale);
  const isCompleted = completed.includes(current);

  async function handleStart() {
    setBusy(true);
    setError(false);
    const res = await startPlanSession(planId, current);
    setBusy(false);
    if (!res.success) {
      setError(true);
      return;
    }
    router.push(`/session/${res.sessionId}`);
  }

  return (
    <div className="space-y-md">
      <DayView
        view={view}
        idx={current}
        currentDayIndex={current}
        completedDayIndexes={completed}
        locale={locale}
        mediaIndex={mediaIndex}
        todayCard
        onStart={startEnabled && !isCompleted ? handleStart : undefined}
        completing={busy}
      />
      <WeekStrip
        plan={plan.plan_data}
        currentDayIndex={current}
        completedDayIndexes={completed}
        locale={locale}
      />
      <Link href={`/${locale}/program`} className="inline-block text-label-bold text-text-muted underline">
        {th('programLink')}
      </Link>
      {error && (
        <div className="flex flex-wrap items-center gap-sm">
          <p className="text-error font-body-md">{t('actionError')}</p>
          <Button variant="ghost" onClick={handleStart}>{th('retry')}</Button>
        </div>
      )}
    </div>
  );
}
