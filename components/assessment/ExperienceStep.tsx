import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ArrowRight } from 'lucide-react';
import { TRAINING_HISTORY, type TrainingHistory } from '@/lib/assessment/validate';

interface Props {
  experience: string;
  setExperience: (v: string) => void;
  trainingHistory: TrainingHistory | null;
  setTrainingHistory: (v: TrainingHistory) => void;
  days: string;
  setDays: (v: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function ExperienceStep(p: Props) {
  const t = useTranslations('assessment');
  const labelCls = 'block font-label-bold text-label-sm text-on-surface-variant';
  const cardCls = (selected: boolean) =>
    `block rounded border p-4 min-h-[56px] transition-colors ${
      selected
        ? 'border-2 border-accent bg-primary-container text-on-primary-container'
        : 'border border-border bg-surface-800 text-on-surface hover:bg-surface-700'
    }`;

  return (
    <div className="space-y-lg">
      <header>
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">
          {t('experience.title')}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('experience.hint')}</p>
      </header>

      <fieldset className="space-y-xs">
        <legend className={labelCls}>{t('profile.experience')}</legend>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-base">
          {(['beginner', 'intermediate', 'advanced'] as const).map((ex) => (
            <label key={ex} className="relative cursor-pointer">
              <input
                type="radio"
                name="experience"
                className="sr-only"
                checked={p.experience === ex}
                onChange={() => p.setExperience(ex)}
              />
              <span className={cardCls(p.experience === ex)}>
                <span className="block font-label-bold text-label-sm">{t(`profile.${ex}`)}</span>
                <span className="block text-label-sm opacity-80 mt-1">{t(`profile.${ex}Sub`)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-xs">
        <legend className={labelCls}>{t('profile.history')}</legend>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-base">
          {TRAINING_HISTORY.map((history) => (
            <label key={history} className="relative cursor-pointer">
              <input
                type="radio"
                name="training_history"
                className="sr-only"
                checked={p.trainingHistory === history}
                onChange={() => p.setTrainingHistory(history)}
              />
              <span className={cardCls(p.trainingHistory === history)}>
                <span className="block font-label-bold text-label-sm">{t(`profile.${history}`)}</span>
                <span className="block text-label-sm opacity-80 mt-1">{t(`profile.${history}Sub`)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-sm">
        <legend className={labelCls}>{t('profile.days')}</legend>
        <div className="grid grid-cols-7 gap-1">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => {
            const selected = p.days === String(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={selected}
                onClick={() => p.setDays(String(d))}
                className={`min-h-12 min-w-12 rounded font-label-bold text-label-bold border-2 transition-colors ${
                  selected
                    ? 'bg-accent text-on-primary border-accent'
                    : 'border-border text-on-surface hover:bg-surface-800'
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex gap-3 pt-lg">
        <Button type="button" variant="secondary" onClick={p.onBack} className="w-1/3">{t('back')}</Button>
        <Button type="button" variant="primary" onClick={p.onNext} disabled={p.trainingHistory === null} iconRight={ArrowRight} className="w-2/3">{t('next')}</Button>
      </div>
    </div>
  );
}
