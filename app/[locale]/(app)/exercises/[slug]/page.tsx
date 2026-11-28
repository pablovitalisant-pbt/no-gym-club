import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { Dumbbell } from 'lucide-react';
import { resolveExerciseMedia } from '@/lib/exercises/resolve-media';
import { displayExerciseName } from '@/lib/exercises/display-name';
import BackButton from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import type { Database } from '@/lib/supabase/types';

type ExerciseRow = Database['public']['Tables']['exercises']['Row'];

const badge = 'border border-outline-variant bg-surface-700 px-2 py-0.5 font-mono-data text-label-sm text-on-surface-variant';
const metaLabel = 'mb-1 font-label-bold text-label-bold text-on-surface-variant';

export default async function ExerciseDetailPage({
  params: { locale, slug },
}: {
  params: { locale: string; slug: string };
}) {
  const t = await getTranslations({ locale, namespace: 'catalog' });
  const supabase = createClient();

  const { data: exercise } = await supabase
    .from('exercises')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single();

  if (!exercise) {
    return (
      <div className="mx-auto max-w-2xl space-y-sm border border-outline-variant bg-surface-800 p-md text-center">
        <h1 className="font-headline-md text-headline-md text-on-surface">{t('notFoundTitle')}</h1>
        <p className="font-body-md text-on-surface-variant">{t('notFoundBody')}</p>
        <Button as="a" href={`/${locale}/exercises`}>{t('notFoundCta')}</Button>
      </div>
    );
  }

  const name = displayExerciseName(locale === 'en' ? exercise.name_en : exercise.name_es);
  const description = locale === 'en' ? exercise.description_en : exercise.description_es;
  const instructions = locale === 'en' && exercise.instructions_en?.length
    ? exercise.instructions_en
    : exercise.instructions_es;
  const media = resolveExerciseMedia(exercise);

  return (
    <div className="mx-auto max-w-2xl space-y-lg">
      <BackButton
        fallbackHref={`/${locale}/exercises`}
        className="inline-flex min-h-[48px] items-center gap-1 font-label-bold text-label-bold text-on-surface-variant transition-colors hover:text-primary"
      >
        ← {t('backToCatalog')}
      </BackButton>

      <div className="aspect-video overflow-hidden border border-outline-variant bg-surface-800">
        {media.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={media.src} alt={name} loading="lazy" className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-on-surface-variant">
            <Dumbbell size={32} aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="space-y-sm">
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">
          {name}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className={badge}>{t(`categories.${exercise.category}`)}</span>
          <span className={badge}>{t(`difficulties.${exercise.difficulty}`)}</span>
        </div>
        {description && <p className="font-body-md leading-relaxed text-on-surface-variant">{description}</p>}
      </div>

      {instructions && instructions.length > 0 && (
        <div className="space-y-sm">
          <h2 className="font-label-bold text-label-bold text-on-surface">{t('instructions')}</h2>
          <ol className="list-inside list-decimal space-y-1">
            {instructions.map((step: string, i: number) => (
              <li key={i} className="font-body-md text-on-surface-variant">{step}</li>
            ))}
          </ol>
        </div>
      )}

      <div className="space-y-1 border border-outline-variant bg-surface-800 p-sm">
        <h2 className="font-label-bold text-label-bold text-on-surface">{t('safetyTitle')}</h2>
        <p className="font-body-md text-on-surface-variant">{t('safetyBody')}</p>
      </div>

      <div className="grid grid-cols-2 gap-sm border border-outline-variant bg-surface-800 p-sm">
        <div>
          <p className={metaLabel}>{t('muscles')}</p>
          <p className="font-body-md text-on-surface">{(exercise.muscle_groups || []).join(', ') || '—'}</p>
        </div>
        <div>
          <p className={metaLabel}>{t('secondaryMuscles')}</p>
          <p className="font-body-md text-on-surface">{(exercise.secondary_muscles || []).join(', ') || '—'}</p>
        </div>
        <div className="col-span-2">
          <p className={metaLabel}>{t('equipment')}</p>
          <p className="font-body-md text-on-surface">{(exercise.equipment_required || []).join(', ') || t('bodyweight')}</p>
        </div>
      </div>

      {(exercise.progression_ids?.length > 0 || exercise.regression_ids?.length > 0) && (
        <div className="space-y-xs border border-outline-variant bg-surface-800 p-sm">
          {exercise.progression_ids?.length > 0 && (
            <p className="flex items-center gap-1 font-body-md text-on-surface-variant">
              <span className="font-label-bold text-label-bold text-on-surface">{t('progression')}:</span>
              {t('linkedExercises', { count: exercise.progression_ids.length })}
            </p>
          )}
          {exercise.regression_ids?.length > 0 && (
            <p className="flex items-center gap-1 font-body-md text-on-surface-variant">
              <span className="font-label-bold text-label-bold text-on-surface">{t('regression')}:</span>
              {t('linkedExercises', { count: exercise.regression_ids.length })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
