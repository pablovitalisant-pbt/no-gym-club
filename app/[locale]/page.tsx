import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { getFlag } from '@/lib/flags';
import { createClient } from '@/lib/supabase/server';

export default async function Page({
  params: { locale },
}: {
  params: { locale: string };
}) {
  // Si hay sesión activa, redirigir al dashboard — evita mostrar landing/login
  // a usuarios ya autenticados (crítico para PWA donde start_url = /es)
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    redirect(`/${locale}/dashboard`);
  }

  const t = await getTranslations({ locale, namespace: 'landing' });

  if (!getFlag('landing_page')) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-margin-mobile">
        <p className="text-body-lg text-on-surface-variant">{t('fallback')}</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen justify-center bg-background px-margin-mobile py-xl text-on-surface">
      <div className="flex w-full max-w-[1020px] flex-col justify-center gap-xl">
        <p className="font-display-lg text-headline-lg text-on-surface md:text-display-lg">
          NO GYM CLUB
        </p>

        <div className="space-y-md">
          <h1 className="font-headline-lg text-headline-lg text-on-surface">{t('valueProp')}</h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">{t('tagline')}</p>
        </div>

        <p className="max-w-xl font-body-md text-body-md text-on-surface-variant">
          {t('manifestoShort')}
        </p>

        <div className="flex flex-col gap-sm md:flex-row">
          <Link
            href="/signup"
            className="inline-flex h-14 min-h-[56px] w-full items-center justify-center rounded bg-accent px-md text-label-bold text-on-primary hover:opacity-90 md:w-auto"
          >
            {t('ctaStart')}
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded border border-border px-md text-label-bold text-on-surface hover:bg-surface md:w-auto"
          >
            {t('ctaLogin')}
          </Link>
        </div>

        <details className="border-t border-border pt-md">
          <summary className="flex min-h-[48px] cursor-pointer items-center text-label-bold text-primary">
            {t('manifestoTitle')}
          </summary>
          <p className="max-w-xl pt-sm font-body-md text-body-md text-on-surface-variant">
            {t('manifesto')}
          </p>
        </details>
      </div>
    </main>
  );
}
