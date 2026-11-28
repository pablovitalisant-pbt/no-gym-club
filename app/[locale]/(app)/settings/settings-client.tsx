'use client';

import { useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname, useRouter as useIntlRouter } from '@/i18n/navigation';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import ThemeSelector from '@/components/settings/ThemeSelector';
import RedoProgram from '@/components/plan/RedoProgram';
import { useAudioPreference } from '@/lib/useAudioPreference';
import { AVATAR_MAX_BYTES, validateAvatarFile } from '@/lib/settings/validate';
import type { Theme } from '@/lib/theme';
import { createClient } from '@/lib/supabase/client';
import {
  saveAvatarUrl,
  saveDisplayName,
  saveThemePreference,
  signOutAction,
} from './actions';

interface Props {
  locale: string;
  userId: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  initialTheme: Theme;
  planId: string | null;
  redoEnabled: boolean;
  showCommunity: boolean;
}

function Avatar({ url, name }: { url: string | null; name: string | null }) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name ?? ''}
        className="h-20 w-20 shrink-0 rounded-full border-2 border-outline object-cover"
      />
    );
  }
  return (
    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-outline bg-surface-800 font-headline-md text-headline-md text-primary">
      {name?.trim().charAt(0) || '?'}
    </div>
  );
}

// Divulgación progresiva: una sección por bloque, la cuenta abierta por defecto.
function Section({ title, open = false, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="rounded bg-surface-800 p-md">
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center">
        <h2 className="font-title text-title text-on-surface">{title}</h2>
      </summary>
      <div className="space-y-md pt-sm">{children}</div>
    </details>
  );
}

async function resizeAvatar(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    512,
    512,
  );
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.85),
  );
  if (!blob || blob.size > AVATAR_MAX_BYTES) throw new Error('size');
  return blob;
}

