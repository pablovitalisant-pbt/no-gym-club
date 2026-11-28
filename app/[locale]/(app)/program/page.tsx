import { getTranslations } from 'next-intl/server';
import { getFlag } from '@/lib/flags';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/Button';
import PlanCalendarInline from '@/components/plan/PlanCalendarInline';
import RedoProgram from '@/components/plan/RedoProgram';
import { Link } from '@/i18n/navigation';
import { parseDayParam } from '@/lib/plan/calendar';
import type { PlanData, PlanRow } from '@/lib/types/plan';

export default async function ProgramPage({
  params: { locale },
  searchParams,
}: {
  params: { locale: string };
  searchParams?: { day?: string };
}) {
  const t = await getTranslations({ locale, namespace: 'program' });
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let planRow: PlanRow | null = null;
  let hasAssessment = false;
  let parqCleared = false;

  if (user) {
    const { data: plan } = await supabase
      .from('training_plans')
      .select('id, plan_data, current_day_index, completed_day_indexes')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();
    if (plan) {
      planRow = {
        id: plan.id,
        plan_data: plan.plan_data as unknown as PlanData,
        current_day_index: plan.current_day_index,
        completed_day_indexes: plan.completed_day_indexes ?? [],
      };
    }

    const { data: assessment } = await supabase
      .from('assessment_results')
      .select('id')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle();
    hasAssessment = Boolean(assessment);

    const { data: profile } = await supabase
      .from('profiles')
      .select('par_q_cleared')
      .eq('id', user.id)
      .maybeSingle();
    parqCleared = Boolean(profile?.par_q_cleared);
  }

  const assessmentHref = parqCleared ? '/assessment/test' : '/assessment';

  return (
    <div className="space-y-lg">
      <h1 className="font-display-lg text-headline-md text-on-surface">{t('title')}</h1>

      <PlanCalendarInline
        locale={locale}
        plan={planRow}
        hasAssessment={hasAssessment}
        assessmentHref={assessmentHref}
        initialDay={parseDayParam(searchParams?.day)}
        startEnabled={getFlag('plan_session_runner')}
        generatingMessagesEnabled={getFlag('plan_generating_messages')}
      />

      {getFlag('redo_program_plan') && planRow ? (
        <RedoProgram planId={planRow.id} assessmentHref={assessmentHref} />
      ) : (
        <Link
          href={assessmentHref}
          className="inline-flex min-h-[48px] items-center text-label-sm text-on-surface-variant underline"
        >
          {t('updateAssessment')}
        </Link>
      )}

      <section className="brutalist-border bg-surface-800 p-sm md:p-md space-y-sm">
        <h2 className="font-headline-md text-headline-md text-on-surface">{t('exercisesTitle')}</h2>
        <p className="font-body-md text-on-surface-variant">{t('exercisesBody')}</p>
        <Button as="a" variant="ghost" href={`/${locale}/exercises`}>
          {t('exercisesCta')}
        </Button>
      </section>
    </div>
  );
}
