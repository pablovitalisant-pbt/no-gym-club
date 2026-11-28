import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { resolve } from 'path';

import {
  ConsistencyPanel,
  TrendAnalysis,
  MuscleDistribution,
} from '../app/[locale]/(app)/weekly-report/sections';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const SECTIONS = 'app/[locale]/(app)/weekly-report/sections.tsx';

const labels: Record<string, string> = {
  consistency: 'Consistencia',
  daysTrained: 'Días entrenados',
  vsLastWeek: 'vs. semana anterior',
  'days.short.mon': 'L',
  'days.short.tue': 'M',
  'days.short.wed': 'X',
  'days.short.thu': 'J',
  'days.short.fri': 'V',
  'days.short.sat': 'S',
  'days.short.sun': 'D',
  previousWeek: 'Semana anterior',
  sessionsThisWeek: 'Sesiones',
  averageRpe: 'RPE promedio',
  previous: 'Anterior',
  muscleDistribution: 'Distribución muscular',
  'muscle.push': 'Empuje (pecho, hombros, tríceps)',
  'muscle.legs': 'Piernas (cuádriceps, isquios, glúteos)',
};
const t = (key: string, params?: Record<string, string | number>) => {
  if (key === 'progressAria') return `${params?.label}: ${params?.value}%`;
  return labels[key] ?? key;
};

const dayMarkers = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => ({
  day,
  label: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i],
  trained: i < 4,
  isFuture: i > 4,
}));

describe('c6d — ConsistencyPanel', () => {
  const html = renderToStaticMarkup(
    <ConsistencyPanel
      trainedDays={4}
      trainedRatio={57}
      consistencyDelta={{ delta: 50, direction: 'up', label: '+50%' }}
      dayMarkers={dayMarkers}
      t={t}
    />,
  );

  it('muestra el valor y el porcentaje, con barra accesible', () => {
    expect(html).toContain('>4/7<');
    expect(html).toContain('>57%<');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="57"');
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="100"');
    expect(html).toContain('aria-label="Consistencia: 57%"');
  });

  it('días desde messages, no desde DayMarker.label', () => {
    for (const day of ['L', 'M', 'X', 'J', 'V', 'S', 'D']) {
      expect(html).toContain(`>${day}<`);
    }
    expect(html).not.toMatch(/>Mon</);
    expect(html).not.toMatch(/>W</);
  });

  it('delta con flecha oculta y signo visible; color no único', () => {
    expect(html).toContain('text-success');
    expect(html).toMatch(/aria-hidden="true"[^>]*>↑/);
    expect(html).toContain('+50%');
  });

  it('sin uppercase, iconos, mono, brutalist ni tokens transitorios', () => {
    expect(html).not.toContain('uppercase');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('font-mono-data');
    expect(html).not.toContain('brutalist-border');
    expect(html).not.toMatch(/text-(?:positive|negative|primary-container)\b/);
  });
});

describe('c6d — TrendAnalysis', () => {
  const html = renderToStaticMarkup(
    <TrendAnalysis
      sessionsCompleted={5}
      prevSessionsCount={3}
      averageRpe={7}
      prevAvg={6}
      rpeDiff={1}
      t={t}
    />,
  );

  it('compara con la semana anterior usando etiquetas i18n', () => {
    expect(html).toContain('Semana anterior');
    expect(html).toContain('Sesiones');
    expect(html).toContain('RPE promedio');
    expect(html).toContain('Anterior: 3');
    expect(html).toContain('Anterior: 6.0');
  });

  it('muestra los deltas con signo y flecha, sin iconos', () => {
    expect(html).toContain('+2');
    expect(html).toContain('+1.0');
    expect(html).toContain('↑');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('uppercase');
  });
});

describe('c6d — MuscleDistribution', () => {
  const render = (entries: [string, number, number][]) =>
    renderToStaticMarkup(<MuscleDistribution entries={entries} t={t} />);

  it('etiquetas i18n, porcentaje visible y barra accesible por grupo', () => {
    const html = render([
      ['push', 3, 60],
      ['legs', 2, 40],
    ]);
    expect(html).toContain('Empuje (pecho, hombros, tríceps)');
    expect(html).toContain('Piernas (cuádriceps, isquios, glúteos)');
    expect(html).toContain('>60%<');
    expect(html).toContain('>40%<');
    expect((html.match(/role="progressbar"/g) || []).length).toBe(2);
    expect(html).toContain('aria-valuenow="60"');
    expect(html).toContain('aria-valuenow="40"');
    expect(html).toContain(
      'aria-label="Empuje (pecho, hombros, tríceps): 60%"',
    );
  });

  it('no rompe en 0 % ni en 100 %', () => {
    const html = render([
      ['push', 0, 0],
      ['legs', 1, 100],
    ]);
    expect(html).toContain('aria-valuenow="0"');
    expect(html).toContain('>0%<');
    expect(html).toContain('aria-valuenow="100"');
    expect(html).toContain('>100%<');
  });

  it('textos largos envuelven sin truncarse', () => {
    const html = render([['push', 1, 100]]);
    expect(html).toContain('break-words');
    expect(html).not.toContain('truncate');
    expect(html).not.toContain('uppercase');
  });
});

describe('c6d — fuente y textos', () => {
  const src = read(SECTIONS);

  it('elimina literales ingleses, iconos y la maqueta vieja', () => {
    expect(src).not.toContain('MUSCLE_LABELS');
    expect(src).not.toContain("lucide-react");
    expect(src).not.toContain('HeroHeader');
    expect(src).not.toContain('MetricCards');
    expect(src).not.toContain('formatDateRange');
    expect(src).not.toMatch(/Push \(Chest|Pull \(Back|Legs \(Quads|Core \/ Stability/);
  });

  it('sin uppercase, mono, brutalist, tokens transitorios ni hex', () => {
    expect(src).not.toContain('uppercase');
    expect(src).not.toContain('tracking-widest');
    expect(src).not.toContain('font-mono-data');
    expect(src).not.toContain('brutalist-border');
    expect(src).not.toMatch(/text-(?:positive|negative|primary-container)\b/);
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src).not.toMatch(/\b(?:bg|text|border)-(?:green|red|blue|white|black|gray)-\d{3}\b/);
  });

  it('claves es/en simétricas para días, músculos y aria', () => {
    const es = JSON.parse(read('messages/es.json')).weekly;
    const en = JSON.parse(read('messages/en.json')).weekly;
    const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    for (const day of days) {
      expect(es.days.short[day], `falta es ${day}`).toBeTruthy();
      expect(en.days.short[day], `falta en ${day}`).toBeTruthy();
    }
    expect(days.map((d) => es.days.short[d])).toEqual(['L', 'M', 'X', 'J', 'V', 'S', 'D']);
    expect(days.map((d) => en.days.short[d])).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S']);
    for (const group of ['push', 'pull', 'legs', 'core', 'cardio', 'mobility', 'other']) {
      expect(es.muscle[group], `falta es ${group}`).toBeTruthy();
      expect(en.muscle[group], `falta en ${group}`).toBeTruthy();
      expect(es.muscle[group]).not.toMatch(/\b(?:push|pull|legs|core|cardio|mobility)\b/i);
    }
    expect(es.progressAria).toContain('{value}');
    expect(en.progressAria).toContain('{value}');
    expect(es.previous).toBeTruthy();
    expect(en.previous).toBeTruthy();
  });
});
