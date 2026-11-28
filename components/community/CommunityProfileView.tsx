'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/Button';
import { communityErrorKey } from '@/lib/community/errors';
import type { CommunityConnection, CommunityPerson } from '@/lib/community/types';
import { REPORT_MAX } from '@/lib/community/validate';
import CommunityAvatar from './CommunityAvatar';
import ConnectionActions from './ConnectionActions';
import { blockCommunityUser, reportCommunityUser } from '../../app/[locale]/(app)/community/actions';

const LEVELS = ['untrained_extreme', 'untrained', 'beginner', 'intermediate', 'advanced'];
const GOALS = ['lose_weight', 'build_muscle', 'improve_endurance', 'master_skills', 'general_fitness'];

const GHOST = 'border-input text-on-surface hover:bg-surface-700';
const DANGER = 'border-error text-error hover:bg-surface-700';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';
const CARD = 'rounded border border-outline-variant bg-surface-800 p-md';

interface Props {
  person: CommunityPerson;
  connection: CommunityConnection | null;
  myId: string;
  chatEnabled: boolean;
}

export default function CommunityProfileView({ person, connection, myId, chatEnabled }: Props) {
  const t = useTranslations('community');
  const router = useRouter();
  const name = person.display_name?.trim() || '?';

  const [blockStep, setBlockStep] = useState<'idle' | 'confirm' | 'saving'>('idle');
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reportState, setReportState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [blockError, setBlockError] = useState('');

  async function confirmBlock() {
    setBlockStep('saving');
    setBlockError('');
    const res = await blockCommunityUser(person.user_id);
    if (!res.success) {
      setBlockError(t(communityErrorKey(res.error ?? '')));
      setBlockStep('idle');
      return;
    }
    router.push('/community');
    router.refresh();
  }

  async function sendReport() {
    setReportState('saving');
    const res = await reportCommunityUser(person.user_id, reason);
    setReportState(res.success ? 'done' : 'error');
  }

  const level = person.level && LEVELS.includes(person.level) ? t(`levels.${person.level}`) : null;
  const goal = person.primary_goal && GOALS.includes(person.primary_goal) ? t(`goals.${person.primary_goal}`) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-lg">
      <Link
        href="/community"
        className={`-mx-2 inline-flex min-h-[48px] items-center rounded px-2 text-label-sm text-on-surface-variant hover:bg-surface-700 hover:text-on-surface ${FOCUS}`}
      >
        {t('back')}
      </Link>

      <section className={`${CARD} space-y-md`}>
        <div className="flex items-center gap-md">
          <CommunityAvatar url={person.avatar_url} name={name} size="md" />
          <h1 className="min-w-0 font-headline-md text-headline-md text-on-surface [overflow-wrap:anywhere]">
            {name}
          </h1>
        </div>

        {level && <p className="text-on-surface">{t('level')}: {level}</p>}
        {goal && <p className="text-on-surface">{t('goal')}: {goal}</p>}
        {person.focus_areas && person.focus_areas.length > 0 && (
          <p className="text-on-surface">{t('focus')}: {person.focus_areas.join(', ')}</p>
        )}
        {person.comuna && <p className="text-on-surface">{t('comuna')}: {person.comuna}</p>}
        <p className="text-on-surface-variant">
          {person.distance_km != null
            ? t('distance', { km: person.distance_km })
            : t('noDistance')}
        </p>
        {person.bio && (
          <div className="space-y-xs">
            <h2 className="font-label-bold text-label-sm text-on-surface-variant">{t('about')}</h2>
            <p className="whitespace-pre-wrap text-on-surface">{person.bio}</p>
          </div>
        )}

        {chatEnabled && (
          <ConnectionActions
            myId={myId}
            targetUserId={person.user_id}
            name={name}
            connection={connection}
          />
        )}
      </section>

      <details className={CARD}>
        <summary
          className={`flex min-h-[48px] cursor-pointer items-center rounded font-label-bold text-label-bold text-on-surface ${FOCUS}`}
        >
          {t('moreActions')}
        </summary>

        <div className="mt-sm space-y-md">
          {blockStep === 'idle' ? (
            <Button variant="ghost" className={GHOST} onClick={() => setBlockStep('confirm')}>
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
          {blockError && (
            <p role="alert" className="text-error text-label-sm">
              {blockError}
            </p>
          )}

          {reportOpen ? (
            <div role="group" aria-label={t('reportTitle')} className="space-y-sm">
              <label
                htmlFor="report-reason"
                className="block font-label-bold text-label-sm text-on-surface-variant"
              >
                {t('reportReason')}
              </label>
              <textarea
                id="report-reason"
                maxLength={REPORT_MAX}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className={`w-full rounded border border-input bg-surface-900 p-sm text-on-surface ${FOCUS}`}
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
        </div>
      </details>
    </div>
  );
}
