import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getFlag } from '@/lib/flags';
import { Dumbbell } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { resolveExerciseMedia } from '@/lib/exercises/resolve-media';
import { displayExerciseName } from '@/lib/exercises/display-name';
import { CATEGORIES, DIFFICULTIES, countValues, filterExercises } from '@/lib/exercises/catalog-list';
import type { Database } from '@/lib/supabase/types';

type ExerciseRow = Database['public']['Tables']['exercises']['Row'];

const chipClass = (active: boolean) =>
  `inline-flex min-h-[48px] items-center rounded border px-4 font-label-bold text-label-bold transition-colors ${
    active ? 'border-primary-container bg-primary-container text-on-primary-container' : 'border-outline-variant text-on-surface hover:border-primary'
  }`;

function catalogHref(locale: string, filters: { q?: string; category?: string; difficulty?: string }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  const query = params.toString();
  return `/${locale}/exercises${query ? `?${query}` : ''}`;
}

export default async function ExercisesPage({
  params: { locale },
  searchParams,
}: {
  params: { locale: string };
  searchParams: { category?: string; difficulty?: string; q?: string };
}) {
  const t = await getTranslations({ locale, namespace: 'catalog' });
  if (!getFlag('exercises_catalog')) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="font-body-md text-on-surface-variant">{t('fallback')}</p>
      </div>
    );
  }

  const q = (searchParams.q ?? '').slice(0, 80).trim();
  const category = CATEGORIES.includes(searchParams.category as (typeof CATEGORIES)[number]) ? searchParams.category : undefined;
  const difficulty = DIFFICULTIES.includes(searchParams.difficulty as (typeof DIFFICULTIES)[number]) ? searchParams.difficulty : undefined;
  const activeFilterCount = [category, difficulty].filter(Boolean).length;

  // ponytail: catálogo pequeño, una query y filtrado en memoria; pasar a .ilike/.eq server-side si supera ~1000 filas.
  const supabase = createClient();
  const { data } = await supabase.from('exercises').select('*').eq('is_active', true).order('category');
  const all = (data ?? []) as ExerciseRow[];
  const searched = filterExercises(all, { q });
  const visible = filterExercises(searched, { category, difficulty });
  const categoryCounts = countValues(searched, CATEGORIES, (row) => row.category);
  const difficultyCounts = countValues(searched, DIFFICULTIES, (row) => row.difficulty);

  const chip = (label: string, count: number, href: string, active: boolean) => (
    <a key={label} href={href} aria-current={active ? 'true' : undefined} className={chipClass(active)}>
      {label} ({count})
    </a>
  );

  return (
    <div className="mx-auto max-w-[1020px] space-y-lg">
      <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">{t('title')}</h1>

      <form method="get" action={`/${locale}/exercises`} className="flex flex-col gap-sm sm:flex-row sm:items-end">
        {category && <input type="hidden" name="category" value={category} />}
        {difficulty && <input type="hidden" name="difficulty" value={difficulty} />}
        <div className="flex-1">
          <label htmlFor="catalog-search" className="mb-2 block font-label-bold text-label-bold text-on-surface">{t('searchLabel')}</label>
          <input
            id="catalog-search"
            type="search"
            name="q"
            defaultValue={q}
            placeholder={t('searchPlaceholder')}
            className="min-h-[48px] w-full rounded border border-outline-variant bg-surface-800 px-4 font-body-md text-on-surface"
          />
        </div>
        <Button type="submit">{t('searchAction')}</Button>
      </form>

      <details open={activeFilterCount > 0} className="rounded border border-outline-variant bg-surface-800 p-md">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center font-label-bold text-label-bold text-on-surface">
          {t('filters')}
          {activeFilterCount > 0 && ` (${activeFilterCount})`}
        </summary>
        <div className="space-y-md pt-sm">
          <div>
            <h2 className="mb-2 font-label-bold text-label-bold text-on-surface-variant">{t('filterCategory')}</h2>
            <div className="flex flex-wrap gap-2">
              {chip(t('allCategories'), searched.length, catalogHref(locale, { q, difficulty }), !category)}
              {CATEGORIES.map((value) => chip(t(`categories.${value}`), categoryCounts[value], catalogHref(locale, { q, category: value, difficulty }), category === value))}
            </div>
          </div>
          <div>
            <h2 className="mb-2 font-label-bold text-label-bold text-on-surface-variant">{t('filterDifficulty')}</h2>
            <div className="flex flex-wrap gap-2">
              {chip(t('allDifficulties'), searched.length, catalogHref(locale, { q, category }), !difficulty)}
              {DIFFICULTIES.map((value) => chip(t(`difficulties.${value}`), difficultyCounts[value], catalogHref(locale, { q, category, difficulty: value }), difficulty === value))}
            </div>
          </div>
        </div>
      </details>

      <p aria-live="polite" className="font-body-md text-on-surface-variant">{t('resultsCount', { count: visible.length })}</p>

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 md:gap-md lg:grid-cols-3">
          {visible.map((ex) => {
            const name = displayExerciseName(locale === 'en' ? ex.name_en : ex.name_es);
            const media = resolveExerciseMedia(ex);
            return (
              <a key={ex.id} href={`/${locale}/exercises/${ex.slug}`} className="group border border-outline-variant bg-surface-800 p-sm transition-colors hover:border-primary-container">
                <span className="mb-sm inline-block border border-outline-variant px-2 py-0.5 font-mono-data text-label-sm text-on-surface-variant">{t(`difficulties.${ex.difficulty}`)}</span>
                <div className="relative mb-sm aspect-video w-full overflow-hidden border border-outline-variant bg-surface-700">
                  {media.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={media.src} alt={name} loading="lazy" className="h-full w-full object-cover grayscale transition-all duration-300 group-hover:grayscale-0" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-on-surface-variant"><Dumbbell size={32} aria-hidden="true" /></div>
                  )}
                </div>
                <h3 className="mb-1 line-clamp-2 break-words font-headline-md text-headline-md text-on-surface">{name}</h3>
                <p className="font-label-bold text-label-bold text-on-surface-variant">{t(`categories.${ex.category}`)}</p>
              </a>
            );
          })}
        </div>
      ) : (
        <div className="brutalist-border space-y-sm bg-surface-800 p-md text-center">
          <h2 className="font-headline-md text-headline-md text-on-surface">{t('emptyTitle')}</h2>
          <p className="font-body-md text-on-surface-variant">{t('emptyBody')}</p>
          <Button as="a" href={`/${locale}/exercises`} variant="secondary">{t('emptyAction')}</Button>
        </div>
      )}
    </div>
  );
}
