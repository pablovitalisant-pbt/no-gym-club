import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import type { PlanData, PlanDay } from '../lib/types/plan';
import type { PlanDayView } from '../lib/plan/day-view';
import type { SessionData } from '../lib/types/session';

const DICT: Record<string, string> = {
  'dashboard.plan.calendar': 'Calendario',
  'dashboard.plan.closeCalendar': 'Cerrar',
  'dashboard.plan.calendarAria': 'Semana {week}, día {day}, {status}',
  'dashboard.plan.statusDone': 'completado',
  'dashboard.plan.statusCurrent': 'actual',
  'dashboard.plan.statusRest': 'descanso',
  'dashboard.plan.statusPending': 'pendiente',
  'dashboard.plan.phaseHeader': 'Fase {n} · {name}',
  'dashboard.plan.phaseFallback': 'Fase {n}',
  'dashboard.plan.phaseNotGenerated': 'Se genera al terminar la fase anterior',
  'dashboard.plan.todayTitle': 'Entrenamiento de hoy',
  'dashboard.plan.estimatedMinutes': '~{minutes} min',
  'dashboard.plan.exerciseCount': '{count} ejercicios',
  'dashboard.plan.startTraining': 'Empezar entrenamiento',
  'dashboard.plan.goToCurrentDay': 'Ir al día actual',
  'dashboard.plan.warmup': 'Calentamiento',
  'dashboard.plan.main': 'Parte principal',
  'dashboard.plan.finisher': 'Finisher',
  'dashboard.plan.cardio': 'Cardio',
  'dashboard.plan.cooldown': 'Vuelta a la calma',
  'dashboard.plan.dayTypes.push': 'Empuje',
  'home.planSummary': 'Ver el plan de hoy · {count} ejercicios',
  'assessment.about.title': 'Sobre ti',
  'assessment.about.hint': 'Cuatro datos para empezar.',
  'assessment.next': 'Siguiente',
  'assessment.errorTitle': 'Revisa estos campos',
  'assessment.profile.displayName': 'Nombre',
  'assessment.profile.displayNamePlaceholder': 'Tu nombre',
  'assessment.profile.displayNameHint': 'Opcional',
  'assessment.profile.age': 'Edad',
  'assessment.profile.weight': 'Peso (kg)',
  'assessment.profile.height': 'Altura (cm)',
  'assessment.profile.outOfRange': 'Valor entre {min} y {max}',
  'assessment.profile.requiredAge': 'Ingresa tu edad',
  'assessment.profile.requiredWeight': 'Ingresa tu peso',
  'assessment.profile.requiredHeight': 'Ingresa tu altura',
};

