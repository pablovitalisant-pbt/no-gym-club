'use client';

import { CheckCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { SessionData } from '@/lib/types/session';
import { sessionOutcome } from '@/lib/session/entry';

interface Props {
  session: SessionData;
  rpe: number | null;
  planDayIndex?: number | null;
}

/** Pantalla de sesión guardada: check grande y resumen del día. */
export default function SessionDoneScreen({ session, rpe, planDayIndex = null }: Props) {
  const t = useTranslations('session');
  const out = sessionOutcome(session, rpe, planDayIndex);
  const backHref = planDayIndex != null ? `/dashboard?day=${planDayIndex}` : '/dashboard';

  return (
    <div className="max-w-lg mx-auto min-h-screen flex flex-col items-center justify-center text-center px-margin-mobile py-xl space-y-md bg-background text-on-surface">
      <CheckCircle size={96} strokeWidth={2} className="text-success" aria-hidden="true" />

      <h1 className="font-headline-lg text-headline-lg break-words text-on-surface">
        {t('doneTitle')}
      </h1>

      <div className="w-full max-w-sm border border-outline-variant bg-surface-800 rounded p-md space-y-sm font-body-lg text-body-lg text-on-surface">
        <p>{t('doneExerciseCount', { count: out.exerciseCount })}</p>
        <p>{t('doneMinutes', { minutes: out.minutes })}</p>
        {out.rpe != null && <p>{t('doneRpeLabel')}: {out.rpe}/10</p>}
        {out.dayNumber != null && (
          <p>{t('doneDay', { day: out.dayNumber, total: out.totalDays })}</p>
        )}
      </div>

      <Link
        href={backHref}
        className="flex items-center justify-center w-full max-w-sm min-h-[64px] rounded bg-control-bg text-control-fg font-label-bold text-title"
      >
        {t('backToPanel')}
      </Link>
    </div>
  );
}
