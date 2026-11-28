'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/Button';
import { communityErrorKey } from '@/lib/community/errors';
import CommunityAvatar from './CommunityAvatar';
import { blockCommunityUser, reportCommunityUser } from '../../app/[locale]/(app)/community/actions';
import { REPORT_MAX } from '@/lib/community/validate';

const GHOST = 'border-input text-on-surface hover:bg-surface-700';
const DANGER = 'border-error text-error hover:bg-surface-700';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';
const FIELD = `w-full rounded border border-input bg-surface-900 p-sm text-on-surface ${FOCUS}`;

interface Props {
  otherUserId: string;
  name: string;
  avatarUrl: string | null;
  disabled: boolean;
}

export default function ChatHeader({ otherUserId, name, avatarUrl, disabled }: Props) {
  const t = useTranslations('community');
  const router = useRouter();
  const [blockStep, setBlockStep] = useState<'idle' | 'confirm' | 'saving'>('idle');
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reportState, setReportState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function confirmBlock() {
    setBlockStep('saving');
    setError('');
    const res = await blockCommunityUser(otherUserId);
    if (!res.success) {
      setError(t(communityErrorKey(res.error ?? '')));
      setBlockStep('idle');
      return;
    }
    router.push('/community');
    router.refresh();
  }

  async function sendReport() {
    setReportState('saving');
    const res = await reportCommunityUser(otherUserId, reason);
    setReportState(res.success ? 'done' : 'error');
  }

  return (
    <header className="rounded border border-outline-variant bg-surface-800 p-md space-y-sm">
      <div className="flex items-center gap-sm">
        <Link
          href="/community/chats"
          className={`-mx-2 inline-flex min-h-[48px] items-center rounded px-2 text-label-sm text-on-surface-variant hover:bg-surface-700 hover:text-on-surface ${FOCUS}`}
        >
          {t('back')}
        </Link>
        <CommunityAvatar url={avatarUrl} name={name} />
        <Link
          href={`/community/${otherUserId}`}
          className={`min-w-0 flex-1 truncate font-label-bold text-label-bold text-on-surface ${FOCUS}`}
        >
          {name}
        </Link>
      </div>

      <details aria-label={t('chatActions')}>
        <summary
          className={`inline-flex min-h-[48px] cursor-pointer list-none items-center rounded border border-input px-sm font-label-bold text-label-sm text-on-surface hover:bg-surface-700 ${FOCUS}`}
        >
          {t('menu')}
        </summary>

        <div className="mt-sm space-y-sm">
          {reportOpen ? (
            <div role="group" aria-label={t('reportTitle')} className="space-y-sm">
              <label
                htmlFor="chat-report"
                className="block font-label-bold text-label-sm text-on-surface-variant"
              >
                {t('reportReason')}
              </label>
              <textarea
                id="chat-report"
                maxLength={REPORT_MAX}
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className={FIELD}
                placeholder={t('reportPlaceholder')}
              />
              {reportState === 'done' ? (
                <p role="status" className="text-success text-label-sm">
                  {t('reportDone')}
                </p>
              ) : (
                <div className="flex flex-wrap gap-sm">
                  <Button
                    variant="ghost"
                    className={GHOST}
                    onClick={sendReport}
                    disabled={reportState === 'saving' || !reason.trim()}
                  >
                    {t('reportSend')}
                  </Button>
                  <Button variant="ghost" className={GHOST} onClick={() => setReportOpen(false)}>
                    {t('cancel')}
                  </Button>
                </div>
              )}
              {reportState === 'error' && (
                <p role="alert" className="text-error text-label-sm">
                  {t('reportError')}
                </p>
              )}
            </div>
          ) : (
            <Button variant="ghost" className={GHOST} onClick={() => setReportOpen(true)}>
              {t('report')}
            </Button>
          )}

          {blockStep === 'idle' ? (
            <Button
              variant="ghost"
              className={DANGER}
              onClick={() => setBlockStep('confirm')}
              disabled={disabled}
            >
              {t('block')}
            </Button>
          ) : (
            <div
              role="group"
              aria-label={t('blockConfirm', { name })}
              className="space-y-sm rounded border border-outline-variant bg-surface-900 p-sm"
            >
              <p className="text-on-surface">{t('blockConfirm', { name })}</p>
              <div className="flex flex-wrap gap-sm">
                <Button
                  variant="ghost"
                  className={DANGER}
                  onClick={confirmBlock}
                  disabled={blockStep === 'saving'}
                >
                  {t('confirm')}
                </Button>
                <Button
                  variant="ghost"
                  className={GHOST}
                  onClick={() => setBlockStep('idle')}
                  disabled={blockStep === 'saving'}
                >
                  {t('cancel')}
                </Button>
              </div>
            </div>
          )}
          {error && (
            <p role="alert" className="text-error text-label-sm">
              {error}
            </p>
          )}
        </div>
      </details>
    </header>
  );
}
