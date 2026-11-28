import { getTranslations } from 'next-intl/server';
import { getFlag } from '@/lib/flags';
import { UiFlagProvider } from '@/components/shadcn/ui-flag';

export default async function AuthLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const t = await getTranslations({ locale, namespace: 'auth' });
  const showAuth = getFlag('auth');

  if (!showAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-on-surface-variant text-lg">{t('fallback')}</p>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background font-body-md text-on-surface antialiased">
      <main className="my-xl w-full max-w-[400px] px-margin-mobile">
        <header className="mb-xl text-center">
          <h1 className="mb-xs font-display-lg text-display-lg uppercase text-primary-container">NO GYM CLUB</h1>
          <p className="font-label-bold text-label-bold text-on-surface-variant">{t('brandSubtitle')}</p>
        </header>

        <section className="rounded bg-surface p-md">
          <UiFlagProvider value={getFlag('shadcn_ui')}>{children}</UiFlagProvider>
        </section>
      </main>
    </div>
  );
}
