'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';

export default function ExercisesError({ reset }: { reset: () => void }) {
  const t = useTranslations('catalog');
  return (
    <div className="mx-auto max-w-[1020px] brutalist-border bg-surface-800 p-md text-center space-y-sm">
      <h2 className="font-headline-md text-headline-md text-on-surface">{t('errorTitle')}</h2>
      <p className="font-body-md text-on-surface-variant">{t('errorBody')}</p>
      <Button onClick={reset}>{t('errorRetry')}</Button>
    </div>
  );
}
