import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { createClient } from '@/lib/supabase/server';
import { getFlag } from '@/lib/flags';
import { resolveExerciseGif } from '@/lib/exercises/resolve-media';
import { buildMediaIndex } from '@/lib/exercises/media-index';
import SessionRunner from './session-runner';
import SessionDoneScreen from '@/components/session/SessionDoneScreen';
import type { SessionData, SessionExercise } from '@/lib/types/session';

export default async function SessionPage({
  params: { locale, id },
}: {
  params: { locale: string; id: string };
}) {
  const t = await getTranslations({ locale, namespace: 'session' });
  const showRunner = getFlag('session_runner');

  if (!showRunner) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="font-body-md text-body-md text-text-muted">{t('fallback')}</p>
      </div>
    );
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center gap-md px-margin-mobile py-24 text-center">
        <p className="font-body-md text-body-md text-error break-words">{t('unauthorized')}</p>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center min-h-[48px] px-lg rounded bg-control-bg text-control-fg font-label-bold text-label-bold"
        >
          {t('backToPanel')}
        </Link>
      </div>
    );
  }

  const { data: session, error } = await supabase
    .from('workout_sessions')
    .select('id, session_data, completed_at, rpe, plan_day_index')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (error || !session) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center gap-md px-margin-mobile py-24 text-center">
        <p className="font-body-md text-body-md text-error break-words">{t('notFound')}</p>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center min-h-[48px] px-lg rounded bg-control-bg text-control-fg font-label-bold text-label-bold"
        >
          {t('backToPanel')}
        </Link>
      </div>
    );
  }

  // Enrich exercises with GIFs from catalog
  const { data: catalog } = await supabase
    .from('exercises')
    .select('name_en, name_es, slug, gif_url')
    .not('gif_url', 'is', null);

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', user.id)
    .maybeSingle();

  const sessionData = session.session_data as unknown as SessionData;

  function enrich(exercises: SessionExercise[]): SessionExercise[] {
    return exercises.map((ex) => ({
      ...ex,
      gif_url: catalog ? resolveExerciseGif(ex.exercise, catalog) : null,
    }));
  }

  const enriched: SessionData = {
    ...sessionData,
    warmup: enrich(sessionData.warmup),
    main: enrich(sessionData.main),
    finisher: sessionData.finisher ? enrich(sessionData.finisher) : undefined,
    cardio: sessionData.cardio ? enrich(sessionData.cardio) : undefined,
    cooldown: enrich(sessionData.cooldown),
  };

  if (getFlag('session_done_screen') && session.completed_at != null) {
    return (
      <SessionDoneScreen
        session={enriched}
        rpe={session.rpe ?? null}
        planDayIndex={session.plan_day_index ?? null}
      />
    );
  }

  return (
    <SessionRunner
      sessionId={session.id}
      continuousEnabled={getFlag('continuous_session_mode')}
      displayName={profile?.display_name ?? null}
      planDayIndex={session.plan_day_index ?? null}
      serverRow={{ completed_at: session.completed_at ?? null, rpe: session.rpe ?? null }}
      mediaIndex={buildMediaIndex(catalog ?? [])}
      session={enriched}
    />
  );
}
