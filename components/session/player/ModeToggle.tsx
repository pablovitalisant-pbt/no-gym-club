'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { RunMode } from '@/lib/session/continuous';

interface Props {
  mode: RunMode;
  onChange: (mode: RunMode) => void;
}

/** Auto (corre sola) | Manual (espera "Continuar"), en divulgación. */
export default function ModeToggle({ mode, onChange }: Props) {
  const t = useTranslations('session');
  const [open, setOpen] = useState(false);
  const options: { value: RunMode; label: string }[] = [
    { value: 'auto', label: t('modeAuto') },
    { value: 'manual', label: t('modeManual') },
  ];
  const current = options.find((option) => option.value === mode)?.label ?? '';

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="player-mode"
        className="inline-flex items-center min-h-[48px] font-label-bold text-label-sm text-on-surface-variant"
      >
        {t('modeLabel')} · {current}
      </button>
      {open && (
        <div
          id="player-mode"
          role="radiogroup"
          aria-label={t('modeLabel')}
          className="flex gap-1 rounded border border-outline-variant bg-surface-900 p-1"
        >
          {options.map((option) => {
            const active = option.value === mode;
            return (
              <button
                key={option.value}
                onClick={() => onChange(option.value)}
                role="radio"
                aria-checked={active}
                className={`min-h-[48px] rounded px-4 font-label-bold text-label-sm transition-colors motion-reduce:transition-none ${active ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
