import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { resolve } from 'path';

import {
  ReassessmentBanner,
  ComparisonTable,
  HistoryList,
} from '../app/[locale]/(app)/progress/sections';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const SECTIONS = 'app/[locale]/(app)/progress/sections.tsx';

const t = (key: string, params?: Record<string, string | number>) =>
  params?.count !== undefined ? `${key}:${params.count}` : key;

const base = {
  user_id: 'u1',
  assessed_at: '2026-11-20T10:00:00.000Z',
  max_pushups: 12,
  max_pullups: 8,
  max_squats: 10,
  max_dips: 5,
  plank_seconds: 60,
};
const latest = { ...base, id: 'l' } as never;
const previous = {
  ...base,
  id: 'p',
  max_pushups: 10,
  max_dips: 10,
  max_squats: 10,
} as never;

describe('c6b — ReassessmentBanner', () => {
  const html = renderToStaticMarkup(
    <ReassessmentBanner daysAgo={32} reassessHref="/es/assessment/test" t={t} />,
  );

  it('tiene una sola acción al assessment', () => {
    expect(html.match(/<a\b/g)).toHaveLength(1);
    expect(html).toContain('href="/es/assessment/test"');
    expect(html).toContain('reassessButton');
  });

  it('sentence case y tokens, sin uppercase ni colores transitorios', () => {
    expect(html).not.toContain('uppercase');
    expect(html).not.toContain('tracking-widest');
    expect(html).not.toContain('text-primary-container');
    expect(html).toContain('rounded');
    expect(html).toContain('reassessmentLabel');
    expect(html).toContain('reassessmentPrompt');
  });
});

describe('c6b — ComparisonTable', () => {
  const html = renderToStaticMarkup(
    <ComparisonTable latest={latest} previous={previous} t={t} />,
  );

  it('usa filas con nombre, valor actual y delta con flecha y signo', () => {
    expect(html).not.toContain('<table');
    for (const key of ['pushups', 'pullups', 'squats', 'dips', 'plank']) {
      expect(html).toContain(key);
    }
    expect(html).toContain('↑');
    expect(html).toContain('+20%');
    expect(html).toContain('↓');
    expect(html).toContain('-50%');
    expect(html).toContain('→');
    expect(html).toContain('+0%');
  });

  it('el color no es la única señal: flecha oculta + signo visible', () => {
    expect(html).toContain('text-success');
    expect(html).toContain('text-error');
    expect(html).toMatch(/aria-hidden="true"[^>]*>↑/);
    expect(html).not.toMatch(/text-(?:positive|negative|primary-container)\b/);
  });

  it('sin uppercase ni colores en duro', () => {
    expect(html).not.toContain('uppercase');
    expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});

describe('c6b — HistoryList', () => {
  const results = [
    { ...base, id: 'l' },
    { ...base, id: 'm' },
    { ...base, id: 'o' },
  ] as never;
  const html = renderToStaticMarkup(
    <HistoryList results={results} t={t} locale="es" />,
  );

  it('el historial está plegado por defecto en un details nativo', () => {
    expect(html).toContain('<details');
    expect(html).not.toMatch(/<details[^>]*\sopen\b/);
    expect(html).toContain('historySummary:3');
  });

  it('filas sin chevron, nombres desde messages y fechas sin mayúsculas', () => {
    expect(html).not.toContain('›');
    expect(html).toContain('historyInitialBaseline');
    expect(html).toContain('historyAssessmentNumber');
    expect(html).not.toMatch(/NOV/);
  });
});

describe('c6b — fuente y textos', () => {
  const src = read(SECTIONS);

  it('elimina toUpperCase, uppercase, mono, brutalist y tokens transitorios', () => {
    expect(src).not.toContain('toUpperCase');
    expect(src).not.toContain('uppercase');
    expect(src).not.toContain('tracking-widest');
    expect(src).not.toContain('font-mono-data');
    expect(src).not.toContain('brutalist-border');
    expect(src).not.toMatch(/text-(?:positive|negative|primary-container)\b/);
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('no inventa enlaces: el href del assessment llega como prop', () => {
    expect(src).not.toContain('/assessment');
  });

  it('historySummary existe simétrico y en sentence case', () => {
    const es = JSON.parse(read('messages/es.json')).progress;
    const en = JSON.parse(read('messages/en.json')).progress;
    for (const dict of [es, en]) {
      expect(dict.historySummary).toContain('{count}');
      for (const key of ['reassessmentLabel', 'historyInitialBaseline', 'historySummary']) {
        expect(dict[key]).toBeTruthy();
        expect(dict[key]).not.toBe(dict[key].toUpperCase());
      }
    }
  });
});
