import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');
const src = (p: string) => readFileSync(resolve(root, p), 'utf-8');

function tokens(css: string, selector: string): Record<string, [number, number, number]> {
  const start = css.indexOf(selector);
  expect(start, `falta el bloque ${selector}`).toBeGreaterThanOrEqual(0);
  const block = css.slice(start, css.indexOf('}', start));
  const out: Record<string, [number, number, number]> = {};
  for (const m of block.matchAll(/--c-([\w-]+):\s*(\d+)\s+(\d+)\s+(\d+)/g)) {
    out[m[1]] = [Number(m[2]), Number(m[3]), Number(m[4])];
  }
  return out;
}

function luminance([r, g, b]: [number, number, number]): number {
  const ch = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('c2a · rest/control se retargetean a tokens de la direccion C', () => {
  const css = src('app/globals.css');
  const themes = {
    dark: tokens(css, ':root,\n  :root[data-theme="dark"]'),
    light: tokens(css, ':root[data-theme="light"]'),
  };

  for (const [name, t] of Object.entries(themes)) {
    it(`${name}: rest = surface-700/text-primary, control = primary/on-primary`, () => {
      expect(t['rest-bg']).toEqual(t['surface-700']);
      expect(t['rest-fg']).toEqual(t['text-primary']);
      expect(t['control-bg']).toEqual(t['primary']);
      expect(t['control-fg']).toEqual(t['on-primary']);
    });

    it(`${name}: contraste AA 4.5:1 de los pares usados`, () => {
      expect(contrast(t['rest-fg'], t['rest-bg']), 'rest-fg/rest-bg').toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['control-fg'], t['control-bg']), 'control-fg/control-bg').toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['control-bg'], t['background']), 'control-bg/background').toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe('c2a · chip de seccion neutro (sin colores por seccion)', () => {
  const s = src('components/session/runner/ActiveScreen.tsx');

  it('elimina SECTION_BADGES y los tokens transitorios de seccion', () => {
    expect(s).not.toContain('SECTION_BADGES');
    for (const token of ['positive', 'finisher', 'cardio', 'info', 'negative', 'caution']) {
      expect(s, `ActiveScreen usa ${token}`).not.toMatch(new RegExp(`(bg|text|border)-${token}`));
    }
  });

  it('el chip usa superficie neutra, radio unico y sentence case', () => {
    const chip = s.match(/<span[\s\S]{0,400}?\{t\(current\.section\)\}/)?.[0] ?? '';
    expect(chip).toContain('bg-surface-700');
    expect(chip).toContain('text-on-surface-variant');
    expect(chip).toContain('rounded');
    expect(chip).not.toContain('rounded-full');
    expect(chip).not.toContain('uppercase');
  });

  it('sin bordes pesados en la pantalla', () => {
    expect(s).not.toContain('brutalist-border');
    expect(s).not.toContain('border-2');
  });
});

describe('c2a · medidores no anuncian cada segundo', () => {
  it('CircularTimer es un timer sin live', () => {
    const s = src('components/session/CircularTimer.tsx');
    expect(s).toContain('role="timer"');
    expect(s).toContain('aria-live="off"');
    expect(s).not.toContain('aria-live="polite"');
  });

  it('NotchGauge: numero con role=timer y aria-live off', () => {
    const s = src('components/session/NotchGauge.tsx');
    expect(s).toContain('role="timer"');
    expect(s).toContain('aria-live="off"');
    expect(s).not.toContain('aria-live="polite"');
  });

  it('RestScreen no envuelve el countdown en una region live', () => {
    const s = src('components/session/player/RestScreen.tsx');
    expect(s).not.toContain('aria-live="polite"');
    expect(s).toContain('rest-blink');
  });

  it('el aviso de fin de descanso respeta reduced-motion', () => {
    const css = src('app/globals.css');
    const idx = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(css.slice(idx)).toContain('.rest-blink');
    expect(css.slice(idx)).toContain('animation: none');
  });
});
