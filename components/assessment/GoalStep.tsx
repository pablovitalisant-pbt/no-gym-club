import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ArrowRight } from 'lucide-react';

interface Props {
  goal: string;
  setGoal: (v: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function GoalStep({ goal, setGoal, onBack, onNext }: Props) {
  const t = useTranslations('assessment');
  const labelCls = 'block font-label-bold text-label-sm text-on-surface-variant';
  const inputCls =
    'w-full min-h-[56px] rounded border border-border bg-surface-900 px-4 text-on-surface font-mono-data text-body-md focus:border-accent focus:outline-none';

  return (
    <div className="space-y-lg">
      <header>
        <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">
          {t('goal.title')}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('goal.hint')}</p>
      </header>

      <div className="space-y-xs">
        <label className={labelCls} htmlFor="goal">{t('profile.goal')}</label>
        <select id="goal" value={goal} onChange={(e) => setGoal(e.target.value)} className={inputCls}>
          {(['lose_weight', 'build_muscle', 'improve_endurance', 'master_skills', 'general_fitness'] as const).map((g) => (
            <option key={g} value={g}>{t(`profile.${g}`)}</option>
          ))}
        </select>
      </div>

      <div className="flex gap-3 pt-lg">
        <Button type="button" variant="secondary" onClick={onBack} className="w-1/3">{t('back')}</Button>
        <Button type="button" variant="primary" onClick={onNext} disabled={!goal} iconRight={ArrowRight} className="w-2/3">{t('next')}</Button>
      </div>
    </div>
  );
}
