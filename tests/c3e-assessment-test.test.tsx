import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const DICT: Record<string, string> = {
  'assessment.test.title': 'Pruebas físicas',
  'assessment.test.hint': 'Cinco pruebas cortas para calibrar tu punto de partida.',
  'assessment.test.progress': 'Prueba {current} de {total}',
  'assessment.test.saving': 'Guardando…',
  'assessment.test.error': 'No pudimos guardar tus resultados. Inténtalo de nuevo.',
  'assessment.test.errorTitle': 'Revisa tus resultados',
  'assessment.test.retry': 'Reintentar',
  'assessment.test.cannot': 'No puedo hacerlo',
  'assessment.test.back': 'Atrás',
  'assessment.test.next': 'Siguiente',
  'assessment.test.submit': 'Guardar resultados',
  'assessment.test.seconds': 'segundos',
  'assessment.test.reps': 'Repeticiones',
  'assessment.test.start': 'Iniciar',
  'assessment.test.stop': 'Parar',
  'assessment.test.manualSeconds': 'O ingresa los segundos manualmente',
  'assessment.test.pushupTitle': 'Flexiones',
  'assessment.test.pushupHint': 'Elige la variante más difícil que puedes hacer.',
  'assessment.test.pushup_floor': 'Suelo',
  'assessment.test.pushup_knee': 'Rodillas',
  'assessment.test.pushup_incline': 'Inclinado (mesa o banco)',
  'assessment.test.pushup_wall': 'Pared',
  'assessment.test.pushup_none': 'Ninguna',
  'assessment.test.sitTitle': 'Sentarse y pararse',
  'assessment.test.sitHint': 'Siéntate y párate de una silla.',
  'assessment.test.sitResult': 'Repeticiones en 30 s',
  'assessment.test.plankTitle': 'Plancha',
  'assessment.test.plankHint': 'Mantén la plancha el mayor tiempo posible.',
  'assessment.test.plankKnee': 'En rodillas',
  'assessment.test.plankFull': 'Completa',
  'assessment.test.hangTitle': 'Colgarse de la barra',
  'assessment.test.hangHint': 'Cuélgate de la barra.',
  'assessment.test.pullupTitle': 'Dominadas',
  'assessment.test.pullupHint': 'Haz dominadas seguidas.',
  'assessment.test.walkTitle': 'Caminata continua',
  'assessment.test.walkHint': '¿Cuánto tiempo puedes caminar sin parar?',
  'assessment.test.walk_0': '0–5 min',
  'assessment.test.walk_5': '5–10 min',
  'assessment.test.walk_10': '10–20 min',
  'assessment.test.walk_20': '20–30 min',
  'assessment.test.walk_30': '30+ min',
};

