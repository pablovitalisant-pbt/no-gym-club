'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import CircularTimer from '@/components/session/CircularTimer';
import { displayExerciseName } from '@/lib/exercises/display-name';
import type { FlatExercise } from '@/lib/session/flatten';

export default function RunnerRestScreen({
  restSeconds,
  prescribedRest,
  restDisplay,
  nextEx,
  onSkip,
  resolveName = displayExerciseName,
}: {
  restSeconds: number;
  prescribedRest: number;
  restDisplay: string;
  nextEx: FlatExercise | undefined;
  onSkip: () => void;
  resolveName?: (name: string) => string;
}) {
  const t = useTranslations('session');
  return (
    <div className="flex-grow flex flex-col items-center justify-center relative px-margin-mobile w-full space-y-md">
      <span className="font-label-bold text-label-sm text-on-surface-variant mb-2 tracking-widest">
        {t('rest')}
      </span>

      <div className="relative flex items-center justify-center">
        <CircularTimer remaining={restSeconds} total={prescribedRest} size={340} />
        <p className={`absolute font-display-lg text-display-lg leading-none countdown-glow tabular-nums transition-all ${restSeconds <= 3 ? 'text-positive scale-110' : 'text-primary'}`}>
          {restDisplay}
        </p>
      </div>

      {restSeconds <= 3 && (
        <p className="font-label-bold text-label-sm text-positive">{t('restDone')}</p>
      )}

      {/* Next exercise preview */}
      {nextEx && (
        <div className="bg-surface-800 rounded p-md w-full max-w-sm">
          <p className="font-label-bold text-label-sm text-on-surface-variant mb-1">
            {t('nextExercise')}
          </p>
          <h3 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
            {resolveName(nextEx.exercise)}
          </h3>
          {nextEx.sets != null && nextEx.reps && (
            <p className="font-mono-data text-mono-data text-on-surface mt-2">
              {nextEx.sets}×{nextEx.reps}
              {nextEx.rpe != null && ` · RPE ${nextEx.rpe}`}
            </p>
          )}
        </div>
      )}

      <Button variant="primary" onClick={onSkip}>
        {t('skipRest')}
      </Button>
    </div>
  );
}
