import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ArrowRight } from 'lucide-react';
import type { FocusArea } from '@/lib/assessment/validate';
import { FocusAreas } from './FocusAreas';

interface Props {
  focusAreas: FocusArea[];
  setFocusAreas: (v: FocusArea[]) => void;
  focusNotes: string;
  setFocusNotes: (v: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function FocusStep(p: Props) {
  const t = useTranslations('assessment');

  return (
    <div className="space-y-lg">
      <header>
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">
          {t('focus.title')}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('focus.hint')}</p>
      </header>

      <FocusAreas
        value={p.focusAreas}
        onChange={p.setFocusAreas}
        notes={p.focusNotes}
        onNotesChange={p.setFocusNotes}
      />

      <div className="flex gap-3 pt-lg">
        <Button type="button" variant="secondary" onClick={p.onBack} className="w-1/3">{t('back')}</Button>
        <Button type="button" variant="primary" onClick={p.onNext} iconRight={ArrowRight} className="w-2/3">{t('next')}</Button>
      </div>
    </div>
  );
}
