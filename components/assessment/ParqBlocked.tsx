import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';

export function ParqBlocked({ locale }: { locale: string }) {
  const t = useTranslations('assessment');

  return (
    <div className="mx-auto max-w-[560px] space-y-lg py-xl">
      <header className="space-y-sm">
        <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">
          {t('parq.blockedTitle')}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">{t('parq.blockedBody')}</p>
      </header>
      <Button as="a" href={`/${locale}/dashboard`} variant="primary" className="w-full">
        {t('parq.blockedCta')}
      </Button>
    </div>
  );
}
