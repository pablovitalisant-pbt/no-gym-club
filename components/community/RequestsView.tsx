'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/Button';
import { communityErrorKey } from '@/lib/community/errors';
import CommunityAvatar from './CommunityAvatar';
import CommunitySectionHeader from './CommunitySectionHeader';
import {
  cancelConnection,
  respondConnection,
} from '../../app/[locale]/(app)/community/connections-actions';

export interface RequestItem {
  connectionId: string;
  otherUserId: string;
  displayName: string | null;
  avatarUrl: string | null;
  level: string | null;
  comuna: string | null;
}

interface Props {
  received: RequestItem[];
  sent: RequestItem[];
}

const LEVELS = ['untrained_extreme', 'untrained', 'beginner', 'intermediate', 'advanced'];

export default function RequestsView({ received, sent }: Props) {
  const t = useTranslations('community');
  const router = useRouter();
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  async function run(id: string, action: () => Promise<{ success: boolean; error?: string }>) {
    setBusyId(id);
    setError('');
    const res = await action();
    setBusyId('');
    if (!res.success) {
      setError(t(communityErrorKey(res.error ?? '')));
      return;
    }
    router.refresh();
  }

  const items = tab === 'received' ? received : sent;
  const empty = tab === 'received' ? t('emptyReceived') : t('emptySent');

  return (
    <div className="max-w-2xl space-y-lg">
      <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">
        {t('requestsTitle')}
      </h1>

      <CommunitySectionHeader active="requests" />

      <div role="tablist" className="flex flex-wrap gap-xs">
        {(['received', 'sent'] as const).map((key) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`inline-flex min-h-[48px] items-center rounded px-4 font-label-bold text-label-bold transition-colors ${
              tab === key
                ? 'bg-surface-700 text-on-surface'
                : 'text-on-surface-variant hover:bg-surface-800 hover:text-on-surface'
            }`}
          >
            {key === 'received' ? t('tabReceived') : t('tabSent')}
          </button>
        ))}
      </div>

      {error && <p className="text-error font-label-sm">{error}</p>}

      {items.length === 0 ? (
        <div className="space-y-sm rounded bg-surface-800 p-md text-center">
          <p className="font-body-md text-on-surface-variant">{empty}</p>
          <Link
            href="/community"
            className="inline-flex min-h-[48px] items-center justify-center rounded border border-outline-variant px-6 font-label-bold text-label-bold text-on-surface hover:bg-surface-700"
          >
            {t('emptyRequestsCta')}
          </Link>
        </div>
      ) : (
        <ul className="space-y-sm">
          {items.map((item) => {
            const name = item.displayName?.trim() || '?';
            const level = item.level && LEVELS.includes(item.level) ? t(`levels.${item.level}`) : null;
            return (
              <li
                key={item.connectionId}
                className="flex flex-wrap items-center gap-md rounded border border-outline-variant bg-surface-800 p-md"
              >
                <CommunityAvatar url={item.avatarUrl} name={name} />
                <div className="min-w-0 flex-1 space-y-xs">
                  <Link
                    href={`/community/${item.otherUserId}`}
                    className="block truncate font-label-bold text-label-bold text-on-surface hover:underline"
                  >
                    {name}
                  </Link>
                  {level && <p className="text-on-surface-variant text-label-sm">{t('level')}: {level}</p>}
                  {item.comuna && <p className="text-on-surface-variant text-label-sm truncate">{item.comuna}</p>}
                </div>
                <div className="flex gap-sm">
                  {tab === 'received' ? (
                    <>
                      <Button
                        onClick={() => run(item.connectionId, () => respondConnection(item.connectionId, true))}
                        disabled={busyId === item.connectionId}
                      >
                        {t('accept')}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => run(item.connectionId, () => respondConnection(item.connectionId, false))}
                        disabled={busyId === item.connectionId}
                      >
                        {t('reject')}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="ghost"
                      onClick={() => run(item.connectionId, () => cancelConnection(item.connectionId))}
                      disabled={busyId === item.connectionId}
                    >
                      {t('cancelRequest')}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
