'use client';

import { useLocale, useTranslations } from 'next-intl';
import { formatTime, type ChatRow } from '@/lib/community/chat';

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';
const OLDER = `inline-flex min-h-[48px] items-center rounded px-2 text-label-sm text-on-surface-variant underline hover:bg-surface-700 hover:text-on-surface ${FOCUS} disabled:opacity-50`;

interface Props {
  rows: ChatRow[];
  myId: string;
  onLoadOlder: () => void;
  loadingOlder: boolean;
  onRetry: (id: string, body: string) => void;
}

export default function ChatMessages({ rows, myId, onLoadOlder, loadingOlder, onRetry }: Props) {
  const t = useTranslations('community');
  const locale = useLocale();

  if (rows.length === 0) {
    return (
      <p className="rounded border border-outline-variant bg-surface-800 p-md text-on-surface-variant text-label-sm">
        {t('noMessages')}
      </p>
    );
  }

  return (
    <div className="space-y-sm">
      <button type="button" onClick={onLoadOlder} disabled={loadingOlder} className={OLDER}>
        {t('loadOlder')}
      </button>
      <ol className="space-y-sm">
        {rows.map((row) =>
          row.type === 'day' ? (
            <li
              key={`day-${row.key}`}
              data-day-separator
              className="text-center text-on-surface-variant text-label-sm"
            >
              {row.label}
            </li>
          ) : (
            <li
              key={row.message.id}
              data-own={row.message.sender_id === myId ? 'true' : 'false'}
              className={`flex flex-col ${row.message.sender_id === myId ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-wrap break-words rounded px-4 py-2 text-on-surface ${
                  row.message.sender_id === myId
                    ? 'bg-surface-700'
                    : 'border border-outline-variant bg-surface-800'
                }`}
              >
                <span className="sr-only">
                  {row.message.sender_id === myId ? t('messageFromYou') : t('messageFromOther')}:{' '}
                </span>
                {row.message.body}
              </div>
              <span className="text-on-surface-variant text-label-sm">
                {formatTime(row.message.created_at, locale)}
                {row.message.status === 'sending' && ` · ${t('sending')}`}
              </span>
              {row.message.status === 'failed' && (
                <span role="alert" className="text-error text-label-sm">
                  {t('notSent')} ·{' '}
                  <button
                    type="button"
                    onClick={() => onRetry(row.message.id, row.message.body)}
                    className={`inline-flex min-h-[48px] items-center rounded px-2 underline ${FOCUS}`}
                  >
                    {t('retry')}
                  </button>
                </span>
              )}
            </li>
          ),
        )}
      </ol>
    </div>
  );
}
