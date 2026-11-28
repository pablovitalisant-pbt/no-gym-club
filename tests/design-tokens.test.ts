import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');
const css = readFileSync(resolve(root, 'app/globals.css'), 'utf-8');

// D1a: tokens transitorios que sustituyen la paleta por defecto de Tailwind.
const NEW_TOKENS: Record<string, string> = {
  positive: '34 197 94',
  negative: '239 68 68',
  'negative-soft': '248 113 113',
  caution: '234 179 8',
  info: '59 130 246',
  cardio: '168 85 247',
  finisher: '249 115 22',
  scrim: '0 0 0',
};

function sourceFiles(dir: string): string[] {
  return readdirSync(resolve(root, dir), { recursive: true, encoding: 'utf-8' })
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => resolve(root, dir, f));
}

// hex literal, o rgb/rgba/hsl/hsla con digitos literales (rgb(var(--c-*)) queda permitido)
const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|rgba?\(\s*[0-9]|hsla?\(\s*[0-9]/;

// D1b: clases de la paleta por defecto de Tailwind (ya migradas a tokens).
const PALETTE_CLASS =
  /\b(bg|text|border|ring|from|to|via|fill|stroke|divide|outline|shadow)-(white|black|gray|slate|zinc|neutral|stone|red|orange|amber|yellow|green|emerald|blue|sky|indigo|violet|purple|pink)(-[0-9]{2,3})?\b/g;

function palette(theme: 'light' | 'dark'): Record<string, string> {
  const m = css.match(new RegExp(`:root\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`));
  if (!m) return {};
  const vars: Record<string, string> = {};
  for (const line of m[1].split(';')) {
    const decl = line.match(/--c-([a-z0-9-]+):\s*([\d ]+)/);
    if (decl) vars[decl[1]] = decl[2].trim();
  }
  return vars;
}

describe('D1a — tokens de diseno centralizados', () => {
  it('no hay colores literales en app/ ni components/ (solo rgb(var(--c-*)))', () => {
    const offenders: string[] = [];
    for (const file of [...sourceFiles('app'), ...sourceFiles('components')]) {
      const src = readFileSync(file, 'utf-8');
      if (COLOR_LITERAL.test(src)) offenders.push(file.replace(root, '').replace(/\\/g, '/'));
    }
    expect(offenders).toEqual([]);
  });

  it('fuera de app/ y components/, solo lib/theme.ts puede contener hex', () => {
    const offenders: string[] = [];
    for (const file of sourceFiles('lib')) {
      const src = readFileSync(file, 'utf-8');
      const hasColor = file.endsWith('lib/theme.ts') || file.endsWith('lib\\theme.ts')
        ? /rgba?\(\s*[0-9]|hsla?\(\s*[0-9]/.test(src)
        : COLOR_LITERAL.test(src);
      if (hasColor) offenders.push(file.replace(root, '').replace(/\\/g, '/'));
    }
    expect(offenders).toEqual([]);
  });

  it('cada token nuevo existe en ambos temas con valores identicos', () => {
    const dark = palette('dark');
    const light = palette('light');
    for (const [name, value] of Object.entries(NEW_TOKENS)) {
      expect(dark[name], `dark --c-${name}`).toBe(value);
      expect(light[name], `light --c-${name}`).toBe(value);
      expect(light[name], `--c-${name} difiere entre temas`).toBe(dark[name]);
    }
  });

  it('cada token nuevo esta mapeado en tailwind.config.ts', async () => {
    const mod = await import(resolve(root, 'tailwind.config.ts'));
    const cfg = mod.default ?? mod;
    const colors = cfg.theme?.extend?.colors ?? {};
    for (const name of Object.keys(NEW_TOKENS)) {
      expect(colors[name], `colors.${name}`).toBe(`rgb(var(--c-${name}) / <alpha-value>)`);
    }
  });

  it('THEME_INIT_SCRIPT conserva los hex de fondo actuales', async () => {
    const { THEME_INIT_SCRIPT } = await import('@/lib/theme');
    expect(THEME_INIT_SCRIPT).toContain('#0a0a0a');
    expect(THEME_INIT_SCRIPT).toContain('#f7f7f5');
  });

  it('D1b: no quedan clases de la paleta por defecto de Tailwind', () => {
    const offenders: string[] = [];
    for (const file of [...sourceFiles('app'), ...sourceFiles('components')]) {
      const rel = file.replace(root, '').replace(/\\/g, '/');
      const src = readFileSync(file, 'utf-8');
      src.split('\n').forEach((line, i) => {
        for (const m of line.matchAll(PALETTE_CLASS)) offenders.push(`${rel}:${i + 1} ${m[0]}`);
      });
    }
    expect(offenders).toEqual([]);
  });
});
