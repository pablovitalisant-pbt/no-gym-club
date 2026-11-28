'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ArrowRight } from 'lucide-react';
import { PROFILE_RANGES, inProfileRange, invalidProfileFields } from '@/lib/assessment/validate';

interface Props {
  displayName: string;
  setDisplayName: (v: string) => void;
  age: string;
  setAge: (v: string) => void;
  weight: string;
  setWeight: (v: string) => void;
  height: string;
  setHeight: (v: string) => void;
  onNext: () => void;
}

export function AboutStep(p: Props) {
  const t = useTranslations('assessment');
  const [touched, setTouched] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const inputCls =
    'w-full min-h-[56px] rounded border border-border bg-surface-900 px-4 text-on-surface font-mono-data text-body-md focus:border-accent focus:outline-none';
  const labelCls = 'block font-label-bold text-label-sm text-on-surface-variant';

  const rangeError = (field: keyof typeof PROFILE_RANGES, value: string) =>
    value !== '' && !inProfileRange(field, value)
      ? t('profile.outOfRange', PROFILE_RANGES[field])
      : null;
  const requiredError = (value: string, key: 'requiredAge' | 'requiredWeight' | 'requiredHeight') =>
    attempted && value === '' ? t(`profile.${key}`) : null;
  const ageError = rangeError('age', p.age) ?? requiredError(p.age, 'requiredAge');
  const weightError = rangeError('weight_kg', p.weight) ?? requiredError(p.weight, 'requiredWeight');
  const heightError = rangeError('height_cm', p.height) ?? requiredError(p.height, 'requiredHeight');
  const invalid = [
    ageError && { id: 'age', label: t('profile.age'), message: ageError },
    weightError && { id: 'weight', label: t('profile.weight'), message: weightError },
    heightError && { id: 'height', label: t('profile.height'), message: heightError },
  ].filter((e): e is { id: string; label: string; message: string } => Boolean(e));

  function handleNext() {
    const first = invalidProfileFields({ age: p.age, weight: p.weight, height: p.height })[0];
    if (!first) {
      p.onNext();
      return;
    }
    setAttempted(true);
    document.getElementById(first)?.focus();
  }

  useEffect(() => {
    if (touched) summaryRef.current?.focus();
  }, [touched]);

  return (
    <div className="space-y-lg">
      <header>
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">
          {t('about.title')}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('about.hint')}</p>
      </header>

      {invalid.length > 0 && (
        <div
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
          className="rounded border border-error p-4 space-y-1 focus:outline-none"
        >
          <p className="font-label-bold text-label-bold text-error">{t('errorTitle')}</p>
          <ul className="list-disc pl-5 font-body-md text-body-md text-on-surface space-y-1">
            {invalid.map((e) => (
              <li key={e.id}>
                <a href={`#${e.id}`} className="underline">
                  {e.label}: {e.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-xs">
        <label className={labelCls} htmlFor="display-name">
          {t('profile.displayName')}
        </label>
        <input
          id="display-name"
          type="text"
          maxLength={40}
          value={p.displayName}
          onChange={(e) => p.setDisplayName(e.target.value)}
          className={inputCls}
          placeholder={t('profile.displayNamePlaceholder')}
        />
        <p className="text-label-sm text-on-surface-variant">{t('profile.displayNameHint')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
        <div className="space-y-xs">
          <label className={labelCls} htmlFor="age">{t('profile.age')}</label>
          <input
            id="age"
            type="number"
            min={14}
            max={100}
            required
            value={p.age}
            onChange={(e) => p.setAge(e.target.value)}
            onBlur={() => setTouched(true)}
            className={inputCls}
            placeholder="25"
            aria-invalid={!!ageError}
            aria-describedby={ageError ? 'age-error' : undefined}
          />
          {ageError && <p id="age-error" className="text-error text-label-sm font-label-bold">{ageError}</p>}
        </div>
        <div className="space-y-xs">
          <label className={labelCls} htmlFor="weight">{t('profile.weight')}</label>
          <input
            id="weight"
            type="number"
            min={30}
            max={250}
            step="0.1"
            required
            value={p.weight}
            onChange={(e) => p.setWeight(e.target.value)}
            onBlur={() => setTouched(true)}
            className={inputCls}
            placeholder="75"
            aria-invalid={!!weightError}
            aria-describedby={weightError ? 'weight-error' : undefined}
          />
          {weightError && <p id="weight-error" className="text-error text-label-sm font-label-bold">{weightError}</p>}
        </div>
        <div className="space-y-xs">
          <label className={labelCls} htmlFor="height">{t('profile.height')}</label>
          <input
            id="height"
            type="number"
            min={100}
            max={250}
            required
            value={p.height}
            onChange={(e) => p.setHeight(e.target.value)}
            onBlur={() => setTouched(true)}
            className={inputCls}
            placeholder="180"
            aria-invalid={!!heightError}
            aria-describedby={heightError ? 'height-error' : undefined}
          />
          {heightError && <p id="height-error" className="text-error text-label-sm font-label-bold">{heightError}</p>}
        </div>
      </div>

      <div className="pt-lg">
        <Button type="button" variant="primary" onClick={handleNext} iconRight={ArrowRight} className="w-full">
          {t('next')}
        </Button>
      </div>
    </div>
  );
}
