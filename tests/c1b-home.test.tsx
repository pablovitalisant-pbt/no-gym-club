import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import type { PlanDayView } from '../lib/plan/day-view';
import type { PlanData } from '../lib/types/plan';
import type { SessionData } from '../lib/types/session';

const DICT: Record<string, string> = {
  'home.title': 'Hoy',
  'home.planSummary': 'Ver el plan de hoy · {count} ejercicios',
  'home.weekTitle': 'Tu semana',
  'home.weekCta': 'Ver la semana',
  'home.programLink': 'Ver el programa completo',
  'home.progressCta': 'Ver progreso',
  'home.doneBody': 'Tu sesión de hoy ya está registrada.',
  'home.retry': 'Reintentar',
  'home.cellAria': 'Semana {week}, día {day}: {status}',
  'home.statusDone': 'Hecho',
  'home.statusCurrent': 'Hoy',
  'home.statusRest': 'Descanso',
  'home.statusPending': 'Pendiente',
  planSummary: 'Ver el plan de hoy · {count} ejercicios',
  weekTitle: 'Tu semana',
  weekCta: 'Ver la semana',
  progressCta: 'Ver progreso',
  doneBody: 'Tu sesión de hoy ya está registrada.',
  cellAria: 'Semana {week}, día {day}: {status}',
  statusDone: 'Hecho',
  statusCurrent: 'Hoy',
  statusRest: 'Descanso',
  statusPending: 'Pendiente',
  startTraining: 'Empezar entrenamiento',
  startSessionComingSoon: 'Empezar sesión',
  goToCurrentDay: 'Ir al día actual',
  todayTitle: 'Entrenamiento de hoy',
  todayRestTitle: 'Hoy descansas',
  restBody: 'Recupera, camina y estira.',
  estimatedMinutes: '~{minutes} min',
  exerciseCount: '{count} ejercicios',
  'dayTypes.push': 'Empuje',
  'dayTypes.rest': 'Descanso',
  weekDay: 'Semana {week} · Día {day}',
  previousDay: 'Día anterior',
  nextDay: 'Día siguiente',
  currentDay: 'Día actual',
  markCurrentDay: 'Marcar como día actual',
  completing: 'Guardando...',
  completedDay: 'Día completado',
  completeWithoutLog: 'Marcar como hecho sin registrar',
  warmup: 'Calentamiento',
  main: 'Parte principal',
  restDay: 'Día de descanso',
};

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, vals?: Record<string, unknown>) =>
    (DICT[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));

import TodayCard from '../components/plan/TodayCard';
import WeekStrip from '../components/plan/WeekStrip';

const session: SessionData = {
  title_es: 'Empuje',
  title_en: 'Push',
  warmup: [{ exercise: 'Jumping jacks', duration_seconds: 30, sets: 1 }],
  main: [{ exercise: 'Flexiones', sets: 2, reps: '10', rest_seconds: 60 }],
  cooldown: [],
  rationale_es: '',
  rationale_en: '',
  science_refs: [],
};

function view(overrides: Partial<PlanDayView> = {}): PlanDayView {
  return {
    week: 1,
    dayNumber: 2,
    phaseIndex: 0,
    phaseName: 'Fase 1',
    day: { type: 'push', label_es: 'Empuje', label_en: 'Push', session },
    isRest: false,
    ...overrides,
  };
}

const restView = view({
  day: { type: 'rest', label_es: 'Descanso', label_en: 'Rest', session: null },
  isRest: true,
});

function renderCard(props: Partial<Parameters<typeof TodayCard>[0]> = {}) {
  return renderToStaticMarkup(
    <TodayCard
      view={view()}
      locale="es"
      isCurrent
      isCompleted={false}
      startEnabled
      completing={false}
      onStart={() => {}}
      {...props}
    />,
  );
}

/** Cuenta cuántos elementos llevan la clase del CTA primario (bg-accent). */
function primaryCtaCount(html: string): number {
  return (html.match(/<(a|button)[^>]*class="[^"]*bg-accent/g) ?? []).length;
}