vi.mock('next-intl', () => ({
  useTranslations: (ns: string) => (key: string, vals?: Record<string, unknown>) =>
    (DICT[`${ns}.${key}`] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));

import PlanCalendar from '../components/plan/PlanCalendar';
import TodayCard from '../components/plan/TodayCard';
import { AboutStep } from '../components/assessment/AboutStep';
import { invalidProfileFields } from '../lib/assessment/validate';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const msgs = (lang: 'es' | 'en') => JSON.parse(read(`messages/${lang}.json`));

function makeDay(type: PlanDay['type']): PlanDay {
  return {
    type,
    label_es: type,
    label_en: type,
    session:
      type === 'rest'
        ? null
        : {
            title_es: type,
            title_en: type,
            warmup: [],
            main: [{ exercise: 'flexiones', sets: 3, reps: '8', rest_seconds: 60 }],
            cooldown: [],
            rationale_es: '',
            rationale_en: '',
            science_refs: [],
          },
  };
}

function makePlan(names: (string | null)[] = ['Fase 1', 'Progresión', null]): PlanData {
  return {
    version: 2,
    total_weeks: 12,
    phase_weeks: 4,
    phases: names.map((name, i) => ({
      index: i as 0 | 1 | 2,
      name_es: name ?? '',
      name_en: name ?? '',
      week_template: Array.from({ length: 7 }, (_, d) => makeDay(d === 6 ? 'rest' : 'push')),
      rationale_es: '',
      rationale_en: '',
      science_refs: [],
      generated_at: '2026-01-01T00:00:00.000Z',
    })),
  };
}

function renderCalendar(currentDayIndex: number, names?: (string | null)[]) {
  return renderToStaticMarkup(
    <PlanCalendar
      plan={makePlan(names)}
      viewedIdx={currentDayIndex}
      currentDayIndex={currentDayIndex}
      completedDayIndexes={[]}
      locale="es"
      onSelect={() => {}}
      inline
    />,
  );
}

describe('c10 — Programa: fase actual abierta y resto plegado', () => {
  it('un solo <details> abierto, el de la fase del día actual', () => {
    const html = renderCalendar(30);
    const tags = html.match(/<details[^>]*>/g) ?? [];
    expect(tags.length).toBe(3);
    const open = tags.filter((tag) => /\sopen(=|\s|>)/.test(tag));
    expect(open.length).toBe(1);
    expect(tags[1]).toContain('open');
    expect(tags[0]).not.toContain('open');
    expect(tags[2]).not.toContain('open');
  });

  it('la fase 1 queda abierta al empezar el plan', () => {
    const tags = renderCalendar(0).match(/<details[^>]*>/g) ?? [];
    expect(tags[0]).toContain('open');
    expect(tags[1]).not.toContain('open');
  });

  it('el título de fase se muestra una sola vez', () => {
    const html = renderCalendar(0);
    expect(html).not.toContain('Fase 1 · Fase 1');
    expect((html.match(/Fase 1/g) ?? []).length).toBe(1);
    expect(html).toContain('Fase 2 · Progresión');
    expect(html).toContain('Fase 3');
  });

  it('sin uppercase en el calendario', () => {
    expect(read('components/plan/PlanCalendar.tsx')).not.toContain('uppercase');
  });
});

const session: SessionData = {
  title_es: 'Empuje',
  title_en: 'Push',
  warmup: [{ exercise: 'Jumping jacks', duration_seconds: 30, sets: 1 }],
  main: [{ exercise: 'Flexiones', sets: 3, reps: '10-15', rest_seconds: 60 }],
  cooldown: [{ exercise: 'Estiramiento', duration_seconds: 60, sets: 1 }],
  rationale_es: '',
  rationale_en: '',
  science_refs: [],
};

const view: PlanDayView = {
  week: 1,
  dayNumber: 2,
  phaseIndex: 0,
  phaseName: 'Fase 1',
  day: { type: 'push', label_es: 'Empuje', label_en: 'Push', session },
  isRest: false,
};

describe('c10 — Hoy: cabeceras de sección y cantidad sin cortes', () => {
  const html = renderToStaticMarkup(
    <TodayCard
      view={view}
      locale="es"
      isCurrent
      isCompleted={false}
      startEnabled
      completing={false}
      onStart={() => {}}
    />,
  );

  it('agrupa los ejercicios por calentamiento, parte principal y vuelta a la calma', () => {
    const warm = html.indexOf('Calentamiento');
    const jacks = html.indexOf('Jumping jacks');
    const main = html.indexOf('Parte principal');
    const push = html.indexOf('Flexiones');
    const cool = html.indexOf('Vuelta a la calma');
    const stretch = html.indexOf('Estiramiento');
    expect(warm).toBeGreaterThan(-1);
    expect(jacks).toBeGreaterThan(warm);
    expect(main).toBeGreaterThan(jacks);
    expect(push).toBeGreaterThan(main);
    expect(cool).toBeGreaterThan(push);
    expect(stretch).toBeGreaterThan(cool);
  });

  it('la etiqueta de cantidad usa whitespace-nowrap', () => {
    expect(html).toMatch(/class="[^"]*whitespace-nowrap[^"]*"[^>]*>3 × 10-15</);
  });

  it('claves de sección simétricas en es/en', () => {
    const es = msgs('es').dashboard.plan;
    const en = msgs('en').dashboard.plan;
    expect(es.warmup).toBe('Calentamiento');
    expect(en.warmup).toBe('Warmup');
    expect(es.main).toBe('Parte principal');
    expect(en.main).toBe('Main');
    expect(es.cooldown).toBe('Vuelta a la calma');
    expect(en.cooldown).toBe('Cooldown');
  });
});

const noop = () => {};

function about(over: Partial<Parameters<typeof AboutStep>[0]> = {}) {
  return renderToStaticMarkup(
    <AboutStep
      displayName=""
      setDisplayName={noop}
      age="30"
      setAge={noop}
      weight="70"
      setWeight={noop}
      height="175"
      setHeight={noop}
      onNext={noop}
      {...over}
    />,
  );
}

function nextDisabled(html: string): boolean {
  const i = html.indexOf('Siguiente');
  if (i < 0) return false;
  const tag = html.slice(html.lastIndexOf('<button', i), html.indexOf('</button>', i)).split('>')[0];
  return /\sdisabled(=|\s|$)/.test(tag);
}

describe('c10 — Evaluación paso 1: Siguiente nunca nace deshabilitado', () => {
  it('con campos vacíos el botón sigue activo y no muestra errores todavía', () => {
    const html = about({ age: '', weight: '', height: '' });
    expect(nextDisabled(html)).toBe(false);
    expect(html).not.toContain('Ingresa tu');
    expect(html).not.toContain('role="alert"');
  });

  it('al confirmar valida requeridos y enfoca el primer campo inválido', () => {
    const src = read('components/assessment/AboutStep.tsx');
    expect(src).not.toContain('disabled={!canContinue}');
    expect(src).toContain('invalidProfileFields');
    expect(src).toContain('attempted');
    expect(src).toContain("getElementById(first)?.focus()");
    expect(src).toMatch(/if \(!first\)[\s\S]{0,60}onNext\(\)[\s\S]{0,80}return/);
  });

  it('invalidProfileFields devuelve vacíos y fuera de rango en orden', () => {
    expect(invalidProfileFields({ age: '', weight: '', height: '' })).toEqual([
      'age',
      'weight',
      'height',
    ]);
    expect(invalidProfileFields({ age: '30', weight: '1000', height: '175' })).toEqual(['weight']);
    expect(invalidProfileFields({ age: '30', weight: '70', height: '175' })).toEqual([]);
  });

  it('mensajes de vacío por campo, simétricos y sentence case', () => {
    expect(msgs('es').assessment.profile.requiredAge).toBe('Ingresa tu edad');
    expect(msgs('en').assessment.profile.requiredWeight).toBe('Enter your weight');
    expect(msgs('es').assessment.profile.requiredHeight).toBe('Ingresa tu altura');
    expect(msgs('en').assessment.profile.requiredHeight).toBe('Enter your height');
  });
});
