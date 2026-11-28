'use client';

import { useTranslations } from 'next-intl';

interface Props {
  exerciseName: string;
  set: number;
  sets: number;
  showSet: boolean;
  side?: 'left' | 'right';
  prescribed: string;
  value: string;
  onChange: (value: string) => void;
  onDone: () => void;
}

function selectAll(e: { currentTarget: HTMLInputElement }) {
  const el = e.currentTarget;
  el.select();
  setTimeout(() => { if (el.isConnected) el.select(); }, 0);
}

function bump(value: string, delta: number): string {
  const n = Number.parseInt(value, 10);
  const next = Number.isFinite(n) ? Math.max(0, n + delta) : Math.max(0, delta);
  return String(next);
}

/** Serie por repeticiones: el usuario registra en el momento y marca "Serie hecha". */
export default function RepsScreen({
  exerciseName,
  set,
  sets,
  showSet,
  side,
  prescribed,
  value,
  onChange,
  onDone,
}: Props) {
  const t = useTranslations('session');
  return (
    <div className="flex-grow flex flex-col items-center justify-center bg-background text-on-surface px-margin-mobile py-md text-center">
      <h2 className="font-headline-lg text-headline-lg">{exerciseName}</h2>
      {(showSet || side) && (
        <p className="font-label-bold text-headline-lg text-on-surface mt-1">
          {showSet && t('setOf', { current: set, total: sets })}
          {side && `${showSet ? ' · ' : ''}${t('side', { n: side === 'left' ? 1 : 2 })}`}
        </p>
      )}

      <p className="font-label-bold text-label-bold tracking-widest text-on-surface-variant mt-md">
        {t('objective')}
      </p>
      <p className="font-display-lg text-display-lg leading-none text-on-surface">{prescribed}</p>

      <div className="flex items-center gap-4 my-md">
        <button
          onClick={() => onChange(bump(value, -1))}
          className="min-h-[64px] w-16 rounded border border-outline-variant bg-surface-800 text-on-surface font-headline-md text-headline-md leading-none"
          aria-label={t('repsMinus')}
        >
          −
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={value}
          onFocus={selectAll}
          onClick={selectAll}
          onChange={(e) => onChange(e.target.value)}
          aria-label={t('repsDone')}
          className="w-28 h-16 text-center font-display-lg text-headline-lg leading-none rounded border border-outline-variant bg-surface-900 text-on-surface tabular-nums"
        />
        <button
          onClick={() => onChange(bump(value, 1))}
          className="min-h-[64px] w-16 rounded border border-outline-variant bg-surface-800 text-on-surface font-headline-md text-headline-md leading-none"
          aria-label={t('repsPlus')}
        >
          +
        </button>
      </div>

      <button
        onClick={onDone}
        className="w-full max-w-sm min-h-[96px] rounded bg-control-bg text-control-fg font-display-lg text-headline-md leading-none"
      >
        {t('repsDone')}
      </button>
    </div>
  );
}
