import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

import { ProgressTabs } from '../components/progress/ProgressTabs';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const t = (key: string) => key;

const PAGE = 'app/[locale]/(app)/progress/page.tsx';
const TABS = 'components/progress/ProgressTabs.tsx';

describe('c6a — ProgressTabs', () => {
  function html(active: 'progress' | 'report') {
    return renderToStaticMarkup(<ProgressTabs locale="es" active={active} t={t} />);
  }

  it('marca la vista activa con aria-current y relleno de acento', () => {
    const out = html('progress');
    const progress = out.match(/<a[^>]*href="\/es\/progress"[^>]*>/i)?.[0] ?? '';
    const report = out.match(/<a[^>]*href="\/es\/weekly-report"[^>]*>/i)?.[0] ?? '';
    expect(progress).toContain('aria-current="page"');
    expect(progress).toContain('bg-accent');
    expect(report).not.toContain('aria-current');
  });

  it('en el reporte la vista activa es Reporte', () => {
    const out = html('report');
    const progress = out.match(/<a[^>]*href="\/es\/progress"[^>]*>/i)?.[0] ?? '';
    const report = out.match(/<a[^>]*href="\/es\/weekly-report"[^>]*>/i)?.[0] ?? '';
    expect(report).toContain('aria-current="page"');
    expect(progress).not.toContain('aria-current');
  });

  it('conserva las URLs y no usa uppercase ni colores en duro', () => {
    const out = html('progress');
    expect(out).toContain('/es/progress');
    expect(out).toContain('/es/weekly-report');
    expect(out).not.toContain('uppercase');
    expect(out).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\b(?:bg|text|border)-(?:green|red|blue|white|black|gray)-\d{3}\b/);
    expect(read(TABS)).not.toContain("'use client'");
  });
});

describe('c6a — progress page', () => {
  const src = read(PAGE);

  it('usa las tabs y conserva la consulta y el umbral de 30 días', () => {
    expect(src).toContain('ProgressTabs');
    expect(src).toContain('assessment_results');
    expect(src).toContain('user_id');
    expect(src).toMatch(/daysAgo\s*>=\s*30/);
  });

  it('tiene número protagonista y un solo enlace al assessment por rama', () => {
    expect(src).toContain('text-display-lg');
    expect(src).toContain('tabular-nums');
    expect(src).not.toContain('reportLink');
    expect(src).not.toContain('weekly-report');
  });

  it('sin uppercase, sin tokens transitorios y sin textos en inglés', () => {
    expect(src).not.toContain('uppercase');
    expect(src).not.toMatch(/text-(?:positive|negative|primary-container)\b/);
    expect(src).not.toContain('Unauthorized');
    expect(src).toContain("t('unauthorized')");
    expect(src).toContain("t('loginCta')");
  });

  it('tiene estados de carga y error con reintento', () => {
    expect(existsSync(resolve(root, 'app/[locale]/(app)/progress/loading.tsx'))).toBe(true);
    const error = read('app/[locale]/(app)/progress/error.tsx');
    expect(error).toMatch(/reset/);
    expect(error).not.toContain('uppercase');
  });

  it('el estado vacío ofrece una acción primaria', () => {
    expect(src).toContain("t('emptyCta')");
    expect(src).toContain('/assessment/test');
  });
});

describe('c6a — textos es/en simétricos', () => {
  const es = JSON.parse(read('messages/es.json')).progress;
  const en = JSON.parse(read('messages/en.json')).progress;
  const keys = [
    'tabs.progress', 'tabs.report', 'tabs.ariaLabel',
    'hero.improvedLabel', 'hero.sinceLast', 'hero.assessments', 'hero.baselineNote',
    'emptyTitle', 'emptyCta', 'unauthorized', 'loginCta',
    'errorTitle', 'errorBody', 'retry',
  ];

  it('todas las claves nuevas existen en ambos idiomas', () => {
    for (const k of keys) {
      const value = (dict: Record<string, unknown>) =>
        k.split('.').reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], dict);
      expect(value(es), `falta progress.${k} en es`).toBeTruthy();
      expect(value(en), `falta progress.${k} en en`).toBeTruthy();
    }
  });

  it('ningún texto es todo mayúsculas', () => {
    for (const dict of [es, en]) {
      const text = JSON.stringify(dict);
      expect(text).not.toMatch(/"[A-ZÁÉÍÓÚÑ ]{4,}"/);
    }
  });
});
