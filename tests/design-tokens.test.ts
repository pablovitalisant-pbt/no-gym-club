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
    expect(THEME_INIT_SCRIPT).toContain('#101113');
    expect(THEME_INIT_SCRIPT).toContain('#f4f3f0');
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

// D2 — valores destino de DESIGN.md (tabla de tokens).

const D2_DARK: Record<string, string> = {
  background: '16 17 19',
  'surface-900': '16 17 19',
  surface: '27 28 31',
  'surface-800': '27 28 31',
  'surface-700': '38 39 43',
  border: '38 39 43',
  outline: '38 39 43',
  'outline-variant': '52 53 58',
  input: '112 114 120',
  'text-primary': '242 242 242',
  'on-surface': '242 242 242',
  'on-background': '242 242 242',
  'text-muted': '142 144 150',
  'on-surface-variant': '142 144 150',
  accent: '242 106 27',
  primary: '242 106 27',
  'primary-container': '242 106 27',
  ring: '242 106 27',
  'on-primary': '16 17 19',
  error: '255 99 99',
  destructive: '255 99 99',
  'on-error': '16 17 19',
  success: '74 222 128',
};

const D2_LIGHT: Record<string, string> = {
  background: '244 243 240',
  'surface-900': '236 234 229',
  surface: '255 255 255',
  'surface-800': '255 255 255',
  'surface-700': '236 234 229',
  border: '226 224 217',
  outline: '226 224 217',
  'outline-variant': '214 211 203',
  input: '128 125 118',
  'text-primary': '26 26 26',
  'on-surface': '26 26 26',
  'on-background': '26 26 26',
  'text-muted': '94 91 85',
  'on-surface-variant': '94 91 85',
  accent: '194 65 12',
  primary: '194 65 12',
  'primary-container': '194 65 12',
  ring: '194 65 12',
  'on-primary': '255 255 255',
  error: '185 28 28',
  destructive: '185 28 28',
  'on-error': '255 255 255',
  success: '22 128 61',
};

function themeBlock(theme: 'light' | 'dark'): string {
  return css.match(new RegExp(`:root\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`))?.[1] ?? '';
}

function luminance(channels: string): number {
  const [r, g, b] = channels.split(/\s+/).map(Number).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('D2 — valores destino por tema', () => {
  it.each([
    ['dark', D2_DARK],
    ['light', D2_LIGHT],
  ] as const)('tema %s coincide con la tabla de DESIGN.md', (theme, expected) => {
    const vars = palette(theme);
    for (const [name, value] of Object.entries(expected)) {
      expect(vars[name], `${theme} --c-${name}`).toBe(value);
    }
  });
});

describe('D2 — radio unico', () => {
  it('--radius es 1rem en ambos temas', () => {
    for (const theme of ['dark', 'light'] as const) {
      expect(themeBlock(theme), `${theme} sin --radius: 1rem`).toMatch(/--radius:\s*1rem/);
    }
  });

  it('tailwind remapea DEFAULT/sm/md/lg/xl/2xl a var(--radius)', async () => {
    const mod = await import(resolve(root, 'tailwind.config.ts'));
    const cfg = mod.default ?? mod;
    const radius = cfg.theme?.extend?.borderRadius ?? {};
    for (const key of ['DEFAULT', 'sm', 'md', 'lg', 'xl', '2xl']) {
      expect(radius[key], `borderRadius.${key}`).toBe('var(--radius)');
    }
    expect(radius.full).toBeUndefined();
    expect(radius.none).toBeUndefined();
  });
});

describe('D2 — THEME_COLORS y script previo al pintado', () => {
  it('THEME_COLORS sigue a --c-background en ambos temas', async () => {
    const { THEME_COLORS } = await import('@/lib/theme');
    expect(THEME_COLORS.dark).toBe('#101113');
    expect(THEME_COLORS.light).toBe('#f4f3f0');
  });

  it('THEME_INIT_SCRIPT incluye los hex destino', async () => {
    const { THEME_INIT_SCRIPT } = await import('@/lib/theme');
    expect(THEME_INIT_SCRIPT).toContain('#101113');
    expect(THEME_INIT_SCRIPT).toContain('#f4f3f0');
  });
});

describe('D2 — escala tipografica', () => {
  const EXPECTED: Record<string, [string, string, string, string]> = {
    'display-lg': ['56px', '1', '-0.02em', '700'],
    'headline-lg': ['28px', '1.2', '-0.02em', '700'],
    'headline-lg-mobile': ['24px', '1.2', '-0.02em', '700'],
    'headline-md': ['22px', '1.25', '0em', '600'],
    title: ['18px', '1.3', '0em', '600'],
    'body-lg': ['18px', '1.5', '0em', '400'],
    'body-md': ['16px', '1.5', '0em', '400'],
    'label-sm': ['14px', '1.2', '0em', '500'],
    'label-bold': ['14px', '1.2', '0em', '600'],
    'mono-data': ['16px', '1.2', '0em', '600'],
  };

  it('cada rol tiene tamano, interlineado, tracking y peso destino', async () => {
    const mod = await import(resolve(root, 'tailwind.config.ts'));
    const cfg = mod.default ?? mod;
    const sizes = cfg.theme?.extend?.fontSize ?? {};
    for (const [token, [size, lineHeight, letterSpacing, fontWeight]] of Object.entries(EXPECTED)) {
      expect(sizes[token], `fontSize.${token}`).toEqual([size, { lineHeight, letterSpacing, fontWeight }]);
    }
  });

  it('ningun token tipografico pasa de peso 700', async () => {
    const mod = await import(resolve(root, 'tailwind.config.ts'));
    const cfg = mod.default ?? mod;
    const sizes = cfg.theme?.extend?.fontSize ?? {};
    for (const [token, value] of Object.entries(sizes)) {
      const weight = Number((value as [string, { fontWeight?: string }])[1]?.fontWeight ?? 0);
      expect(weight, `fontSize.${token} peso ${weight}`).toBeLessThanOrEqual(700);
    }
  });
});

describe('D2 — contraste calculado desde globals.css', () => {
  const TEXT_PAIRS: [string, string][] = [
    ['text-primary', 'background'],
    ['text-primary', 'surface'],
    ['text-muted', 'background'],
    ['text-muted', 'surface'],
    ['accent', 'background'],
    ['on-primary', 'accent'],
    ['on-primary-container', 'primary-container'],
    ['error', 'background'],
    ['on-error', 'error'],
    ['success', 'background'],
  ];

  it.each(['dark', 'light'] as const)('texto >= 4.5:1 en %s', (theme) => {
    const vars = palette(theme);
    for (const [fg, bg] of TEXT_PAIRS) {
      expect(ratio(vars[fg], vars[bg]), `${theme} ${fg}/${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['dark', 'light'] as const)('borde de control >= 3:1 en %s', (theme) => {
    const vars = palette(theme);
    expect(ratio(vars.input, vars.background), `${theme} input/background`).toBeGreaterThanOrEqual(3);
  });
});
