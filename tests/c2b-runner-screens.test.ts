import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');
const dir = 'components/session/runner';
const src = (f: string) => readFileSync(resolve(root, dir, f), 'utf-8');
const FILES = [
  'IdleScreen.tsx',
  'ActiveScreen.tsx',
  'TimingScreen.tsx',
  'RunnerRepsScreen.tsx',
  'RunnerRestScreen.tsx',
  'RunnerDoneScreen.tsx',
];

describe('c2b — pantallas del runner: un CTA, sentence case, accesibles', () => {
  it('sin uppercase en las 6 pantallas (solo el wordmark lo permite)', () => {
    for (const f of FILES) expect(src(f), f).not.toContain('uppercase');
  });

  it('sin paleta por defecto ni hex en las 6 pantallas', () => {
    const palette =
      /\b(?:bg|text|border)-(?:white|black|gray|red|green|blue|yellow|slate|zinc|neutral|stone)-\d{2,3}\b/;
    for (const f of FILES) {
      const s = src(f);
      expect(s, f).not.toMatch(palette);
      expect(s.match(/#[0-9a-fA-F]{3,8}/g) ?? [], f).toEqual([]);
    }
  });

  it('IdleScreen: un solo CTA primario y salida táctil ≥48', () => {
    const s = src('IdleScreen.tsx');
    expect(s.match(/<Button/g)).toHaveLength(1);
    expect(s).toContain("i === 0 ? 'primary' : 'ghost'");
    expect(s).toContain('min-h-[48px]');
  });

  it('ActiveScreen: un CTA, técnica oculta tras divulgación', () => {
    const s = src('ActiveScreen.tsx');
    expect(s.match(/<Button/g)).toHaveLength(1);
    expect(s).toContain("t('techniqueShow')");
    expect(s).toContain("t('techniqueHide')");
    expect(s).toContain('aria-expanded={showTechnique}');
    expect(s).toContain('min-h-[48px]');
    expect(s).toContain('{showTechnique &&');
    expect(s).not.toContain('SECTION_BADGES');
  });

  it('TimingScreen: número protagonista con token, sin tamaño en duro', () => {
    const s = src('TimingScreen.tsx');
    expect(s).toContain('text-display-lg');
    expect(s).toContain('tabular-nums');
    expect(s).not.toContain('text-[100px]');
    expect(s).toContain('remaining={timingSeconds}');
  });

  it('RunnerRepsScreen: inputs ≥48, radio único, sin bordes pesados', () => {
    const s = src('RunnerRepsScreen.tsx');
    expect(s).not.toContain('brutalist-border');
    expect(s).not.toContain('border-2');
    expect(s.match(/min-h-\[56px\]/g) ?? []).toHaveLength(2);
    expect(s).toContain('rounded');
    expect(s).toContain('focus:ring-2');
  });

  it('RunnerRestScreen: CTA primario único y estado con texto además de color', () => {
    const s = src('RunnerRestScreen.tsx');
    expect(s.match(/<Button/g)).toHaveLength(1);
    expect(s).toContain('variant="primary"');
    expect(s).toContain("t('restDone')");
    expect(s).toContain('restSeconds <= 3');
    expect(s).toContain('text-positive');
    expect(s).not.toContain('brutalist-border');
    expect(s).not.toContain('border-2');
  });

  it('textos nuevos simétricos ES/EN', () => {
    const es = JSON.parse(readFileSync(resolve(root, 'messages/es.json'), 'utf-8'));
    const en = JSON.parse(readFileSync(resolve(root, 'messages/en.json'), 'utf-8'));
    for (const key of ['restDone', 'techniqueShow', 'techniqueHide']) {
      expect(es.session?.[key], `falta es.${key}`).toBeTruthy();
      expect(en.session?.[key], `falta en.${key}`).toBeTruthy();
    }
  });
});
