'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import type { PushupVariant } from '@/lib/assessment/validate';
import type { WalkRangeKey } from '@/lib/assessment/test-flow';
import type { useStopwatch } from './useStopwatch';

export interface Answers {
  pushup: PushupVariant;
  pushupReps: string;
  sit: string;
  plankType: 'knee' | 'full';
  plankSeconds: string;
  hang: string;
  pullups: string;
  walk: WalkRangeKey | null;
}

type Set = <K extends keyof Answers>(key: K, value: Answers[K]) => void;
type Stopwatch = ReturnType<typeof useStopwatch>;

const VARIANTS: PushupVariant[] = ['floor', 'knee', 'incline', 'wall', 'none'];
const WALKS: WalkRangeKey[] = ['0', '5', '10', '20', '30'];

const inputClass =
  'w-full rounded border border-outline bg-surface-900 px-4 py-4 text-center font-display-lg text-headline-lg text-primary outline-none focus:border-primary-container';

const optionCls = (selected: boolean) =>
  `flex min-h-[56px] items-center justify-center rounded border p-4 text-center font-label-bold text-label-sm transition-colors ${
    selected
      ? 'border-2 border-accent bg-primary-container text-on-primary-container'
      : 'border border-border bg-surface-800 text-on-surface hover:bg-surface-700'
  }`;

export function TestStepBody({
  step, answers, set, timers,
}: {
  step: string;
  answers: Answers;
  set: Set;
  timers: { sit: Stopwatch; plank: Stopwatch; hang: Stopwatch };
}) {
  const t = useTranslations('assessment.test');

  function Timer({ s }: { s: Stopwatch }) {
    return (
      <div className="flex items-center gap-3">
        <span className="font-mono-data tabular-nums text-headline-lg text-on-surface">{s.seconds}</span>
        <span className="font-body-md text-body-md text-on-surface-variant">{t('seconds')}</span>
        {!s.running ? (
          <Button type="button" variant="secondary" onClick={s.start}>{t('start')}</Button>
        ) : (
          <Button type="button" variant="ghost" onClick={s.stop}>{t('stop')}</Button>
        )}
      </div>
    );
  }

  if (step === 'pushup') {
    return (
      <section className="space-y-md">
        <h3 className="font-label-bold text-label-bold text-primary">{t('pushupTitle')}</h3>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('pushupHint')}</p>
        <div className="grid grid-cols-2 gap-base">
          {VARIANTS.map((v) => (
            <button key={v} type="button" aria-pressed={answers.pushup === v} onClick={() => set('pushup', v)}
              className={optionCls(answers.pushup === v)}>
              {t(`pushup_${v}`)}
            </button>
          ))}
        </div>
        {answers.pushup !== 'none' && (
          <label className="block font-label-bold text-label-sm text-on-surface-variant">
            {t('reps')}
            <input type="number" min={0} value={answers.pushupReps} onChange={(e) => set('pushupReps', e.target.value)} className={`mt-2 ${inputClass}`} placeholder="0" />
          </label>
        )}
      </section>
    );
  }

  if (step === 'sit') {
    return (
      <section className="space-y-md">
        <h3 className="font-label-bold text-label-bold text-primary">{t('sitTitle')}</h3>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('sitHint')}</p>
        <Timer s={timers.sit} />
        <label className="block font-label-bold text-label-sm text-on-surface-variant">
          {t('sitResult')}
          <input type="number" min={0} value={answers.sit} onChange={(e) => set('sit', e.target.value)} className={`mt-2 ${inputClass}`} placeholder="0" />
        </label>
      </section>
    );
  }

  if (step === 'plank') {
    return (
      <section className="space-y-md">
        <h3 className="font-label-bold text-label-bold text-primary">{t('plankTitle')}</h3>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('plankHint')}</p>
        <div className="grid grid-cols-2 gap-base">
          {(['knee', 'full'] as const).map((p) => (
            <button key={p} type="button" aria-pressed={answers.plankType === p} onClick={() => set('plankType', p)}
              className={optionCls(answers.plankType === p)}>
              {p === 'knee' ? t('plankKnee') : t('plankFull')}
            </button>
          ))}
        </div>
        <Timer s={timers.plank} />
        <label className="block font-label-bold text-label-sm text-on-surface-variant">
          {t('manualSeconds')}
          <input type="number" min={0} value={answers.plankSeconds} onChange={(e) => set('plankSeconds', e.target.value)} className={`mt-2 ${inputClass}`} placeholder="0" />
        </label>
      </section>
    );
  }

  if (step === 'hang') {
    return (
      <section className="space-y-md">
        <h3 className="font-label-bold text-label-bold text-primary">{t('hangTitle')}</h3>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('hangHint')}</p>
        <Timer s={timers.hang} />
        <label className="block font-label-bold text-label-sm text-on-surface-variant">
          {t('manualSeconds')}
          <input type="number" min={0} value={answers.hang} onChange={(e) => set('hang', e.target.value)} className={`mt-2 ${inputClass}`} placeholder="0" />
        </label>
      </section>
    );
  }

  if (step === 'pullup') {
    return (
      <section className="space-y-md">
        <h3 className="font-label-bold text-label-bold text-primary">{t('pullupTitle')}</h3>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('pullupHint')}</p>
        <label className="block font-label-bold text-label-sm text-on-surface-variant">
          {t('reps')}
          <input type="number" min={0} value={answers.pullups} onChange={(e) => set('pullups', e.target.value)} className={`mt-2 ${inputClass}`} placeholder="0" />
        </label>
      </section>
    );
  }

  return (
    <section className="space-y-md">
      <h3 className="font-label-bold text-label-bold text-primary">{t('walkTitle')}</h3>
      <p className="font-body-md text-body-md text-on-surface-variant">{t('walkHint')}</p>
      <div className="grid grid-cols-2 gap-base">
        {WALKS.map((w) => (
          <button key={w} type="button" aria-pressed={answers.walk === w} onClick={() => set('walk', w)}
            className={optionCls(answers.walk === w)}>
            {t(`walk_${w}`)}
          </button>
        ))}
      </div>
    </section>
  );
}
