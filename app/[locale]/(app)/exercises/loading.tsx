import { getTranslations } from 'next-intl/server';

export default async function ExercisesLoading() {
  const t = await getTranslations('catalog');
  return (
    <div className="mx-auto max-w-[1020px] animate-pulse space-y-md" role="status" aria-busy="true">
      <span className="sr-only">{t('loading')}</span>
      <div className="h-8 w-56 bg-surface-800" />
      <div className="h-12 bg-surface-800" />
      <div className="h-64 bg-surface-800" />
      <div className="h-64 bg-surface-800" />
    </div>
  );
}
