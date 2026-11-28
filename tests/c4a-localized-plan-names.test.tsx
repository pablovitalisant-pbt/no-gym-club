import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import type { PlanDayView } from '../lib/plan/day-view';
import type { SessionData } from '../lib/types/session';
import { buildMediaIndex, lookupMedia, resolveDisplayName } from '../lib/exercises/media-index';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, vals?: Record<string, unknown>) =>
    (key === 'planSummary' ? 'Ver el plan de hoy · {count} ejercicios' : key)
      .replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));

import DayView from '../components/plan/DayView';

const index = buildMediaIndex([
  { slug: 'push-up', name_en: 'Push-Up', name_es: 'Flexiones', gif_url: null, image_url: null },
  { slug: 'jumping-jacks', name_en: 'Jumping Jacks', name_es: null, gif_url: null, image_url: null },
]);

const session: SessionData = {
  title_es: 'Empuje',
  title_en: 'Push',
  warmup: [],
  main: [{ exercise: 'Push-Up', sets: 3, reps: '10' }],
  cooldown: [],
  rationale_es: '',
  rationale_en: '',
  science_refs: [],
};

const view: PlanDayView = {
  week: 1,
  dayNumber: 1,
  phaseIndex: 0,
  phaseName: 'Fase 1',
  day: { type: 'push', label_es: 'Empuje', label_en: 'Push', session },
  isRest: false,
};

function renderToday(locale: string) {
  return renderToStaticMarkup(
    <DayView
      view={view}
      idx={0}
      currentDayIndex={0}
      completedDayIndexes={[]}
      locale={locale}
      mediaIndex={index}
      todayCard
      onStart={() => {}}
      onGoToCurrent={() => {}}
      completing={false}
    />,
  );
}

describe('c4a — nombres de ejercicio localizados en Hoy', () => {
  it('resolveDisplayName usa name_es en es y name_en en en', () => {
    expect(resolveDisplayName('Push-Up', 'es', index)).toBe('Flexiones');
    expect(resolveDisplayName('Push-Up', 'en', index)).toBe('Push-Up');
  });

  it('resolveDisplayName cae al nombre crudo sin indice o sin traduccion, limpiando (male)', () => {
    expect(resolveDisplayName('Push-Up (male)', 'es', {})).toBe('Push-Up');
    expect(resolveDisplayName('Jumping Jacks (male)', 'es', index)).toBe('Jumping Jacks');
  });

  it('el indice conserva el comportamiento anterior de lookupMedia', () => {
    expect(lookupMedia('push-up', index)?.slug).toBe('push-up');
    expect(buildMediaIndex([{ slug: 's', name_en: 'Squat' }])['squat'].name_es).toBeNull();
  });

  it('Hoy en es muestra el nombre en espanol', () => {
    const html = renderToday('es');
    expect(html).toContain('Flexiones');
    expect(html).not.toContain('Push-Up');
  });

  it('Hoy en en muestra el nombre en ingles', () => {
    expect(renderToday('en')).toContain('Push-Up');
  });

  it('la pantalla Hoy pide name_es y pasa el indice a TodayCard', () => {
    const page = readFileSync(resolve(__dirname, '../app/[locale]/(app)/dashboard/page.tsx'), 'utf-8');
    expect(page).toContain('name_es');
    const dayView = readFileSync(resolve(__dirname, '../components/plan/DayView.tsx'), 'utf-8');
    const todayCall = dayView.slice(dayView.indexOf('<TodayCard'), dayView.indexOf('/>', dayView.indexOf('<TodayCard')));
    expect(todayCall).toContain('mediaIndex={mediaIndex}');
    const today = readFileSync(resolve(__dirname, '../components/plan/TodayCard.tsx'), 'utf-8');
    expect(today).toContain('resolveDisplayName');
  });

  it('la lista del plan usa el mismo resolvedor', () => {
    const list = readFileSync(resolve(__dirname, '../components/plan/PlanExerciseList.tsx'), 'utf-8');
    expect(list).toContain('resolveDisplayName');
  });
});
