'use client';

import { Link, usePathname } from '@/i18n/navigation';
import { House, CalendarDays, TrendingUp, Users, LayoutDashboard } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { formatNavBadge, isNavItemActive } from '@/lib/nav';

const ICON_BY_HREF: Record<string, LucideIcon> = {
  '/dashboard': House,
  '/program': CalendarDays,
  '/progress': TrendingUp,
  '/community': Users,
};

interface NavItem {
  href: string;
  label: string;
  badge?: number;
}

export default function BottomNavBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  // ponytail: la evaluación es un flujo enfocado; sin barra inferior
  if (pathname.startsWith('/assessment')) return null;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface-800 px-2 pb-safe h-16 border-t border-outline">
      {items.map((item) => {
        const isActive = isNavItemActive(pathname, item.href);
        const badge = formatNavBadge(item.badge);
        const Icon = ICON_BY_HREF[item.href] || LayoutDashboard;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex flex-col items-center justify-center pt-1 transition-colors duration-150 w-20 min-h-[48px]
              ${isActive
                ? 'text-accent border-t-2 border-accent'
                : 'text-on-surface-variant hover:text-accent'
              }
            `}
          >
            <Icon size={20} className={isActive ? 'fill-accent' : ''} />
            {badge ? (
              <span className="absolute top-0 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-error text-on-error text-[10px] leading-[18px] text-center font-bold">
                {badge}
              </span>
            ) : null}
            <span className="font-label-bold text-[12px]">
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
