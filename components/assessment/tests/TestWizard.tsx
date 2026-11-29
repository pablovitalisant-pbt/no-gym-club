'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { Progress } from '@/components/shadcn/progress';
import { saveTestResults } from '@/app/[locale]/(app)/assessment/test/actions';
import { buildTestResults } from '@/lib/assessment/test-flow';
import { errorText } from '@/lib/errors/generic';
import { useStopwatch } from './useStopwatch';
import { TestStepBody, type Answers } from './TestStepBody';

type Step = 'pushup' | 'sit' | 'plank' | 'hang' | 'pullup' | 'walk';

const initial: Answers = { pushup: 'floor', pushupReps: '', sit: '', plankType: 'knee', plankSeconds: '', hang: '', pullups: '', walk: null };
const num = (v: string) => (v === '' ? null : Number(v));

export function TestWizard({ hasBar }: { hasBar: boolean }) {
  const t = useTranslations('assessment.test');
  const router = useRouter();
  const [step, setStep] = useState<Step>('pushup');
  const [answers, setAnswers] = useState<Answers>(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const timers = { sit: useStopwatch(30), plank: useStopwatch(), hang: useStopwatch() };
  const navRef = useRef<HTMLElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);

  const steps: Step[] = ['pushup', 'sit', 'plank'];
  if (hasBar) steps.push('hang');
  if (hasBar && Number(answers.hang) >= 10) steps.push('pullup');
  steps.push('walk');
  const current = steps.indexOf(step) + 1;
  const cta = step !== 'walk' ? t('next') : loading ? t('saving') : error ? t('retry') : t('submit');

  useEffect(() => {
    if (firstStep.current) { firstStep.current = false; return; }
    navRef.current?.focus({ preventScroll: true });
    navRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [step]);

  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);

  const set = <K extends keyof Answers>(key: K, value: Answers[K]) => setAnswers((a) => ({ ...a, [key]: value }));

  function advance() {
    if (step === 'pushup') setStep('sit');
    else if (step === 'sit') setStep('plank');
    else if (step === 'plank') setStep(hasBar ? 'hang' : 'walk');
    else if (step === 'hang') setStep(Number(answers.hang) >= 10 ? 'pullup' : 'walk');
    else if (step === 'pullup') setStep('walk');
  }

  function back() {
    if (step === 'sit') setStep('pushup');
    else if (step === 'plank') setStep('sit');
    else if (step === 'hang') setStep('plank');
    else if (step === 'pullup') setStep('hang');
    else if (step === 'walk') setStep(hasBar ? (Number(answers.hang) >= 10 ? 'pullup' : 'hang') : 'plank');
  }

  function cannot() {
    if (step === 'pushup') set('pushup', 'none');
    else if (step === 'sit') set('sit', '');
    else if (step === 'plank') set('plankSeconds', '');
    else if (step === 'hang') set('hang', '');
    else if (step === 'pullup') set('pullups', '');
    else set('walk', null);
    advance();
  }

  async function submit() {
    setLoading(true);
    setError('');
    const result = await saveTestResults(buildTestResults({
      pushup: answers.pushup, pushupReps: Number(answers.pushupReps) || 0, sitToStand: num(answers.sit),
      plankType: answers.plankType, plankSeconds: num(answers.plankSeconds),
      deadHangSeconds: hasBar ? num(answers.hang) : null, maxPullups: hasBar ? num(answers.pullups) : null,
      walk: answers.walk,
    }));
    if (!result.success) {
      setError(errorText(result.error, t('error')));
      setLoading(false);
      return;
    }
    router.push('/dashboard');
  }

  return (
    <div className="mx-auto max-w-lg space-y-lg">
      <header>
        <h2 className="font-headline-md text-headline-md text-on-surface">{t('title')}</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('hint')}</p>
      </header>

      <nav ref={navRef} aria-label={t('progress', { current, total: steps.length })} aria-live="polite" tabIndex={-1} className="space-y-sm focus:outline-none">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-label-bold text-label-bold text-primary">{t('progress', { current, total: steps.length })}</span>
          <span className="font-body-md text-body-md text-right text-on-surface">{t(`${step}Title`)}</span>
        </div>
        <Progress value={current} max={steps.length} />
      </nav>

      {error && (
        <div ref={errorRef} role="alert" tabIndex={-1} className="space-y-1 rounded border border-error p-4 focus:outline-none">
          <p className="font-label-bold text-label-bold text-error">{t('errorTitle')}</p>
          <p className="font-body-md text-body-md text-on-surface">{error}</p>
        </div>
      )}

      <TestStepBody step={step} answers={answers} set={set} timers={timers} />

      <div className="space-y-3 pt-md">
        <div className="flex gap-3">
          {step !== 'pushup' && (
            <Button type="button" variant="secondary" onClick={back} className="w-1/3">{t('back')}</Button>
          )}
          <Button type="button" variant="primary" onClick={step === 'walk' ? submit : advance} disabled={loading} aria-busy={loading} className={step !== 'pushup' ? 'w-2/3' : 'w-full'}>
            {cta}
          </Button>
        </div>
        <Button type="button" variant="ghost" onClick={cannot} className="w-full">{t('cannot')}</Button>
      </div>
    </div>
  );
}
