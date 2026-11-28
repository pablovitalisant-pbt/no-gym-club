import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const PROGRAM = 'app/[locale]/(app)/program/page.tsx';
const CLIENT = 'app/[locale]/(app)/settings/settings-client.tsx';
const PAGE = 'app/[locale]/(app)/settings/page.tsx';
const TOP = 'components/layout/TopAppBar.tsx';

const settings = (lang: 'es' | 'en'): Record<string, string> =>
  JSON.parse(read(`messages/${lang}.json`)).settings;
const program = (lang: 'es' | 'en'): Record<string, string> =>
  JSON.parse(read(`messages/${lang}.json`)).program;

describe('c7c — Programa se monta en /program', () => {
  it('/program ofrece rehacer y actualizar la evaluación', () => {
    const src = read(PROGRAM);
    expect(src).toContain("import RedoProgram from '@/components/plan/RedoProgram'");
    expect(src).toContain('<RedoProgram');
    expect(src).toContain('planRow.id');
    expect(src).toContain('assessmentHref={assessmentHref}');
    expect(src).toContain("getFlag('redo_program_plan')");
    expect(src).toContain("t('updateAssessment')");
  });

  it('/settings ya no monta Programa ni consulta el plan', () => {
    const client = read(CLIENT);
    expect(client).not.toContain('RedoProgram');
    expect(client).not.toContain('updateAssessment');
    expect(client).not.toContain('programSection');
    expect(client).not.toContain('redoEnabled');
    expect(client).not.toContain('planId');
    expect(client).not.toContain('/assessment');
    const page = read(PAGE);
    expect(page).not.toContain('training_plans');
    expect(page).not.toContain('redo_program_plan');
    expect(page).not.toContain('redoEnabled');
    expect(page).not.toContain('planId');
  });

  it('claves muertas retiradas y nuevas simétricas', () => {
    for (const lang of ['es', 'en'] as const) {
      expect(settings(lang).programSection).toBeUndefined();
      expect(settings(lang).updateAssessment).toBeUndefined();
      expect(typeof program(lang).updateAssessment).toBe('string');
      expect(program(lang).updateAssessment.trim().length).toBeGreaterThan(0);
    }
    expect(Object.keys(settings('es')).sort()).toEqual(Object.keys(settings('en')).sort());
    expect(Object.keys(program('es')).sort()).toEqual(Object.keys(program('en')).sort());
    expect(program('es').updateAssessment).toBe('Actualizar mi evaluación');
  });
});

describe('c7c — TopAppBar: un solo acceso y pastilla de 48', () => {
  it('un único enlace a /settings, sin engranaje duplicado', () => {
    const src = read(TOP);
    expect((src.match(/href="\/settings"/g) ?? []).length).toBe(1);
    expect(src).not.toContain('<Settings');
  });

  it('la pastilla de avatar mide 48 y es el enlace', () => {
    const src = read(TOP);
    expect(src).toMatch(/w-12\s+h-12/);
    expect(src).not.toContain('w-9 h-9');
    expect(src).toMatch(/showSettings \? \(\s*<Link[\s\S]{0,160}href="\/settings"/);
    expect(src).toMatch(/href="\/settings"[\s\S]{0,200}<AvatarBadge/);
  });
});
