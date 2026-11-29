'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { saveSessionLog } from './actions';
import { errorText } from '@/lib/errors/generic';
import type { SessionData } from '@/lib/types/session';

const RPE_DESCRIPTORS = [
  { value: 1, key: 'rpeVeryEasy' },
  { value: 2, key: 'rpeVeryEasy' },
  { value: 3, key: 'rpeEasy' },
  { value: 4, key: 'rpeEasy' },
  { value: 5, key: 'rpeModerate' },
  { value: 6, key: 'rpeModerate' },
  { value: 7, key: 'rpeHard' },
  { value: 8, key: 'rpeHard' },
  { value: 9, key: 'rpeVeryHard' },
  { value: 10, key: 'rpeMaximal' },
];

type FormState = 'idle' | 'saving' | 'error';

interface LogFormProps {
  sessionId: string;
  session: SessionData;
  onSaved: (rpe: number) => void;
}

export default function LogForm({ sessionId, session, onSaved }: LogFormProps) {
  const t = useTranslations('session');
  const [rpe, setRpe] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [formState, setFormState] = useState<FormState>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSave() {
    if (rpe == null) return;

    setFormState('saving');
    setErrorMsg('');

    const result = await saveSessionLog(sessionId, rpe, notes || undefined);

    if (!result.success) {
      setErrorMsg(errorText(result.error, t('logSaveError')));
      setFormState('error');
      return;
    }

    onSaved(rpe);
  }

  const selected = rpe == null ? null : RPE_DESCRIPTORS.find((d) => d.value === rpe)!;

  return (
    <div className="w-full max-w-sm space-y-md text-on-surface">
      <h3 className="font-headline-md text-headline-md text-on-surface">{t('logTitle')}</h3>

      {/* RPE: rejilla 5x2, números grandes */}
      <div>
        <p className="font-body-md text-body-md text-on-surface mb-2">{t('rpeLabel')}</p>
        <div className="grid grid-cols-5 gap-2">
          {RPE_DESCRIPTORS.map((d) => (
            <button
              key={d.value}
              type="button"
              onClick={() => setRpe(d.value)}
              aria-pressed={rpe === d.value}
              aria-label={`RPE ${d.value} — ${t(d.key)}`}
              className={`min-h-[56px] rounded border font-headline-md text-headline-md ${
                rpe === d.value
                  ? 'border-control-bg bg-control-bg text-control-fg'
                  : 'border-outline-variant bg-surface-800 text-on-surface'
              }`}
            >
              {d.value}
            </button>
          ))}
        </div>
        <p className="mt-2 min-h-6 font-body-md text-body-md font-bold text-on-surface" aria-live="polite">
          {selected ? t(selected.key) : ''}
        </p>
      </div>

      {/* Notes */}
      <div>
        <p className="font-body-md text-body-md text-on-surface mb-1">{t('notesLabel')}</p>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full rounded border border-outline-variant bg-surface-800 px-sm py-sm font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-control-bg resize-none"
          placeholder={t('notesLabel')}
        />
      </div>

      {formState === 'error' && (
        <p role="alert" className="font-body-md text-body-md text-error break-words">
          {errorMsg}
        </p>
      )}

      <Button onClick={handleSave} disabled={rpe == null || formState === 'saving'} className="w-full">
        {formState === 'saving' ? t('saving') : t('save')}
      </Button>
    </div>
  );
}