vi.mock('next-intl', () => ({
  useTranslations: (ns: string) => (key: string, vals?: Record<string, unknown>) =>
    (DICT[`${ns}.${key}`] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/app/[locale]/(app)/assessment/test/actions', () => ({
  saveTestResults: vi.fn(),
}));

import { TestWizard } from '../components/assessment/tests/TestWizard';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(p, 'utf-8');
const wizardPath = resolve(root, 'components/assessment/tests/TestWizard.tsx');
const bodyPath = resolve(root, 'components/assessment/tests/TestStepBody.tsx');

describe('c3e — progreso del test físico', () => {
  it('sin barra: "Prueba 1 de 4", título del paso y un solo progressbar', () => {
    const html = renderToStaticMarkup(<TestWizard hasBar={false} />);
    expect(html).toContain('Prueba 1 de 4');
    expect(html).toContain('Flexiones');
    expect(html.match(/role="progressbar"/g)).toHaveLength(1);
    expect(html).toContain('aria-valuenow="1"');
    expect(html).toContain('aria-valuemax="4"');
    expect(html).toContain('aria-live="polite"');
  });

  it('con barra incluye el paso de colgado', () => {
    const html = renderToStaticMarkup(<TestWizard hasBar />);
    expect(html).toContain('Prueba 1 de 5');
  });

  it('el indicador recibe foco y se desplaza al cambiar de paso', () => {
    const src = read(wizardPath);
    expect(src).toMatch(/scrollIntoView/);
    expect(src).toMatch(/\.focus\(/);
    expect(src).toMatch(/aria-live="polite"/);
  });
});

describe('c3e — acciones y estados', () => {
  it('un solo CTA primario por pantalla/estado', () => {
    const src = read(wizardPath);
    expect((src.match(/variant="primary"/g) ?? []).length).toBe(1);
    const body = read(bodyPath);
    expect((body.match(/variant="primary"/g) ?? []).length).toBe(0);

    const html = renderToStaticMarkup(<TestWizard hasBar={false} />);
    expect((html.match(/<button[^>]*bg-accent/g) ?? []).length).toBe(1);
  });

  it('"No puedo" guarda null/0 y avanza', () => {
    const src = read(wizardPath);
    expect(src).toMatch(/step === 'pushup'\) set\('pushup', 'none'\)/);
    expect(src).toMatch(/step === 'sit'\) set\('sit', ''\)/);
    expect(src).toMatch(/set\('plankSeconds', ''\)/);
    expect(src).toMatch(/set\('hang', ''\)/);
    expect(src).toMatch(/set\('pullups', ''\)/);
    expect(src).toMatch(/set\('walk', null\)/);
    expect(src).toMatch(/advance\(\);/);
  });

  it('guarda con saveTestResults y vuelve al dashboard', () => {
    const src = read(wizardPath);
    expect(src).toContain('saveTestResults');
    expect(src).toContain('buildTestResults');
    expect(src).toContain("router.push('/dashboard')");
  });

  it('error diseñado: role alert, foco, reintento y datos conservados', () => {
    const src = read(wizardPath);
    expect(src).toContain('role="alert"');
    expect(src).toContain("t('errorTitle')");
    expect(src).toContain("t('error')");
    expect(src).toContain("t('retry')");
    expect(src).toMatch(/errorRef\.current\?\.focus\(\)/);

    const branch = src.slice(src.indexOf('!result.success'), src.indexOf('router.push'));
    expect(branch).toContain('setError');
    expect(branch).not.toContain('setAnswers');
  });

  it('cargando es texto traducido con aria-busy, no "..."', () => {
    const src = read(wizardPath);
    expect(src).toContain("t('saving')");
    expect(src).toMatch(/aria-busy=\{loading\}/);
    expect(src).not.toMatch(/'\.\.\.'/);
  });

  it('acepta 0, 99+ y tiempos largos sin tope', () => {
    const body = read(bodyPath);
    expect(body).toContain('min={0}');
    expect(body).not.toMatch(/max=\{/);
    const src = read(wizardPath);
    expect(src).toContain('Number(answers.pushupReps) || 0');
    expect(src).toMatch(/plank: useStopwatch\(\)/);
    expect(src).toMatch(/hang: useStopwatch\(\)/);
  });
});

describe('c3e — diseño accesible', () => {
  it('opciones táctiles con aria-pressed y 56 px', () => {
    const html = renderToStaticMarkup(<TestWizard hasBar={false} />);
    expect((html.match(/<button[^>]*aria-pressed/g) ?? []).length).toBe(5);
    expect((html.match(/min-h-\[56px\]/g) ?? []).length).toBe(7);
  });

  it('sin uppercase, brutalist-border, radios mezclados ni colores en duro', () => {
    for (const p of [wizardPath, bodyPath]) {
      const src = read(p);
      expect(src).not.toContain('uppercase');
      expect(src).not.toContain('brutalist-border');
      expect(src).not.toMatch(/rounded-(?:sm|md|lg|xl|full)\b/);
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
      expect(src).not.toMatch(
        /\b(?:text|bg|border|from|to)-(?:red|blue|green|gray|grey|slate|zinc|neutral|stone|orange|amber|yellow|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
      );
      expect(src).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});

describe('c3e — i18n simétrico ES/EN', () => {
  const es = JSON.parse(read(resolve(root, 'messages/es.json')));
  const en = JSON.parse(read(resolve(root, 'messages/en.json')));

  it('las claves nuevas existen en ambos idiomas con las mismas keys', () => {
    for (const key of ['progress', 'saving', 'error', 'errorTitle', 'retry']) {
      expect(es.assessment.test[key], `ES test.${key}`).toBeTruthy();
      expect(en.assessment.test[key], `EN test.${key}`).toBeTruthy();
    }
    expect(Object.keys(es.assessment.test).sort()).toEqual(Object.keys(en.assessment.test).sort());
  });

  it('sentence case, sin emoji y sin inglés en ES', () => {
    for (const key of ['progress', 'saving', 'error', 'errorTitle', 'retry']) {
      const value: string = es.assessment.test[key];
      expect(value).not.toBe(value.toUpperCase());
      expect(value).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(value, key).not.toBe(en.assessment.test[key]);
    }
    expect(es.assessment.test.retry).toBe('Reintentar');
  });
});
