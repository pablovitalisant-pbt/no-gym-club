import { useState, type Dispatch, type SetStateAction } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ArrowRight } from 'lucide-react';

const PARQ_QUESTIONS = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7'] as const;

interface Props {
  parq: Record<string, boolean>;
  setParq: Dispatch<SetStateAction<Record<string, boolean>>>;
  loading: boolean;
  onBack: () => void;
  onSubmit: () => void;
}

export function ParqStep({ parq, setParq, loading, onBack, onSubmit }: Props) {
  const t = useTranslations('assessment');
  const [index, setIndex] = useState(0);
  const question = PARQ_QUESTIONS[index];
  const answered = typeof parq[question] === 'boolean';
  const isLast = index === PARQ_QUESTIONS.length - 1;
  const cardCls = (selected: boolean) =>
    `flex items-center justify-center rounded border p-4 min-h-[56px] transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent ${
      selected
        ? 'border-2 border-accent bg-primary-container text-on-primary-container'
        : 'border border-border bg-surface-800 text-on-surface hover:bg-surface-700'
    }`;

  function goBack() {
    if (index > 0) setIndex((i) => i - 1);
    else onBack();
  }

  function goNext() {
    if (!answered || loading) return;
    if (isLast) onSubmit();
    else setIndex((i) => i + 1);
  }

  return (
    <div className="space-y-lg">
      <header>
        <p
          className="font-mono-data tabular-nums text-label-sm text-on-surface-variant mb-2"
          aria-live="polite"
        >
          {t('parq.questionOf', { current: index + 1, total: PARQ_QUESTIONS.length })}
        </p>
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">
          {t(`parq.${question}`)}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('parq.description')}</p>
      </header>

      <fieldset className="grid grid-cols-2 gap-base">
        <legend className="sr-only">{t(`parq.${question}`)}</legend>
        {[true, false].map((value) => (
          <label key={String(value)} className="relative cursor-pointer">
            <input
              type="radio"
              name="parq"
              className="sr-only peer"
              checked={parq[question] === value}
              onChange={() => setParq((prev) => ({ ...prev, [question]: value }))}
            />
            <span className={cardCls(parq[question] === value)}>
              <span className="font-label-bold text-label-sm">
                {value ? t('parq.yes') : t('parq.no')}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="flex gap-3 pt-lg">
        <Button type="button" variant="secondary" onClick={goBack} className="w-1/3">
          {t('back')}
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={goNext}
          disabled={!answered || loading}
          aria-busy={loading}
          iconRight={isLast ? undefined : ArrowRight}
          className="w-2/3"
        >
          {loading ? t('saving') : isLast ? t('submit') : t('next')}
        </Button>
      </div>
    </div>
  );
}
