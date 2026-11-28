import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ArrowRight } from 'lucide-react';

// calistenia pura: el selector no ofrece pesas (PRD §10.5)
const EQUIPMENT_OPTIONS = ['bodyweight', 'bar', 'ground', 'wall'] as const;

interface Props {
  equipment: string[];
  onToggle: (eq: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function EquipmentStep({ equipment, onToggle, onBack, onNext }: Props) {
  const t = useTranslations('assessment');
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
          {t('equipment.title')}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('equipment.hint')}</p>
      </header>

      <fieldset
        className="grid grid-cols-1 md:grid-cols-2 gap-base"
        aria-describedby={equipment.length === 0 ? 'equipment-required' : undefined}
      >
        <legend className="sr-only">{t('equipment.title')}</legend>
        {EQUIPMENT_OPTIONS.map((eq) => (
          <label key={eq} className="relative cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={equipment.includes(eq)}
              onChange={() => onToggle(eq)}
            />
            <span className={cardCls(equipment.includes(eq))}>
              <span className="font-label-bold text-label-sm">{t(`equipment.${eq}`)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {equipment.length === 0 && (
        <p id="equipment-required" className="text-label-sm text-on-surface-variant">
          {t('equipment.required')}
        </p>
      )}

      <div className="flex gap-3 pt-lg">
        <Button type="button" variant="secondary" onClick={onBack} className="w-1/3">{t('back')}</Button>
        <Button type="button" variant="primary" onClick={onNext} disabled={equipment.length === 0} iconRight={ArrowRight} className="w-2/3">{t('next')}</Button>
      </div>
    </div>
  );
}
