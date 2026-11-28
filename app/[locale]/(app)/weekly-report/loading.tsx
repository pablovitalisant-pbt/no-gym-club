import { getTranslations } from 'next-intl/server';

export default async function WeeklyLoading() {
  const t = await getTranslations('weekly');

  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-[1020px] space-y-md animate-pulse">
      <span className="sr-only">{t('loading')}</span>
      <div aria-hidden="true" className="space-y-md">
        <div className="h-8 w-40 rounded bg-surface-800" />
        <div className="h-14 w-28 rounded bg-surface-800" />
        <div className="h-32 rounded bg-surface-800" />
      </div>
    </div>
  );
}
