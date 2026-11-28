'use client';

import { useTranslations } from 'next-intl';
import { Pause, Play, SkipForward, Square } from 'lucide-react';

interface Props {
  running: boolean;
  onPauseToggle: () => void;
  onSkip: () => void;
  onStopRequest: () => void;
  /** false en segmentos de reps: saltar perdería la serie sin registrar. */
  canSkip?: boolean;
}

/** Pausa/reanudar es la acción primaria; saltar y detener quedan en iconos. */
export default function PlayerControls({
  running,
  onPauseToggle,
  onSkip,
  onStopRequest,
  canSkip = true,
}: Props) {
  const t = useTranslations('session');
  return (
    <div className="w-full max-w-sm flex flex-col gap-2">
      <button
        onClick={onPauseToggle}
        className="w-full min-h-[64px] h-16 px-2 rounded bg-control-bg text-control-fg flex items-center justify-center gap-2 font-label-bold text-base"
      >
        {running ? <Pause size={22} /> : <Play size={22} />}
        {running ? t('pause') : t('resume')}
      </button>
      <div className="flex w-full gap-2">
        {canSkip && (
          <button
            onClick={onSkip}
            aria-label={t('skip')}
            className="flex-1 min-w-0 min-h-[64px] h-16 rounded border border-outline-variant bg-surface-800 text-on-surface flex items-center justify-center"
          >
            <SkipForward size={22} />
          </button>
        )}
        <button
          onClick={onStopRequest}
          aria-label={t('stop')}
          className="flex-1 min-w-0 min-h-[64px] h-16 rounded border border-outline-variant bg-surface-800 text-on-surface flex items-center justify-center"
        >
          <Square size={20} />
        </button>
      </div>
    </div>
  );
}