describe('C1b — Hoy tiene un solo objetivo: empezar el entrenamiento', () => {
  it('entrena hoy: muestra tipo una vez, título, meta, CTA único y plan plegado', () => {
    const html = renderCard();
    expect(html).toContain('Empuje');
    expect(html).toContain('Entrenamiento de hoy');
    expect(html).toContain('~2 min');
    expect(html).toContain('2 ejercicios');
    expect(primaryCtaCount(html)).toBe(1);
    expect(html).toContain('Empezar entrenamiento');
    // ninguna sección nace abierta y el detalle vive tras un resumen
    expect(html).toContain('<details');
    expect(html).not.toContain('<details open');
    expect(html).toContain('Ver el plan de hoy · 2 ejercicios');
    const sum = html.indexOf('Ver el plan de hoy');
    expect(html.indexOf('Empezar entrenamiento')).toBeLessThan(sum);
  });

  it('un solo CTA primario en todos los estados de la tarjeta', () => {
    expect(primaryCtaCount(renderCard())).toBe(1);
    expect(primaryCtaCount(renderCard({ isCompleted: true }))).toBe(1);
    expect(primaryCtaCount(renderCard({ isCurrent: false }))).toBe(1);
    expect(primaryCtaCount(renderCard({ view: restView }))).toBe(1);
  });

  it('descanso ofrece "Ver la semana" hacia Programa', () => {
    const html = renderCard({ view: restView });
    expect(html).toContain('Hoy descansas');
    expect(html).toContain('Ver la semana');
    expect(html).toContain('href="/es/program"');
  });

  it('sesión hecha hoy ofrece "Ver progreso" y no ofrece empezar', () => {
    const html = renderCard({ isCompleted: true });
    expect(html).toContain('Ver progreso');
    expect(html).toContain('href="/es/progress"');
    expect(html).not.toContain('Empezar entrenamiento');
    expect(html).not.toContain('<details');
  });

  it('día no actual ofrece "Ir al día actual" y no ofrece empezar', () => {
    const html = renderCard({ isCurrent: false });
    expect(html).toContain('Ir al día actual');
    expect(html).not.toContain('Empezar entrenamiento');
  });

  it('la tira de la semana tiene 7 celdas y declara su estado por aria y texto', () => {
    const es = JSON.parse(readFileSync(resolve(__dirname, '../messages/es.json'), 'utf-8'));
    const plan = {
      version: 2,
      total_weeks: 12,
      phase_weeks: 4,
      phases: [
        {
          name_es: 'Fase 1',
          name_en: 'Phase 1',
          week_template: Array.from({ length: 7 }, () => ({
            type: 'push',
            label_es: 'Empuje',
            label_en: 'Push',
            session,
          })),
        },
      ],
    } as unknown as PlanData;
    const html = renderToStaticMarkup(
      <WeekStrip plan={plan} currentDayIndex={0} completedDayIndexes={[1]} locale="es" />,
    );
    const anchors = html.match(/<a [^>]*href="\/es\/program\?day=\d+"/g) ?? [];
    expect(anchors).toHaveLength(7);
    expect(html).toContain('aria-label="Semana 1, día 1: Hoy"');
    expect(html).toContain('aria-label="Semana 1, día 2: Hecho"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('sr-only');
    expect(es.home.statusDone).toBe('Hecho');
    expect(es.home.statusPending).toBe('Pendiente');
  });

  it('Hoy/DayView/WeekStrip no usan uppercase ni colores en duro', () => {
    for (const f of ['TodayCard.tsx', 'DayView.tsx', 'PlanDashboard.tsx', 'WeekStrip.tsx']) {
      const src = readFileSync(resolve(__dirname, '../components/plan', f), 'utf-8');
      expect(src, `${f} usa uppercase`).not.toMatch(/uppercase/);
      expect(src, `${f} tiene color en duro`).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    }
  });

  it('las cadenas home.* son simétricas ES/EN y ES no está en inglés', () => {
    const es = JSON.parse(readFileSync(resolve(__dirname, '../messages/es.json'), 'utf-8'));
    const en = JSON.parse(readFileSync(resolve(__dirname, '../messages/en.json'), 'utf-8'));
    expect(Object.keys(es.home).sort()).toEqual(Object.keys(en.home).sort());
    for (const k of Object.keys(es.home)) {
      expect(typeof es.home[k], `home.${k}`).toBe('string');
      expect(es.home[k], `home.${k} en inglés`).not.toMatch(
        /\b(Start|See|Today|Week|Progress|Retry|Done|Rest|Pending|Your)\b/,
      );
    }
    expect(es.home.title).not.toBe(en.home.title);
    expect(es.home.planSummary).not.toBe(en.home.planSummary);
  });

  it('Hoy no conserva las acciones de gestión (viven en Programa)', () => {
    const src = readFileSync(resolve(__dirname, '../components/plan/PlanDashboard.tsx'), 'utf-8');
    expect(src).not.toMatch(/PlanCalendar|CalendarDays|completedCount|needsNextPhase|programTitle/);
    expect(src).not.toContain('Calendario');
    expect(src).toContain('WeekStrip');
    expect(src).toContain("useTranslations('home')");
    expect(src).toContain("('programLink')");
    // los estados con acción siguen existiendo
    expect(src).toContain('assessmentCta');
    expect(src).toContain('CreatePlanCard');
    expect(src).toContain("('retry')");
  });

  it('la página Hoy usa h1 útil, columna <=1020px y estados de carga/error', () => {
    const page = readFileSync(resolve(__dirname, '../app/[locale]/(app)/dashboard/page.tsx'), 'utf-8');
    expect(page).not.toContain('>Dashboard<');
    expect(page).toContain("namespace: 'home'");
    expect(page).toContain("th('title')");
    expect(page).toContain('max-w-[1020px]');
    const loading = readFileSync(resolve(__dirname, '../app/[locale]/(app)/dashboard/loading.tsx'), 'utf-8');
    expect(loading).toContain('aria-busy');
    const error = readFileSync(resolve(__dirname, '../app/[locale]/(app)/dashboard/error.tsx'), 'utf-8');
    expect(error).toContain("useTranslations('home')");
    expect(error).toContain("t('retry')");
    expect(error).toContain('reset');
  });
});
