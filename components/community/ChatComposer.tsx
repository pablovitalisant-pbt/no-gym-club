'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { MESSAGE_MAX } from '@/lib/community/validate';

const FIELD =
  'w-full rounded border border-input bg-surface-900 p-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50';

interface Props {
  draft: string;
  sendable: boolean;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onSend: () => void;
}

export default function ChatComposer({ draft, sendable, onChange, onKeyDown, onSend }: Props) {
  const t = useTranslations('community');

  return (
    <div className="space-y-xs">
      <label htmlFor="chat-message" className="block font-label-bold text-label-sm text-on-surface-variant">
        {t('messageLabel')}
      </label>
      <textarea
        id="chat-message"
        rows={2}
        maxLength={MESSAGE_MAX}
        value={draft}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        disabled={!sendable}
        placeholder={t('messagePlaceholder')}
        className={FIELD}
      />
      <div className="flex items-center justify-between gap-sm">
        <span className="text-on-surface-variant text-label-sm">
          {draft.length >= MESSAGE_MAX - 100 ? `${draft.length}/${MESSAGE_MAX}` : ''}
        </span>
        <Button type="button" onClick={onSend} disabled={!sendable || !draft.trim()}>
          {t('sendButton')}
        </Button>
      </div>
    </div>
  );
}
