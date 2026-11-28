'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { FlatExercise } from '@/lib/session/flatten';
import {
  repsTargets,
  buildRepEntries,
  inputsFrom,
} from '@/lib/session/continuous-view';
import { saveExerciseReps } from '@/app/[locale]/(session)/session/[id]/actions';
import { displayExerciseName } from '@/lib/exercises/display-name';
import { greetingText } from '@/lib/settings/greeting';

interface Props {
  sessionId: string;
  exercises: FlatExercise[];
  onDone: () => void;
  displayName?: string | null;
  /** Reps registradas durante el corrido, para prellenar las cajas. */
  recorded?: Record<string, string> | null;
  resolveName?: (name: string) => string;
}

/** Cierre del modo de corrido: reps por serie editables y luego el RPE. */
export default function ContinuousSummary({
  sessionId,
  exercises,
  onDone,
  displayName = null,
  recorded = null,
  resolveName = displayExerciseName,
}: Props) {
  const t = useTranslations('session');
  const targets = repsTargets(exercises);
  const [inputs, setInputs] = useState(() => inputsFrom(targets, recorded));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);

  async function handleSave() {
    setSaving(true);
    setSaveError(false);
    const entries = buildRepEntries(targets, inputs);
    // Lista completa: mergeLogData reemplaza el ejercicio entero, nunca un delta.
    try {
      const res = await saveExerciseReps(sessionId, entries);
      if (!res.success) {
        setSaveError(true);
        return; // conserva los inputs para reintentar
      }
      setSaved(true);
      setTimeout(onDone, 1500);
    } catch {
      setSaveError(true); // red caida: la action rechaza; permite reintentar
    } finally {
      setSaving(false);
    }
  }

  const greeting = greetingText(t.raw('summaryGreeting'), displayName);

  return (
    <div className="flex-grow flex flex-col px-margin-mobile py-md space-y-md text-on-surface bg-background">
      <h2 className="font-headline-lg text-headline-lg break-words text-on-surface">
        {t('summaryTitle')}
      </h2>
      {greeting && <p className="font-body-lg text-body-lg text-on-surface break-words">{greeting}</p>}
      <p className="font-body-md text-body-md text-on-surface">{t('summaryIntro')}</p>

      {targets.length === 0 ? (
        <div className="w-full max-w-sm mx-auto space-y-md text-center">
          <p className="font-body-md text-body-md text-on-surface">{t('summaryEmpty')}</p>
          <button
            type="button"
            onClick={onDone}
            className="w-full min-h-[56px] rounded bg-control-bg text-control-fg font-label-bold text-title"
          >
            {t('continue')}
          </button>
        </div>
      ) : (
        <>
          <div className="w-full max-w-sm mx-auto space-y-md">
            {targets.map((target) => (
              <div
                key={target.index}
                className="border border-outline-variant bg-surface-800 rounded p-md"
              >
                <p className="font-title text-title text-on-surface break-words">
                  {resolveName(target.exercise)}
                </p>
                <p className="font-mono-data text-mono-data text-on-surface-variant mb-3 break-words">
                  {target.sets} x {target.reps}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(inputs[target.index] ?? []).map((value, slot) => {
                    const setN = target.bilateral ? Math.floor(slot / 2) + 1 : slot + 1;
                    const sideN = target.bilateral ? (slot % 2 === 0 ? 1 : 2) : null;
                    return (
                      <label key={slot} className="flex flex-col items-center gap-1">
                        <span className="font-label-bold text-body-md text-on-surface tabular-nums break-words">
                          {t('setNumber', { n: setN })}
                          {sideN ? `·${sideN}` : ''}
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          placeholder="0"
                          value={value}
                          onChange={(e) =>
                            setInputs((prev) => ({
                              ...prev,
                              [target.index]: prev[target.index].map((v, j) =>
                                j === slot ? e.target.value : v,
                              ),
                            }))
                          }
                          className="min-w-[64px] min-h-[56px] w-[64px] rounded border border-outline-variant bg-surface-900 text-center font-headline-md text-headline-md tabular-nums text-on-surface outline-none focus:border-control-bg"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {saveError && (
            <p role="alert" className="font-body-md text-body-md text-error text-center break-words">
              {t('summarySaveError')}
            </p>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || saved}
            className="w-full max-w-sm mx-auto min-h-[56px] rounded bg-control-bg text-control-fg font-label-bold text-title disabled:opacity-70"
          >
            {saving ? t('saving') : saved ? t('summarySaved') : t('summarySave')}
          </button>
        </>
      )}
    </div>
  );
}
