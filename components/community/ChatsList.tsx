'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import CommunityAvatar from './CommunityAvatar';
import CommunitySectionHeader from './CommunitySectionHeader';

export interface ChatItem {
  connectionId: string;
  otherUserId: string;
  name: string;
  avatarUrl: string | null;
  excerpt: string;
  time: string;
  unread: number;
}

interface Props {
  items: ChatItem[];
}

export default function ChatsList({ items }: Props) {
  const t = useTranslations('community');

  return (
    <div className="max-w-2xl space-y-lg">
      <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">
        {t('chatsTitle')}
      </h1>

      <CommunitySectionHeader active="chats" />

      {items.length === 0 ? (
        <div className="space-y-sm rounded bg-surface-800 p-md text-center">
          <p className="font-body-md text-on-surface-variant">{t('chatsEmpty')}</p>
          <Link
            href="/community"
            className="inline-flex min-h-[48px] items-center justify-center rounded border border-outline-variant px-6 font-label-bold text-label-bold text-on-surface hover:bg-surface-700"
          >
            {t('emptyChatsCta')}
          </Link>
        </div>
      ) : (
        <ul className="space-y-sm">
          {items.map((item) => (
            <li key={item.connectionId}>
              <Link
                href={`/community/chat/${item.connectionId}`}
                className="flex min-h-[56px] items-center gap-md rounded border border-outline-variant bg-surface-800 p-md transition-colors hover:bg-surface-700"
              >
                <CommunityAvatar url={item.avatarUrl} name={item.name} />
                <div className="min-w-0 flex-1">
                  <p className="font-label-bold text-label-bold text-on-surface truncate">
                    {item.name}
                  </p>
                  <p className="text-on-surface-variant text-label-sm truncate">{item.excerpt}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-xs">
                  <span className="text-on-surface-variant text-label-sm">{item.time}</span>
                  {item.unread > 0 && (
                    <span
                      data-unread="true"
                      aria-label={t('messagesLink', { count: item.unread })}
                      className="flex h-6 min-w-[24px] items-center justify-center rounded bg-accent px-1 font-label-bold text-label-sm text-on-primary"
                    >
                      {item.unread}
                    </span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
