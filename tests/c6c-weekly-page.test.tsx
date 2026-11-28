import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

import { WeekHero, WeekMetrics } from '../app/[locale]/(app)/weekly-report/hero';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
type Params = Record<string, string | number> | undefined;
const t = (key: string, params?: Params) =>
  params?.range !== undefined ? `${key}:${params.range}` : key;

const PAGE = 'app/[locale]/(app)/weekly-report/page.tsx';
const HERO = 'app/[locale]/(app)/weekly-report/hero.tsx';
const LOADING = 'app/[locale]/(app)/weekly-report/loading.tsx';
const ERROR = 'app/[locale]/(app)/weekly-report/error.tsx';

const weekStart = new Date('2026-11-23T00:00:00');

describe('c6c — héroe y métricas del reporte', () => {
  it('muestra 0 sesiones sin romper y usa el número protagonista', () => {
    const out = renderToStaticMarkup(
      <WeekHero sessions={0} weekStart={weekStart} locale="es" t={t} />,
    );
    expect(out).toContain('>0<');
    expect(out).toContain('text-display-lg');
    expect(out).toContain('tabular-nums');
    expect(out).toContain('hero.sessions');
    expect(out).toContain('hero.range:');
  });

  it('admite un número grande (120) sin truncarlo', () => {
    const out = renderToStaticMarkup(
      <WeekHero sessions={120} weekStart={weekStart} locale="en" t={t} />,
    );
    expect(out).toContain('>120<');
    expect(out).not.toContain('truncate');
  });

  it('con RPE null muestra — y con valor un decimal', () => {
    const empty = renderToStaticMarkup(
      <WeekMetrics rpe={null} sets={12} days={3} t={t} />,
    );
    expect(empty).toContain('metrics.rpe');
    expect(empty).toContain('>—<');
    expect(empty).toContain('metrics.sets');
    expect(empty).toContain('>12<');
    expect(empty).toContain('metrics.days');
    expect(empty).toContain('>3/7<');

    const filled = renderToStaticMarkup(
      <WeekMetrics rpe={7.5} sets={0} days={0} t={t} />,
    );
    expect(filled).toContain('>7.5<');
    expect(filled).toContain('>0/7<');
  });

  it('usa dl de tres filas y ninguna mayúscula', () => {
    const out = renderToStaticMarkup(
      <WeekMetrics rpe={6} sets={4} days={2} t={t} />,
    );
    expect(out).toContain('<dl');
    expect((out.match(/<dt/g) || []).length).toBe(3);
    expect(out).not.toContain('uppercase');
  });
});

describe('c6c — weekly page', () => {
  const src = read(PAGE);

  it('usa las tabs compartidas con Reporte activo', () => {
    expect(src).toContain('ProgressTabs');
    expect(src).toContain('active="report"');
    expect(src).toContain("namespace: 'progress'");
    expect(src).toContain('max-w-[1020px]');
  });

  it('conserva la consulta, el flag y los cálculos', () => {
    expect(src).toContain('workout_sessions');
    expect(src).toContain("getFlag('weekly_report')");
    expect(src).toContain('user_id');
    expect(src).toContain('completed_at');
    for (const fn of [
      'getWeekStart', 'getWeeklyDayMarkers', 'computeConsistencyDelta',
      'countSets', 'getMuscleGroups',
    ]) {
      expect(src, `falta ${fn}`).toContain(fn);
    }
    expect(src).toMatch(/averageRpe\s*=/);
  });

  it('vacío con CTA a dashboard y estado sin permiso i18n', () => {
    expect(src).toContain("t('emptyCta')");
    expect(src).toContain('`/${locale}/dashboard`');
    expect(src).toContain("t('unauthorized')");
    expect(src).toContain("t('loginCta')");
    expect(src).toContain('`/${locale}/login`');
    expect(src).not.toContain('Unauthorized');
  });

  it('con datos solo enlace secundario al plan', () => {
    expect(src).toContain("t('planLink')");
    expect(src).toContain('variant="ghost"');
  });

  it('sin uppercase, sin tokens transitorios ni colores en duro', () => {
    for (const raw of [src, read(HERO)]) {
      expect(raw).not.toContain('uppercase');
      expect(raw).not.toContain('tracking-widest');
      expect(raw).not.toContain('brutalist-border');
      expect(raw).not.toMatch(/text-(?:positive|negative|primary-container)\b/);
      expect(raw).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(raw).not.toMatch(/\b(?:bg|text|border)-(?:green|red|blue|white|black|gray)-\d{3}\b/);
    }
  });

  it('tiene carga con role status y error con reintento', () => {
    expect(existsSync(resolve(root, LOADING))).toBe(true);
    expect(existsSync(resolve(root, ERROR))).toBe(true);
    expect(read(LOADING)).toContain('role="status"');
    expect(read(ERROR)).toMatch(/reset/);
    expect(read(ERROR)).toContain("useTranslations('weekly')");
  });
});

describe('c6c — textos es/en simétricos', () => {
  const es = JSON.parse(read('messages/es.json')).weekly;
  const en = JSON.parse(read('messages/en.json')).weekly;
  const paths = [
    'title', 'hero.sessions', 'hero.range',
    'metrics.rpe', 'metrics.sets', 'metrics.days',
    'emptyTitle', 'emptyBody', 'emptyCta', 'planLink',
    'loading', 'errorTitle', 'errorBody', 'retry',
    'unauthorized', 'loginCta',
  ];
  const value = (dict: Record<string, unknown>, key: string) =>
    key.split('.').reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], dict);

  it('todas las claves existen en ambos idiomas', () => {
    for (const key of paths) {
      expect(value(es, key), `falta weekly.${key} en es`).toBeTruthy();
      expect(value(en, key), `falta weekly.${key} en en`).toBeTruthy();
    }
  });

  it('ningún texto es todo mayúsculas', () => {
    for (const dict of [es, en]) {
      expect(JSON.stringify(dict)).not.toMatch(/"[A-ZÁÉÍÓÚÑ ]{4,}"/);
    }
  });
});
