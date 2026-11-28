import { Link } from '@/i18n/navigation';

export default function CommunityState({
  message,
  action,
}: {
  message: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="space-y-sm py-24 text-center">
      <p className="font-body-md text-on-surface-variant">{message}</p>
      {action && (
        <Link
          href={action.href}
          className="inline-flex min-h-[48px] items-center justify-center rounded border border-outline-variant px-6 font-label-bold text-label-bold text-on-surface hover:bg-surface-700"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
