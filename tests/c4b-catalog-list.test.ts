import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const page = () => read('app/[locale]/(app)/exercises/page.tsx');

const es = JSON.parse(read('messages/es.json'));
const en = JSON.parse(read('messages/en.json'));

const rows = [
  { name_es: 'Flexiones', name_en: 'Push-Up', category: 'push', difficulty: 'beginner' },
  { name_es: 'Fondos', name_en: 'Dips', category: 'push', difficulty: 'intermediate' },
  { name_es: 'Remo', name_en: 'Row', category: 'pull', difficulty: 'beginner' },
];

describe('c4b — lista del catálogo', () => {
  it('7 categorías + Todas y 3 dificultades + Todas', async () => {
    const { CATEGORIES, DIFFICULTIES } = await import('../lib/exercises/catalog-list');
    expect(CATEGORIES).toEqual(['push', 'pull', 'core', 'legs', 'cardio', 'mobility', 'skill']);
    expect(DIFFICULTIES).toEqual(['beginner', 'intermediate', 'advanced']);
    const source = page();
    expect(source).toContain('CATEGORIES.map');
    expect(source).toContain('DIFFICULTIES.map');
    expect(source).toContain("t('allCategories')");
    expect(source).toContain("t('allDifficulties')");
  });

  it('filtra por búsqueda sin distinguir mayúsculas ni acentos', async () => {
    const { filterExercises } = await import('../lib/exercises/catalog-list');
    expect(filterExercises(rows, { q: 'flex' })).toHaveLength(1);
    expect(filterExercises(rows, { q: 'PUSH-UP' })).toHaveLength(1);
    expect(filterExercises(rows, { q: '  ' })).toHaveLength(3);
  });

  it('combina búsqueda con categoría y dificultad', async () => {
    const { filterExercises } = await import('../lib/exercises/catalog-list');
    expect(filterExercises(rows, { q: 'o', category: 'push' }).map((r) => r.name_en)).toEqual([
      'Push-Up',
      'Dips',
    ]);
    expect(filterExercises(rows, { category: 'push', difficulty: 'advanced' })).toHaveLength(0);
    // La página valida contra CATEGORIES antes de llamar; el helper no adivina valores desconocidos.
    expect(filterExercises(rows, { category: 'inventada' })).toHaveLength(0);
  });

  it('cuenta resultados por categoría y dificultad', async () => {
    const { countValues, CATEGORIES, DIFFICULTIES } = await import('../lib/exercises/catalog-list');
    const byCategory = countValues(rows, CATEGORIES, (r) => r.category);
    expect(byCategory.push).toBe(2);
    expect(byCategory.legs).toBe(0);
    const byDifficulty = countValues(rows, DIFFICULTIES, (r) => r.difficulty);
    expect(byDifficulty.beginner).toBe(2);
  });

  it('una sola búsqueda GET y resultados contados', () => {
    const source = page();
    expect(source.match(/<form/g) ?? []).toHaveLength(1);
    expect(source).toContain('method="get"');
    expect(source).toContain('name="q"');
    expect(source).toContain("t('resultsCount'");
  });

  it('sin uppercase, emoji, paleta transitoria ni hex en lista/loading/error', () => {
    const sources = [
      page(),
      read('app/[locale]/(app)/exercises/loading.tsx'),
      read('app/[locale]/(app)/exercises/error.tsx'),
    ].join('\n');
    expect(sources).not.toMatch(/\buppercase\b/);
    expect(sources).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    expect(sources).not.toMatch(/(?:bg|text|border|from|to|via)-(?:positive|caution|negative|cardio|finisher|scrim)\b/);
    expect(sources).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('vacío con acción, nombres largos acotados y sin textos en duro', () => {
    const source = page();
    expect(source).toContain("t('emptyAction')");
    expect(source).toContain('line-clamp-2');
    expect(source).not.toContain('No exercises found');
    expect(source).toContain('displayExerciseName');
    expect(source).toContain('name="category"');
    expect(source).toContain('name="difficulty"');
  });

  it('claves nuevas simétricas y en español', () => {
    const keys = [
      'searchLabel',
      'searchPlaceholder',
      'searchAction',
      'resultsCount',
      'emptyTitle',
      'emptyBody',
      'emptyAction',
      'loading',
      'errorTitle',
      'errorBody',
      'errorRetry',
    ];
    for (const key of keys) {
      expect(es.catalog?.[key], `falta es.catalog.${key}`).toBeTruthy();
      expect(en.catalog?.[key], `falta en.catalog.${key}`).toBeTruthy();
    }
    expect(es.catalog.categories.push).toBe('Empuje');
    expect(es.catalog.difficulties.beginner).toBe('Principiante');
    expect(es.catalog.searchAction).toBe('Buscar');
    expect(es.catalog.resultsCount).toMatch(/plural/);
  });
});