export default function SettingsClient(p: Props) {
  const t = useTranslations('settings');
  const locale = useLocale();
  const pathname = usePathname();
  const intlRouter = useIntlRouter();
  const router = useRouter();
  const [audioEnabled, toggleAudio] = useAudioPreference();

  const [name, setName] = useState(p.displayName ?? '');
  const [avatar, setAvatar] = useState(p.avatarUrl);
  const [nameState, setNameState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [avatarState, setAvatarState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [failedTheme, setFailedTheme] = useState<Theme | null>(null);

  async function applyThemeChoice(theme: Theme) {
    try {
      const res = await saveThemePreference(theme);
      setFailedTheme(res.success ? null : theme);
    } catch {
      setFailedTheme(theme);
    }
  }

  function retryThemeSave() {
    if (failedTheme) void applyThemeChoice(failedTheme);
  }

  async function handleSaveName() {
    setNameState('saving');
    const res = await saveDisplayName(name);
    if (!res.success) {
      setNameState('error');
      return;
    }
    setNameState('saved');
    router.refresh();
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    // La foto original puede pesar varios MB: se valida el JPEG de 512 px resultante.
    if (!file.type.startsWith('image/') || file.size <= 0) {
      setAvatarState('error');
      return;
    }
    setAvatarState('saving');
    try {
      const blob = await resizeAvatar(file);
      if (!validateAvatarFile(blob).ok) {
        setAvatarState('error');
        return;
      }
      const supabase = createClient();
      const path = `${p.userId}/avatar.jpg`;
      const { error } = await supabase.storage
        .from('avatars')
        .upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
      if (error) {
        setAvatarState('error');
        return;
      }
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      const url = `${data.publicUrl}?v=${Date.now()}`;
      const res = await saveAvatarUrl(url);
      if (!res.success) {
        setAvatarState('error');
        return;
      }
      setAvatar(url);
      setAvatarState('saved');
      router.refresh();
    } catch {
      setAvatarState('error');
    }
  }

  const fieldCls =
    'w-full rounded border border-input bg-surface-900 p-4 text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-accent';
  const photoCls =
    'inline-flex min-h-[56px] cursor-pointer items-center justify-center rounded border-2 border-text-primary px-6 py-3 text-base font-semibold text-text-primary focus-within:outline focus-within:outline-2 focus-within:outline-offset-2';
  const chipCls = (active: boolean) =>
    `min-h-[48px] rounded border px-sm py-xs font-label-sm text-label-sm ${
      active ? 'border-accent text-accent' : 'border-input text-on-surface-variant'
    }`;
  const groupLabelCls = 'font-label-sm text-label-sm text-on-surface-variant';

  return (
    <div className="mx-auto max-w-2xl space-y-md">
      <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">
        {t('title')}
      </h1>

      <Section title={t('sectionAccount')} open>
        <div className="flex items-center gap-sm">
          <Avatar url={avatar} name={name} />
          <div className="min-w-0 space-y-xs">
            <div className="flex flex-wrap gap-xs">
              <label className={photoCls}>
                {avatarState === 'saving' ? t('saving') : t('takePhoto')}
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  disabled={avatarState === 'saving'}
                  className="sr-only"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              <label className={photoCls}>
                {avatarState === 'saving' ? t('saving') : t('chooseFromGallery')}
                <input
                  type="file"
                  accept="image/*"
                  disabled={avatarState === 'saving'}
                  className="sr-only"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <p className="text-label-sm text-on-surface-variant">{t('photoHint')}</p>
            {avatarState === 'error' && (
              <p className="text-label-sm text-error">{t('imageError')}</p>
            )}
          </div>
        </div>

        <div className="space-y-xs">
          <label className={groupLabelCls} htmlFor="display-name">
            {t('nameLabel')}
          </label>
          <input
            id="display-name"
            type="text"
            maxLength={40}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameState('idle');
            }}
            className={fieldCls}
            placeholder={t('namePlaceholder')}
          />
          <div className="flex flex-wrap items-center gap-sm">
            <Button onClick={handleSaveName} disabled={nameState === 'saving'}>
              {nameState === 'saving' ? t('saving') : t('saveName')}
            </Button>
            {nameState === 'saved' && (
              <span className="font-label-sm text-label-sm text-success">{t('saved')}</span>
            )}
            {nameState === 'error' && (
              <span className="font-label-sm text-label-sm text-error">{t('nameError')}</span>
            )}
          </div>
        </div>

        <div className="space-y-xs border-t border-border pt-sm">
          <p className={groupLabelCls}>{t('emailLabel')}</p>
          <p className="break-all font-mono-data text-body-md text-on-surface">{p.email ?? ''}</p>
        </div>
      </Section>

      <Section title={t('sectionPreferences')}>
        <div className="space-y-xs">
          <p className={groupLabelCls}>{t('themeLabel')}</p>
          <ThemeSelector
            initialTheme={p.initialTheme}
            onSelect={(theme) => void applyThemeChoice(theme)}
          />
          {failedTheme && (
            <div className="flex flex-wrap items-center gap-sm">
              <p className="font-label-sm text-label-sm text-error">{t('themeSaveError')}</p>
              <button
                type="button"
                onClick={retryThemeSave}
                className="inline-flex min-h-[48px] items-center font-label-sm text-label-sm text-on-surface underline"
              >
                {t('retry')}
              </button>
            </div>
          )}
        </div>
        <div className="space-y-xs">
          <p className={groupLabelCls}>{t('languageSection')}</p>
          <div className="flex gap-xs">
            {(['es', 'en'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={locale === value}
                onClick={() => intlRouter.replace(pathname, { locale: value })}
                className={chipCls(locale === value)}
              >
                {value === 'es' ? t('spanish') : t('english')}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-xs">
          <p className={groupLabelCls}>{t('soundSection')}</p>
          <button
            type="button"
            aria-pressed={audioEnabled}
            onClick={toggleAudio}
            className={chipCls(audioEnabled)}
          >
            {audioEnabled ? t('soundOn') : t('soundOff')}
          </button>
        </div>
      </Section>

      {p.showCommunity && (
        <Section title={t('sectionPrivacy')}>
          <p className="text-body-md text-on-surface-variant">{t('communityHint')}</p>
          <Link
            href="/community"
            className="inline-flex min-h-[48px] items-center text-label-sm text-on-surface-variant underline"
          >
            {t('manageCommunity')}
          </Link>
        </Section>
      )}

      <Section title={t('sectionSession')}>
        <p className="text-body-md text-on-surface-variant">{t('signOutHint')}</p>
        <Button variant="ghost" onClick={() => void signOutAction(p.locale)}>
          {t('signOut')}
        </Button>
      </Section>

      <Section title={t('programSection')}>
        {p.redoEnabled && p.planId ? (
          <RedoProgram planId={p.planId} assessmentHref="/assessment" />
        ) : (
          <Link
            href="/assessment"
            className="inline-flex min-h-[48px] items-center text-label-sm text-on-surface-variant underline"
          >
            {t('updateAssessment')}
          </Link>
        )}
      </Section>
    </div>
  );
}
