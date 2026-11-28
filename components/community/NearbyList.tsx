'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { RADIUS_OPTIONS } from '@/lib/community/validate';
import type { CommunityPerson } from '@/lib/community/types';
import CommunitySectionHeader from './CommunitySectionHeader';
import ProfileCard from './ProfileCard';

interface Props {
  people: CommunityPerson[];
  radius: number;
}

export default function NearbyList({ people, radius }: Props) {
  const t = useTranslations('community');
  const widest = RADIUS_OPTIONS[RADIUS_OPTIONS.length - 1];

  return (
    <div className="space-y-lg">
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <div>
          <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">
            {t('nearbyTitle')}
          </h1>
          <p className="font-body-md text-on-surface-variant">{t('nearbySubtitle')}</p>
        </div>
        <Link
          href="/community?edit=1"
          className="inline-flex min-h-[48px] items-center rounded px-4 font-label-bold text-label-bold text-on-surface-variant hover:bg-surface-700 hover:text-on-surface"
        >
          {t('edit')}
        </Link>
      </div>

      <CommunitySectionHeader active="nearby" />

      <div className="flex flex-wrap items-center gap-xs" role="group" aria-label={t('radiusLabel')}>
        <span className="font-label-bold text-label-sm text-on-surface-variant">{t('radiusLabel')}:</span>
        {RADIUS_OPTIONS.map((option) => (
          <Link
            key={option}
            href={`/community?radio=${option}`}
            aria-current={option === radius ? 'true' : undefined}
            className={`inline-flex min-h-[48px] items-center rounded border px-4 font-label-bold text-label-bold transition-colors ${
              option === radius
                ? 'border-primary-container bg-primary-container text-on-primary-container'
                : 'border-outline-variant text-on-surface hover:border-outline'
            }`}
          >
            {option} {t('km')}
          </Link>
        ))}
      </div>

      {people.length === 0 ? (
        <div className="space-y-sm rounded bg-surface-800 p-md text-center">
          <p className="font-body-md text-on-surface-variant">{t('noResults')}</p>
          <Link
            href={radius < widest ? `/community?radio=${widest}` : '/community?edit=1'}
            className="inline-flex min-h-[48px] items-center justify-center rounded border border-outline-variant px-6 font-label-bold text-label-bold text-on-surface hover:bg-surface-700"
          >
            {radius < widest ? t('emptyNearbyCta', { km: widest }) : t('edit')}
          </Link>
        </div>
      ) : (
        <div className="grid gap-sm md:grid-cols-2">
          {people.map((person) => (
            <ProfileCard key={person.user_id} person={person} />
          ))}
        </div>
      )}
    </div>
  );
}
