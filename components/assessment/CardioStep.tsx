import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ArrowRight } from 'lucide-react';
import {
  CARDIO_PREFERENCES,
  type CardioPreference,
} from '@/lib/assessment/validate';

interface Props {
  value: CardioPreference;
  onChange: (value: CardioPreference) => void;
  onBack: () => void;
  onNext: () => void;
}

export function CardioStep({ value, onChange, onBack, onNext }: Props) {
  const t = useTranslations('assessment');
  const cardCls = (selected: boolean) =>
    `flex flex-col justify-center rounded border p-4 min-h-[56px] transition-colors ${
      selected
        ? 'border-2 border-accent bg-primary-container text-on-primary-container'
        : 'border border-border bg-surface-800 text-on-surface hover:bg-surface-700'
    }`;

  return (
    <div className="space-y-lg">
      <header>
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">
          {t('cardio.title')}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('cardio.hint')}</p>
      </header>

      <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-base">
        <legend className="sr-only">{t('cardio.title')}</legend>
        {CARDIO_PREFERENCES.map((option) => (
          <label key={option} className="relative cursor-pointer">
            <input
              type="radio"
              name="cardio"
              className="sr-only peer"
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span className={cardCls(value === option)}>
              <span className="font-label-bold text-label-sm">{t(`cardio.${option}`)}</span>
              <span className="text-label-sm mt-1 opacity-80">{t(`cardio.${option}Desc`)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="flex gap-3 pt-lg">
        <Button type="button" variant="secondary" onClick={onBack} className="w-1/3">{t('back')}</Button>
        <Button type="button" variant="primary" onClick={onNext} iconRight={ArrowRight} className="w-2/3">{t('next')}</Button>
      </div>
    </div>
  );
}
