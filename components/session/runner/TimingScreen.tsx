'use client';

import { useTranslations } from 'next-intl';
import CircularTimer from '@/components/session/CircularTimer';
import { displayExerciseName } from '@/lib/exercises/display-name';
import type { FlatExercise } from '@/lib/session/flatten';

export default function TimingScreen({
  side,
  timingSeconds,
  current,
  nextEx,
  resolveName = displayExerciseName,
}: {
  side: 1 | 2 | null;
  timingSeconds: number;
  current: FlatExercise | undefined;
  nextEx: FlatExercise | undefined;
  resolveName?: (name: string) => string;
}) {
  const t = useTranslations('session');
  return (
    <div className="flex-grow flex flex-col items-center justify-center text-center px-margin-mobile">
      <p className="font-label-bold text-label-sm text-on-surface-variant mb-md">
        {t('timer')}
      </p>

      {side != null && (
        <p className="font-label-sm text-label-sm text-on-surface-variant mb-1">
          {t('side', { n: side })}
        </p>
      )}

      <div className="relative flex items-center justify-center">
        <CircularTimer remaining={timingSeconds} total={current?.duration_seconds ?? 0} size={340} />
        <p className="absolute font-display-lg text-display-lg leading-none text-primary countdown-glow tabular-nums">
          {timingSeconds}
        </p>
      </div>

      <p className="font-headline-md text-headline-md text-on-surface mt-md">
        {current && resolveName(current.exercise)}
      </p>

      {nextEx && (
        <p className="font-body-md text-body-md text-on-surface-variant mt-sm">
          {t('nextExercise')}: <span className="text-on-surface font-medium">{resolveName(nextEx.exercise)}</span>
        </p>
      )}
    </div>
  );
}
