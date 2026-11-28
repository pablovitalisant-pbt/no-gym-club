import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getFlag } from '@/lib/flags';
import { ReassessmentBanner, ComparisonTable, HistoryList } from './sections';
import { ProgressTabs } from '@/components/progress/ProgressTabs';
import { Button } from '@/components/ui/Button';
import { countImprovedMarkers } from '@/lib/progress/report-helpers';
import type { Database } from '@/lib/supabase/types';

type AssessmentRow = Database['public']['Tables']['assessment_results']['Row'];

export default async function ProgressPage({
  params: { locale },
}: {
  params: { locale: string };
}) {
  const t = await getTranslations({ locale, namespace: 'progress' });

  if (!getFlag('progress')) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="font-body-md text-on-surface-variant">{t('fallback')}</p>
      </div>
    );
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="mx-auto flex max-w-[1020px] flex-col items-center gap-sm py-24 text-center">
        <p className="font-body-md text-body-md text-on-surface-variant">{t('unauthorized')}</p>
        <Button as="a" href={`/${locale}/login`}>{t('loginCta')}</Button>
      </div>
    );
  }

  const { data: assessments } = await supabase
    .from('assessment_results')
    .select('*')
    .eq('user_id', user.id)
    .order('assessed_at', { ascending: false });

  const results = (assessments || []) as AssessmentRow[];

  const header = (
    <header className="space-y-sm">
      <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">
        {t('title')}
      </h1>
      <ProgressTabs locale={locale} active="progress" t={t} />
    </header>
  );

  if (results.length === 0) {
    return (
      <div className="mx-auto max-w-[1020px] space-y-lg">
        {header}
        <section className="rounded bg-surface-800 p-md text-center space-y-sm">
          <h2 className="font-title text-title text-on-surface">{t('emptyTitle')}</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">{t('noData')}</p>
          <Button as="a" href={`/${locale}/assessment/test`}>{t('emptyCta')}</Button>
        </section>
      </div>
    );
  }

  const latest = results[0];
  const previous = results[1] || null;
  const daysAgo = Math.floor(
    (Date.now() - new Date(latest.assessed_at!).getTime()) / (1000 * 60 * 60 * 24),
  );

  let heroValue: string;
  let heroLabel: string;
  let heroNote: string;
  if (previous) {
    const markers = countImprovedMarkers(latest, previous);
    heroValue = `${markers.improved}/${markers.total}`;
    heroLabel = t('hero.improvedLabel');
    heroNote = t('hero.sinceLast');
  } else {
    heroValue = `${results.length}`;
    heroLabel = t('hero.assessments', { count: results.length });
    heroNote = t('hero.baselineNote');
  }

  return (
    <div className="mx-auto max-w-[1020px] space-y-lg">
      {header}

      <section className="space-y-xs">
        <p className="font-display-lg text-display-lg tabular-nums text-on-surface">{heroValue}</p>
        <p className="font-title text-title text-on-surface">{heroLabel}</p>
        <p className="font-body-md text-body-md text-on-surface-variant">{heroNote}</p>
      </section>

      {daysAgo >= 30 && (
        <ReassessmentBanner
          daysAgo={daysAgo}
          reassessHref={`/${locale}/assessment/test`}
          t={t}
        />
      )}

      <ComparisonTable latest={latest} previous={previous} t={t} />

      <HistoryList results={results} t={t} locale={locale} />

      {daysAgo < 30 && (
        <div className="text-center">
          <Button as="a" variant="ghost" href={`/${locale}/assessment/test`}>
            {t('reassessButton')}
          </Button>
        </div>
      )}
    </div>
  );
}
