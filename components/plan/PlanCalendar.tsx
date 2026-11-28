'use client';

import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { buildCalendar } from '@/lib/plan/calendar';
import type { PlanData } from '@/lib/types/plan';

export default function PlanCalendar({
  plan,
  viewedIdx,
  currentDayIndex,
  completedDayIndexes,
  locale,
  onSelect,
  onClose,
  inline = false,
}: {
  plan: PlanData;
  viewedIdx: number;
  currentDayIndex: number;
  completedDayIndexes: number[];
  locale: string;
  onSelect: (idx: number) => void;
  onClose?: () => void;
  inline?: boolean;
}) {
  const t = useTranslations('dashboard.plan');
  const blocks = buildCalendar(plan, currentDayIndex, completedDayIndexes, locale);
  const currentPhase = Math.floor(currentDayIndex / 28);

  const phaseTitle = (block: (typeof blocks)[number]) => {
    const n = block.phaseIndex + 1;
    if (!block.name) return t('phaseFallback', { n });
    // Evita "Fase 1 · Fase 1": si el nombre ya trae su número, se usa tal cual.
    const numbered = new RegExp(`^(fase|phase)\\s*${n}\\b`, 'i').test(block.name);
    return numbered ? block.name : t('phaseHeader', { n, name: block.name });
  };

  const content = (
      <div className={inline ? 'bg-surface-800 brutalist-border p-sm md:p-md' : 'max-w-3xl mx-auto bg-surface-800 brutalist-border p-sm md:p-md'}>
        <div className="flex items-center justify-between mb-md">
          <h2 className="font-headline-md text-headline-md text-on-surface">
            {t('calendar')}
          </h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t('closeCalendar')}
              className="p-2 border border-border text-text-primary"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {blocks.map((block) => (
          <details
            key={block.phaseIndex}
            open={block.phaseIndex === currentPhase}
            className="mb-md last:mb-0"
          >
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center font-label-bold text-label-bold text-primary">
              {phaseTitle(block)}
            </summary>
            <div className="grid grid-cols-7 gap-1 pt-sm">
              {block.cells.map((cell) => {
                const status = cell.completed
                  ? t('statusDone')
                  : cell.current
                    ? t('statusCurrent')
                    : cell.rest
                      ? t('statusRest')
                      : t('statusPending');
                return (
                  <button
                    key={cell.idx}
                    type="button"
                    disabled={cell.disabled}
                    onClick={() => onSelect(cell.idx)}
                    aria-label={t('calendarAria', {
                      week: cell.week,
                      day: cell.weekday + 1,
                      status,
                    })}
                    aria-current={cell.current ? 'step' : undefined}
                    className={[
                      'aspect-square border text-label-sm font-label-bold',
                      cell.completed ? 'bg-primary text-on-primary' : 'bg-surface-800 text-on-surface',
                      cell.current ? 'border-2 border-primary' : 'border-border',
                      cell.idx === viewedIdx ? 'border-accent' : '',
                      cell.rest && !cell.completed ? 'opacity-40' : '',
                      cell.disabled ? 'opacity-30 cursor-not-allowed' : '',
                    ].join(' ')}
                  >
                    {cell.dayInPhase + 1}
                  </button>
                );
              })}
            </div>
            {!block.generated && (
              <p className="text-label-sm text-on-surface-variant mt-sm">
                {t('phaseNotGenerated')}
              </p>
            )}
          </details>
        ))}
      </div>
  );

  if (inline) return content;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-scrim/80 overflow-y-auto p-sm md:p-md"
    >
      {content}
    </div>
  );
}
