'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import type { OwnCommunityProfile } from '@/lib/community/types';
import { BIO_MAX, COMUNA_MAX } from '@/lib/community/validate';
import LocationButton from './LocationButton';
import { deactivateCommunityProfile, saveCommunityProfile } from '../../app/[locale]/(app)/community/actions';

const FIELD =
  'min-h-[48px] w-full rounded border border-input bg-surface-900 p-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';
const LABEL = 'block font-label-bold text-label-sm text-on-surface-variant';
const CHECK = 'flex min-h-[48px] cursor-pointer items-center gap-sm text-body-md text-on-surface';
const GHOST = 'border-input text-on-surface hover:bg-surface-700';

export default function CommunityOptIn({
  initial,
  isPublic,
}: {
  initial: OwnCommunityProfile | null;
  isPublic: boolean;
}) {
  const t = useTranslations('community');
  const router = useRouter();
  const [consent, setConsent] = useState(isPublic);
  const [comuna, setComuna] = useState(initial?.comuna ?? '');
  const [bio, setBio] = useState(initial?.bio ?? '');
  const [showPhoto, setShowPhoto] = useState(initial?.show_photo ?? true);
  const [showLevel, setShowLevel] = useState(initial?.show_level ?? true);
  const [showGoal, setShowGoal] = useState(initial?.show_goal ?? true);
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(
    initial?.geo_lat != null && initial.geo_lng != null
      ? { lat: initial.geo_lat, lng: initial.geo_lng }
      : null,
  );
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState('');

  const errorKey: Record<string, string> = {
    'La comunidad es para mayores de 18': 'minAgeError',
    comuna_required: 'comunaRequired',
    comuna_too_long: 'comunaTooLong',
    bio_too_long: 'bioTooLong',
  };
  const messageFor = (code: string) => {
    const key = errorKey[code];
    return key ? t(key) : t('errors.generic');
  };

  async function run(action: () => Promise<{ success: boolean; error?: string }>) {
    setStatus('saving');
    setError('');
    const res = await action();
    if (!res.success) {
      setStatus('error');
      setError(messageFor(res.error ?? ''));
      return;
    }
    setStatus('idle');
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-lg">
      <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">
        {isPublic ? t('editTitle') : t('inviteTitle')}
      </h1>

      <section className="space-y-md rounded border border-outline-variant bg-surface-800 p-md">
        <div className="space-y-xs">
          <p className="text-body-md text-on-surface">{isPublic ? t('editBody') : t('inviteBody')}</p>
          <p className="text-label-sm text-on-surface-variant">{t('privacyNote')}</p>
        </div>

        {!isPublic && (
          <label className={CHECK}>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="h-5 w-5 shrink-0"
            />
            <span>{t('consent')}</span>
          </label>
        )}

        <LocationButton onLocated={setGeo} />

        <div className="space-y-xs">
          <label htmlFor="community-comuna" className={LABEL}>
            {t('comunaLabel')}
          </label>
          <input
            id="community-comuna"
            type="text"
            maxLength={COMUNA_MAX}
            value={comuna}
            onChange={(e) => setComuna(e.target.value)}
            className={FIELD}
            placeholder={t('comunaPlaceholder')}
            autoComplete="address-level2"
          />
        </div>

        <div className="space-y-xs">
          <label htmlFor="community-bio" className={LABEL}>
            {t('bioLabel')}
          </label>
          <textarea
            id="community-bio"
            maxLength={BIO_MAX}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className={FIELD}
            rows={4}
            placeholder={t('bioPlaceholder')}
          />
          <p className="text-right text-label-sm text-on-surface-variant">
            {bio.length}/{BIO_MAX}
          </p>
        </div>

        <fieldset className="space-y-xs">
          <legend className={LABEL}>{t('visibilityTitle')}</legend>
          {(
            [
              ['showPhoto', showPhoto, setShowPhoto],
              ['showLevel', showLevel, setShowLevel],
              ['showGoal', showGoal, setShowGoal],
            ] as const
          ).map(([key, value, set]) => (
            <label key={key} className={CHECK}>
              <input
                type="checkbox"
                checked={value}
                onChange={(e) => set(e.target.checked)}
                className="h-5 w-5 shrink-0"
              />
              {t(key)}
            </label>
          ))}
        </fieldset>

        {status === 'error' && (
          <p role="alert" className="rounded border border-error bg-surface-900 p-sm text-label-sm text-error">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-sm">
          <Button
            onClick={() =>
              run(() =>
                saveCommunityProfile({
                  comuna,
                  bio,
                  showPhoto,
                  showLevel,
                  showGoal,
                  lat: geo?.lat ?? null,
                  lng: geo?.lng ?? null,
                }),
              )
            }
            disabled={status === 'saving' || (!isPublic && !consent)}
          >
            {status === 'saving' ? t('saving') : isPublic ? t('save') : t('activate')}
          </Button>
          {isPublic && (
            <Button
              variant="ghost"
              className={GHOST}
              onClick={() => run(deactivateCommunityProfile)}
              disabled={status === 'saving'}
            >
              {t('deactivate')}
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
