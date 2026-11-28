import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ArrowRight } from 'lucide-react';
import {
  HEALTH_LIMITATIONS,
  type HealthLimitation,
} from '@/lib/assessment/validate';

interface Props {
  limitations: HealthLimitation[];
  onToggle: (limitation: HealthLimitation) => void;
  notes: string;
  onNotesChange: (notes: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function HealthStep({ limitations, onToggle, notes, onNotesChange, onBack, onNext }: Props) {
  const t = useTranslations('assessment');
  const inputCls =
    'w-full rounded border border-border bg-surface-900 p-4 text-on-surface font-mono-data text-body-md focus:border-accent focus:outline-none';
  const cardCls = (selected: boolean) =>
    `flex items-center rounded border p-4 min-h-[56px] transition-colors ${
      selected
        ? 'border-2 border-accent bg-primary-container text-on-primary-container'
        : 'border border-border bg-surface-800 text-on-surface hover:bg-surface-700'
    }`;

  return (
    <div className="space-y-lg">
      <header>
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">
          {t('health.title')}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('health.hint')}</p>
      </header>

      <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-base">
        <legend className="sr-only">{t('health.title')}</legend>
        {HEALTH_LIMITATIONS.map((limitation) => (
          <label key={limitation} className="relative cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={limitations.includes(limitation)}
              onChange={() => onToggle(limitation)}
            />
            <span className={cardCls(limitations.includes(limitation))}>
              <span className="font-label-bold text-label-sm">{t(`health.${limitation}`)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="space-y-xs">
        <label className="block font-label-bold text-label-sm text-on-surface-variant" htmlFor="limitations-notes">
          {t('health.notes')}
        </label>
        <textarea
          id="limitations-notes"
          maxLength={300}
          rows={3}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          className={inputCls}
          placeholder={t('health.notesPlaceholder')}
          aria-describedby="limitations-notes-count"
        />
        <p id="limitations-notes-count" className="text-right text-label-sm text-on-surface-variant font-mono-data">
          {t('profile.charCount', { count: notes.length })}
        </p>
      </div>

      <div className="flex gap-3 pt-lg">
        <Button type="button" variant="secondary" onClick={onBack} className="w-1/3">{t('back')}</Button>
        <Button type="button" variant="primary" onClick={onNext} iconRight={ArrowRight} className="w-2/3">{t('next')}</Button>
      </div>
    </div>
  );
}
