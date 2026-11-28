'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

const DESTINATIONS = [
  { id: 'nearby', href: '/community', label: 'sectionNearby' },
  { id: 'requests', href: '/community/requests', label: 'sectionRequests' },
  { id: 'chats', href: '/community/chats', label: 'sectionChats' },
] as const;

export type CommunitySection = (typeof DESTINATIONS)[number]['id'];

export default function CommunitySectionHeader({ active }: { active: CommunitySection }) {
  const t = useTranslations('community');

  return (
    <nav aria-label={t('sectionLabel')} className="flex flex-wrap gap-xs">
      {DESTINATIONS.map((destination) => (
        <Link
          key={destination.id}
          href={destination.href}
          aria-current={destination.id === active ? 'page' : undefined}
          className={`inline-flex min-h-[48px] items-center rounded px-4 font-label-bold text-label-bold transition-colors ${
            destination.id === active
              ? 'bg-primary-container text-on-primary-container'
              : 'text-on-surface-variant hover:bg-surface-700 hover:text-on-surface'
          }`}
        >
          {t(destination.label)}
        </Link>
      ))}
    </nav>
  );
}
