import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/Button';
import { getFlag } from '@/lib/flags';
import { createClient } from '@/lib/supabase/server';
import { isTheme } from '@/lib/settings/validate';
import SettingsClient from './settings-client';

export const dynamic = 'force-dynamic';

export default async function SettingsPage({
  params: { locale },
}: {
  params: { locale: string };
}) {
  const t = await getTranslations({ locale, namespace: 'settings' });

  if (!getFlag('profile_settings')) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-body-md text-on-surface-variant">{t('fallback')}</p>
      </div>
    );
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-start gap-sm py-xl">
        <h1 className="font-title text-title text-on-surface">{t('unauthorizedTitle')}</h1>
        <p className="text-body-md text-on-surface-variant">{t('unauthorizedBody')}</p>
        <Button as="a" href={`/${locale}/login`}>
          {t('signIn')}
        </Button>
      </div>
    );
  }

  const [{ data: profile }, { data: plan }] = await Promise.all([
    supabase
      .from('profiles')
      .select('display_name, avatar_url, theme_preference')
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('training_plans')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle(),
  ]);

  return (
    <SettingsClient
      locale={locale}
      userId={user.id}
      email={user.email ?? null}
      displayName={profile?.display_name ?? null}
      avatarUrl={profile?.avatar_url ?? null}
      initialTheme={isTheme(profile?.theme_preference) ? profile.theme_preference : 'dark'}
      planId={plan?.id ?? null}
      redoEnabled={getFlag('redo_program_plan')}
      showCommunity={getFlag('community')}
    />
  );
}
