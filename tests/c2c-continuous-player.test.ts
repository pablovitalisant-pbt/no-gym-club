import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');

const dir = 'components/session/player';
const screens = [
  'ReadyScreen.tsx',
  'WorkScreen.tsx',
  'RepsScreen.tsx',
  'RestScreen.tsx',
  'PlayerControls.tsx',
  'ModeToggle.tsx',
].map((f) => ({ file: `${dir}/${f}`, src: read(`${dir}/${f}`) }));
const player = read('components/session/ContinuousPlayer.tsx');

describe('c2c · clases transitorias fuera del reproductor corrido', () => {
  it.each(screens)('$file sin uppercase, border-2, rounded-full ni tamano fijo', ({ src }) => {
    expect(src).not.toContain('uppercase');
    expect(src).not.toContain('border-2');
    expect(src).not.toContain('rounded-full');
    expect(src).not.toMatch(/text-\[\d+px\]/);
  });

  it.each(screens)('$file sin paleta por defecto ni hex duro', ({ src }) => {
    expect(src).not.toMatch(/\b(?:bg|text|border)-(red|blue|green|gray|zinc|slate|amber|orange|yellow|emerald|teal|indigo|violet|purple|pink|rose)-\d{2,3}\b/);
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('ContinuousPlayer sin uppercase ni bordes pesados', () => {
    expect(player).not.toContain('uppercase');
    expect(player).not.toContain('border-2');
    expect(player).not.toMatch(/text-\[\d+px\]/);
  });
});

describe('c2c · PlayerControls: pausa primaria, resto iconos', () => {
  const controls = screens.find((s) => s.file.endsWith('PlayerControls.tsx'))!.src;

  it('la pausa es el unico control acentuado', () => {
    expect((controls.match(/bg-control-bg/g) ?? []).length).toBe(1);
    expect(controls).toMatch(/min-h-\[64px\]|h-16/);
    expect(controls).toContain('text-base');
  });

  it('saltar y detener son iconos con nombre accesible', () => {
    expect(controls).toContain("aria-label={t('skip')}");
    expect(controls).toContain("aria-label={t('stop')}");
    expect(controls).toContain('<SkipForward');
    expect(controls).toContain('<Square');
    expect((controls.match(/min-h-\[64px\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it('sigue en dos filas sin desbordar a 320 px', () => {
    expect(controls).toContain('flex-col');
    expect(controls).toContain('min-w-0');
    expect((controls.match(/flex-1/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });

  it('detener no abre confirmacion del navegador', () => {
    expect(controls).not.toContain('window.confirm');
    expect(player).not.toContain('window.confirm');
    expect(player).toContain('p.confirmStop');
    expect(player).toContain('setConfirmStop(true)');
  });
});

describe('c2c · ModeToggle en divulgacion', () => {
  const toggle = screens.find((s) => s.file.endsWith('ModeToggle.tsx'))!.src;

  it('el radiogroup se revela con un boton', () => {
    expect(toggle).toContain('aria-expanded');
    expect(toggle).toContain('aria-controls');
    expect(toggle).toContain('role="radiogroup"');
    expect(toggle).toContain('role="radio"');
    expect(toggle).toContain('aria-checked');
    expect(toggle).toContain('t(');
  });

  it('objetivos tactiles de 48 px y radio unico', () => {
    expect(toggle).toContain('min-h-[48px]');
    expect(toggle).not.toContain('min-h-[44px]');
    expect(toggle).toContain('rounded');
  });
});

describe('c2c · pantallas del corrido', () => {
  const byName = (suffix: string) => screens.find((s) => s.file.endsWith(suffix))!.src;

  it('Ready y Work en sentence case con escala tipografica', () => {
    expect(byName('ReadyScreen.tsx')).toContain('text-display-lg');
    expect(byName('WorkScreen.tsx')).toContain('text-headline-lg');
    expect(byName('WorkScreen.tsx')).toContain("t('continue')");
  });

  it('Reps: numero grande, incrementos neutros y un solo CTA', () => {
    const reps = byName('RepsScreen.tsx');
    expect((reps.match(/bg-control-bg/g) ?? []).length).toBe(1);
    expect(reps).toContain('text-display-lg');
    expect(reps).toContain('type="number"');
    expect(reps).toContain('rounded');
  });

  it('Rest: restDone anunciado sin live por segundo', () => {
    const rest = byName('RestScreen.tsx');
    expect(rest).toContain("t('restDone')");
    expect(rest).toContain('role="status"');
    expect(rest).not.toContain('aria-live="polite"');
    expect(rest).toContain('rest-blink');
  });

  it('mensajes de descanso simetricos es/en', () => {
    const es = JSON.parse(read('messages/es.json'));
    const en = JSON.parse(read('messages/en.json'));
    expect(es.session).toHaveProperty('restDone');
    expect(en.session).toHaveProperty('restDone');
  });
});
