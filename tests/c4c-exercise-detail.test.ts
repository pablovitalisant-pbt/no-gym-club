import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const detail = () => read('app/[locale]/(app)/exercises/[slug]/page.tsx');

const es = JSON.parse(read('messages/es.json'));
const en = JSON.parse(read('messages/en.json'));

describe('c4c — detalle del ejercicio', () => {
  it('no encontrado es traducible y tiene acción al catálogo', () => {
    const source = detail();
    expect(source).toContain("t('notFoundTitle')");
    expect(source).toContain("t('notFoundBody')");
    expect(source).toContain("t('notFoundCta')");
    expect(source).not.toContain('Exercise not found');
  });

  it('conserva displayExerciseName y BackButton con fallback', () => {
    const source = detail();
    expect(source).toContain('displayExerciseName');
    expect(source).toContain('BackButton');
    expect(source).toMatch(/fallbackHref=/);
  });

  it('bloque de seguridad sale de mensajes', () => {
    const source = detail();
    expect(source).toContain("t('safetyTitle')");
    expect(source).toContain("t('safetyBody')");
  });

  it('sin textos en duro: sin Bodyweight ni categorías/dificultades crudas', () => {
    const source = detail();
    expect(source).not.toContain("'Bodyweight'");
    expect(source).toContain("t('bodyweight')");
    expect(source).toContain('t(`categories.${exercise.category}`)');
    expect(source).toContain('t(`difficulties.${exercise.difficulty}`)');
  });

  it('sin uppercase, emoji, paleta transitoria ni hex', () => {
    const source = detail();
    expect(source).not.toMatch(/\buppercase\b/);
    expect(source).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    expect(source).not.toMatch(/(?:bg|text|border|from|to|via)-(?:positive|caution|negative|cardio|finisher|scrim)\b/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('chips activos de la lista se anuncian por aria, no solo color', () => {
    expect(read('app/[locale]/(app)/exercises/page.tsx')).toContain('aria-current');
  });

  it('claves nuevas simétricas y en español', () => {
    const keys = ['notFoundTitle', 'notFoundBody', 'notFoundCta', 'safetyTitle', 'safetyBody', 'bodyweight'];
    for (const key of keys) {
      expect(es.catalog?.[key], `falta es.catalog.${key}`).toBeTruthy();
      expect(en.catalog?.[key], `falta en.catalog.${key}`).toBeTruthy();
    }
    expect(es.catalog.notFoundTitle).not.toMatch(/\b(Not|Exercise|Back|Found)\b/);
    expect(es.catalog.safetyTitle).not.toMatch(/\bSafety\b/);
  });
});
