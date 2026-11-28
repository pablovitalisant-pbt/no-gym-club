interface T {
  (key: string): string;
}

const TAB_IDS = ['progress', 'report'] as const;
type TabId = (typeof TAB_IDS)[number];

/** Segmented control shared by Progreso and Reporte; keeps both URLs. */
export function ProgressTabs({
  locale,
  active,
  t,
}: {
  locale: string;
  active: TabId;
  t: T;
}) {
  const tabs: { id: TabId; href: string; label: string }[] = [
    { id: 'progress', href: `/${locale}/progress`, label: t('tabs.progress') },
    { id: 'report', href: `/${locale}/weekly-report`, label: t('tabs.report') },
  ];

  return (
    <nav
      aria-label={t('tabs.ariaLabel')}
      className="inline-flex items-center gap-xs rounded-full bg-surface-800 p-1"
    >
      {tabs.map(({ id, href, label }) => (
        <a
          key={id}
          href={href}
          aria-current={active === id ? 'page' : undefined}
          className={`inline-flex min-h-[48px] items-center rounded-full px-sm font-label-bold text-label-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            active === id
              ? 'bg-accent text-on-primary'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
