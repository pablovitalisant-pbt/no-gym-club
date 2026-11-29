'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { saveProfile } from './actions';
import { errorText } from '@/lib/errors/generic';
import { Progress } from '@/components/shadcn/progress';
import { AboutStep } from '@/components/assessment/AboutStep';
import { ExperienceStep } from '@/components/assessment/ExperienceStep';
import { GoalStep } from '@/components/assessment/GoalStep';
import { FocusStep } from '@/components/assessment/FocusStep';
import { EquipmentStep } from '@/components/assessment/EquipmentStep';
import { HealthStep } from '@/components/assessment/HealthStep';
import { CardioStep } from '@/components/assessment/CardioStep';
import { ParqStep } from '@/components/assessment/ParqStep';
import type {
  TrainingHistory,
  HealthLimitation,
  CardioPreference,
  FocusArea,
} from '@/lib/assessment/validate';

type Step = 'about' | 'experience' | 'goal' | 'focus' | 'equipment' | 'health' | 'cardio' | 'parq';

export function AssessmentForm() {
  const t = useTranslations('assessment');
  const router = useRouter();

  const [step, setStep] = useState<Step>('about');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const indicatorRef = useRef<HTMLElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);

  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    indicatorRef.current?.focus({ preventScroll: true });
    indicatorRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [step]);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  // profile
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [experience, setExperience] = useState('beginner');
  const [goal, setGoal] = useState('general_fitness');
  const [days, setDays] = useState('3');
  const [trainingHistory, setTrainingHistory] = useState<TrainingHistory | null>(null);
  const [focusAreas, setFocusAreas] = useState<FocusArea[]>([]);
  const [focusNotes, setFocusNotes] = useState('');
  const [displayName, setDisplayName] = useState('');

  // equipment
  const [equipment, setEquipment] = useState<string[]>(['bodyweight']);

  // health
  const [limitations, setLimitations] = useState<HealthLimitation[]>([]);
  const [limitationsNotes, setLimitationsNotes] = useState('');

  // cardio
  const [cardio, setCardio] = useState<CardioPreference>('none');

  // PAR-Q
  const [parq, setParq] = useState<Record<string, boolean>>({});

  function toggleEquipment(eq: string) {
    setEquipment((prev) =>
      prev.includes(eq) ? prev.filter((e) => e !== eq) : [...prev, eq],
    );
  }

  function toggleLimitation(limitation: HealthLimitation) {
    setLimitations((prev) =>
      prev.includes(limitation) ? prev.filter((l) => l !== limitation) : [...prev, limitation],
    );
  }

  async function handleSubmit() {
    setLoading(true);
    setError('');

    const parqCleared = Object.values(parq).every((v) => !v);

    const result = await saveProfile({
      age: Number(age),
      weight_kg: Number(weight),
      height_cm: Number(height),
      experience_level: experience,
      primary_goal: goal,
      available_days_per_week: Number(days),
      available_equipment: equipment,
      par_q_cleared: parqCleared,
      training_history: trainingHistory,
      health_limitations: limitations,
      limitations_notes: limitationsNotes.trim() || null,
      cardio_preference: cardio,
      focus_areas: focusAreas,
      focus_notes: focusNotes.trim() || null,
      display_name: displayName.trim() || null,
    });

    if (!result.success) {
      setError(errorText(result.error, t('errorSave')));
      setLoading(false);
      return;
    }

    if (!result.par_q_cleared) {
      router.push('/dashboard?parq=blocked');
    } else {
      router.push('/assessment/test');
    }
  }

  const steps: Step[] = ['about', 'experience', 'goal', 'focus', 'equipment', 'health', 'cardio', 'parq'];

  return (
    <div className="mx-auto max-w-lg">
      {error && (
        <div
          ref={errorRef}
          role="alert"
          tabIndex={-1}
          className="mb-lg rounded border border-error p-4 space-y-1 focus:outline-none"
        >
          <p className="font-label-bold text-label-bold text-error">{t('errorTitle')}</p>
          <p className="font-body-md text-body-md text-on-surface">{error}</p>
        </div>
      )}

      <nav
        ref={indicatorRef}
        aria-label={t('progressLabel')}
        aria-live="polite"
        tabIndex={-1}
        className="mb-lg space-y-sm focus:outline-none"
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-label-bold text-label-bold text-primary">
            {t('stepOf', { current: steps.indexOf(step) + 1, total: steps.length })}
          </span>
          <span className="font-body-md text-body-md text-on-surface text-right">
            {t(`${step}.title`)}
          </span>
        </div>
        <Progress value={steps.indexOf(step) + 1} max={steps.length} />
      </nav>

      {step === 'about' && (
        <AboutStep
          displayName={displayName} setDisplayName={setDisplayName}
          age={age} setAge={setAge}
          weight={weight} setWeight={setWeight}
          height={height} setHeight={setHeight}
          onNext={() => setStep('experience')}
        />
      )}

      {step === 'experience' && (
        <ExperienceStep
          experience={experience} setExperience={setExperience}
          trainingHistory={trainingHistory} setTrainingHistory={setTrainingHistory}
          days={days} setDays={setDays}
          onBack={() => setStep('about')}
          onNext={() => setStep('goal')}
        />
      )}

      {step === 'goal' && (
        <GoalStep
          goal={goal} setGoal={setGoal}
          onBack={() => setStep('experience')}
          onNext={() => setStep('focus')}
        />
      )}

      {step === 'focus' && (
        <FocusStep
          focusAreas={focusAreas} setFocusAreas={setFocusAreas}
          focusNotes={focusNotes} setFocusNotes={setFocusNotes}
          onBack={() => setStep('goal')}
          onNext={() => setStep('equipment')}
        />
      )}

      {step === 'equipment' && (
        <EquipmentStep
          equipment={equipment}
          onToggle={toggleEquipment}
          onBack={() => setStep('focus')}
          onNext={() => setStep('health')}
        />
      )}

      {step === 'health' && (
        <HealthStep
          limitations={limitations}
          onToggle={toggleLimitation}
          notes={limitationsNotes}
          onNotesChange={setLimitationsNotes}
          onBack={() => setStep('equipment')}
          onNext={() => setStep('cardio')}
        />
      )}

      {step === 'cardio' && (
        <CardioStep
          value={cardio}
          onChange={setCardio}
          onBack={() => setStep('health')}
          onNext={() => setStep('parq')}
        />
      )}

      {step === 'parq' && (
        <ParqStep
          parq={parq}
          setParq={setParq}
          loading={loading}
          onBack={() => setStep('cardio')}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
