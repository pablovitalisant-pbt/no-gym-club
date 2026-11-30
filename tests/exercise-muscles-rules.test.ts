import { describe, it, expect } from 'vitest';
import {
  classify,
  MUSCLE_VOCABULARY,
  isVocabularyTerm,
  type ExerciseInput,
} from '@/scripts/exercise-muscles/rules';

function run(
  name_en: string,
  category: string,
  instructions_en: string[] = [],
) {
  const input: ExerciseInput = { slug: name_en, name_en, category, instructions_en };
  return classify(input);
}

describe('c15 reglas de musculos — movimientos base', () => {
  it('push-up: pecho primario, triceps secundario', () => {
    const r = run('push-up', 'push');
    expect(r.confidence).not.toBe('baja');
    expect(r.proposed.primary).toContain('chest');
    expect(r.proposed.secondary).toContain('triceps');
  });

  it('item: inverted row: espalda (lats) primaria', () => {
    const r = run('inverted row', 'pull');
    expect(r.confidence).not.toBe('baja');
    expect(r.proposed.primary).toContain('lats');
  });

  it('plank: core primario', () => {
    const r = run('plank', 'core');
    expect(r.confidence).not.toBe('baja');
    expect(r.proposed.primary).toContain('core');
  });

  it('side plank: oblicuos primarios', () => {
    const r = run('side plank', 'core');
    expect(r.proposed.primary).toContain('obliques');
  });

  it('squat: cuadriceps y gluteos primarios', () => {
    const r = run('bodyweight squat', 'legs');
    expect(r.confidence).not.toBe('baja');
    expect(r.proposed.primary).toContain('quadriceps');
    expect(r.proposed.primary).toContain('glutes');
  });

  it('lunge: cuadriceps y gluteos primarios', () => {
    const r = run('forward lunge', 'legs');
    expect(r.proposed.primary).toContain('quadriceps');
    expect(r.proposed.primary).toContain('glutes');
  });

  it('pull-up: dorsal primario', () => {
    const r = run('pull-up', 'pull');
    expect(r.proposed.primary).toContain('lats');
  });

  it('biceps curl: biceps primario', () => {
    const r = run('biceps curl', 'pull');
    expect(r.proposed.primary).toContain('biceps');
  });

  it('crunch: abdominals/hip flexors primarios', () => {
    const r = run('crunch floor', 'core');
    expect(r.proposed.primary).toContain('abdominals');
  });

  it('calf raise: calves primario', () => {
    const r = run('standing calf raise', 'legs');
    expect(r.proposed.primary).toContain('calves');
  });

  it('glute bridge: gluteos primarios', () => {
    const r = run('glute bridge', 'legs');
    expect(r.proposed.primary).toContain('glutes');
  });

  it('dip: pecho y triceps primarios', () => {
    const r = run('chest dip', 'push');
    expect(r.proposed.primary).toContain('chest');
    expect(r.proposed.primary).toContain('triceps');
  });
});

describe('c15 reglas — invariantes', () => {
  const names: [string, string][] = [
    ['push-up', 'push'],
    ['inverted row', 'pull'],
    ['pull-up', 'pull'],
    ['plank', 'core'],
    ['side plank', 'core'],
    ['bodyweight squat', 'legs'],
    ['forward lunge', 'legs'],
    ['crunch floor', 'core'],
    ['russian twist', 'core'],
    ['glute bridge', 'legs'],
    ['handstand push-up', 'push'],
    ['chin-up', 'pull'],
    ['standing calf raise', 'legs'],
    ['dead bug', 'core'],
    ['mountain climber', 'cardio'],
    ['burpee', 'cardio'],
    ['hamstring stretch', 'mobility'],
  ];

  it.each(names)('%s: primario 1-2, secundario <=4 y sin repetir primario', (name, category) => {
    const r = run(name, category);
    expect(r.proposed.primary.length).toBeGreaterThanOrEqual(1);
    expect(r.proposed.primary.length).toBeLessThanOrEqual(2);
    expect(r.proposed.secondary.length).toBeLessThanOrEqual(4);
    for (const p of r.proposed.primary) {
      expect(r.proposed.secondary).not.toContain(p);
    }
    expect(new Set(r.proposed.primary).size).toBe(r.proposed.primary.length);
    expect(new Set(r.proposed.secondary).size).toBe(r.proposed.secondary.length);
  });

  it.each(names)('%s: todos los musculos existen en el vocabulario del catalogo', (name, category) => {
    const r = run(name, category);
    for (const m of [...r.proposed.primary, ...r.proposed.secondary]) {
      expect(isVocabularyTerm(m)).toBe(true);
      expect(MUSCLE_VOCABULARY).toContain(m);
    }
  });
});

describe('c15 reglas — conflictos y no adivinar', () => {
  it('push-up to side plank: conflicto -> baja con motivo', () => {
    const r = run('push-up to side plank', 'push');
    expect(r.confidence).toBe('baja');
    expect(r.reason.toLowerCase()).toContain('conflicto');
  });

  it('push and pull bodyweight: conflicto -> baja', () => {
    const r = run('push and pull bodyweight', 'push');
    expect(r.confidence).toBe('baja');
  });

  it('nombre sin regla -> baja, sin proponer musculos inventados', () => {
    const r = run('mystery flibbertigibbet', 'core');
    expect(r.confidence).toBe('baja');
    expect(r.proposed.primary.length).toBe(0);
    expect(r.proposed.secondary.length).toBe(0);
  });

  it('las instrucciones desempatan cuando el nombre no alcanza', () => {
    const r = run('quads', 'legs', ['Lower your body by bending your knees and pushing your hips back']);
    expect(r.confidence).toBe('media');
    expect(r.proposed.primary).toContain('quadriceps');
  });
});
