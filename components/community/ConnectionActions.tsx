'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/Button';
import { communityErrorKey } from '@/lib/community/errors';
import type { CommunityConnection } from '@/lib/community/types';
import {
  cancelConnection,
  requestConnection,
  respondConnection,
} from '../../app/[locale]/(app)/community/connections-actions';

interface Props {
  myId: string;
  targetUserId: string;
  name: string;
  connection: CommunityConnection | null;
}

const GHOST = 'border-input text-on-surface hover:bg-surface-700';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';
const CTA_LINK = `inline-flex min-h-[56px] items-center justify-center rounded bg-accent px-6 font-label-bold text-label-bold text-on-primary transition-colors hover:bg-accent/90 ${FOCUS}`;
const CONFIRM_GROUP = 'space-y-sm rounded border border-outline-variant bg-surface-900 p-sm';

export default function ConnectionActions({ myId, targetUserId, name, connection }: Props) {
  const t = useTranslations('community');
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  async function run(action: () => Promise<{ success: boolean; error?: string }>) {
    setBusy(true);
    setError('');
    const res = await action();
    setBusy(false);
    if (!res.success) {
      setError(t(communityErrorKey(res.error ?? '')));
      return;
    }
    router.refresh();
  }

  return (
    <div
      role="group"
      aria-label={t('profileActions')}
      className="space-y-sm border-t border-outline-variant pt-md"
    >
      {!connection && (
        <Button onClick={() => run(() => requestConnection(targetUserId))} disabled={busy}>
          {t('sendRequest')}
        </Button>
      )}

      {connection?.status === 'pending' && connection.requester_id === myId && (
        <>
          <p className="text-label-sm text-on-surface-variant">{t('requestSent')}</p>
          <Button
            variant="ghost"
            className={GHOST}
            onClick={() => run(() => cancelConnection(connection.id))}
            disabled={busy}
          >
            {t('cancelRequest')}
          </Button>
        </>
      )}

      {connection?.status === 'pending' && connection.requester_id !== myId && (
        <div className="flex flex-wrap gap-sm">
          <Button
            onClick={() => run(() => respondConnection(connection.id, true))}
            disabled={busy}
          >
            {t('accept')}
          </Button>
          <Button
            variant="ghost"
            className={GHOST}
            onClick={() => run(() => respondConnection(connection.id, false))}
            disabled={busy}
          >
            {t('reject')}
          </Button>
        </div>
      )}

      {connection?.status === 'accepted' && (
        <>
          <Link href={`/community/chat/${connection.id}`} className={CTA_LINK}>
            {t('sendMessage')}
          </Link>
          {confirming ? (
            <div
              role="group"
              aria-label={t('disconnectConfirm', { name })}
              className={CONFIRM_GROUP}
            >
              <p className="text-label-sm text-on-surface">{t('disconnectConfirm', { name })}</p>
              <div className="flex flex-wrap gap-sm">
                <Button
                  variant="ghost"
                  className="border-error text-error hover:bg-surface-700"
                  onClick={() => run(() => cancelConnection(connection.id))}
                  disabled={busy}
                >
                  {t('confirm')}
                </Button>
                <Button
                  variant="ghost"
                  className={GHOST}
                  onClick={() => setConfirming(false)}
                  disabled={busy}
                >
                  {t('cancel')}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="ghost"
              className={GHOST}
              onClick={() => setConfirming(true)}
              disabled={busy}
            >
              {t('disconnect')}
            </Button>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="text-error text-label-sm">
          {error}
        </p>
      )}
    </div>
  );
}
