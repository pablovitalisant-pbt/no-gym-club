import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import { cn } from '../lib/utils';
import { Button } from '../components/shadcn/button';

const root = resolve(__dirname, '..');
const css = readFileSync(resolve(root, 'app/globals.css'), 'utf-8');
const flags = JSON.parse(readFileSync(resolve(root, 'config/feature-flags.json'), 'utf-8'));

function palette(theme: 'light' | 'dark'): Record<string, string> {
  const m = css.match(new RegExp(`:root\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`));
  const vars: Record<string, string> = {};
  for (const line of (m?.[1] ?? '').split(';')) {
    const decl = line.match(/--c-([a-z0-9-]+):\s*([\d ]+)/);
    if (decl) vars[decl[1]] = decl[2].trim();
  }
  return vars;
}

// Snapshot literal de la paleta previa al slice: si cambia un valor, algo visible cambió.
const EXISTING_DARK = {
  accent: '242 106 27',
  border: '38 39 43',
  'text-outline': '150 150 150',
  'text-primary': '242 242 242',
  'text-muted': '142 144 150',
  surface: '27 28 31',
  'surface-900': '16 17 19',
  'surface-800': '27 28 31',
  'surface-700': '38 39 43',
  background: '16 17 19',
  'on-background': '242 242 242',
  'on-surface': '242 242 242',
  'on-surface-variant': '142 144 150',
  primary: '242 106 27',
  'on-primary': '16 17 19',
  'primary-container': '242 106 27',
  'on-primary-container': '26 5 0',
  outline: '38 39 43',
  'outline-variant': '52 53 58',
  error: '255 99 99',
  'error-container': '147 0 10',
  'on-error': '16 17 19',
  'on-error-container': '255 218 214',
  success: '74 222 128',
};

const EXISTING_LIGHT = {
  accent: '194 65 12',
  border: '226 224 217',
  'text-outline': '100 100 100',
  'text-primary': '26 26 26',
  'text-muted': '94 91 85',
  surface: '255 255 255',
  'surface-900': '236 234 229',
  'surface-800': '255 255 255',
  'surface-700': '236 234 229',
  background: '244 243 240',
  'on-background': '26 26 26',
  'on-surface': '26 26 26',
  'on-surface-variant': '94 91 85',
  primary: '194 65 12',
  'on-primary': '255 255 255',
  'primary-container': '194 65 12',
  'on-primary-container': '255 255 255',
  outline: '226 224 217',
  'outline-variant': '214 211 203',
  error: '185 28 28',
  'error-container': '254 226 226',
  'on-error': '255 255 255',
  'on-error-container': '127 29 29',
  success: '22 128 61',
};

// Tokens nuevos de shadcn, mapeados a la paleta existente (sin inventar colores).
const NEW_DARK = {
  foreground: '242 242 242',
  card: '27 28 31',
  'card-foreground': '242 242 242',
  popover: '27 28 31',
  'popover-foreground': '242 242 242',
  'primary-foreground': '16 17 19',
  secondary: '38 39 43',
  'secondary-foreground': '242 242 242',
  muted: '38 39 43',
  'muted-foreground': '142 144 150',
  'accent-foreground': '16 17 19',
  destructive: '255 99 99',
  'destructive-foreground': '16 17 19',
  input: '112 114 120',
  ring: '242 106 27',
};

const NEW_LIGHT = {
  foreground: '26 26 26',
  card: '255 255 255',
  'card-foreground': '26 26 26',
  popover: '255 255 255',
  'popover-foreground': '26 26 26',
  'primary-foreground': '255 255 255',
  secondary: '236 234 229',
  'secondary-foreground': '26 26 26',
  muted: '236 234 229',
  'muted-foreground': '94 91 85',
  'accent-foreground': '255 255 255',
  destructive: '185 28 28',
  'destructive-foreground': '255 255 255',
  input: '128 125 118',
  ring: '194 65 12',
};

describe('v2-25 — base shadcn/ui sin cambio visual', () => {
  it('no cambia ningun token visible existente (oscuro)', () => {
    const dark = palette('dark');
    for (const [key, value] of Object.entries(EXISTING_DARK)) {
      expect(dark[key], `--c-${key} (dark)`).toBe(value);
    }
  });

  it('no cambia ningun token visible existente (claro)', () => {
    const light = palette('light');
    for (const [key, value] of Object.entries(EXISTING_LIGHT)) {
      expect(light[key], `--c-${key} (light)`).toBe(value);
    }
  });

  it('define los tokens nuevos de shadcn en ambos temas', () => {
    const dark = palette('dark');
    const light = palette('light');
    for (const [key, value] of Object.entries(NEW_DARK)) {
      expect(dark[key], `--c-${key} (dark)`).toBe(value);
    }
    for (const [key, value] of Object.entries(NEW_LIGHT)) {
      expect(light[key], `--c-${key} (light)`).toBe(value);
    }
  });

  it('tailwind mapea los tokens nuevos al formato rgb(var(--c-*))', async () => {
    const mod = await import(resolve(root, 'tailwind.config.ts'));
    const cfg = mod.default ?? mod;
    const colors = cfg.theme?.extend?.colors as Record<string, unknown>;
    for (const key of [...Object.keys(NEW_DARK), 'border', 'background', 'primary', 'accent']) {
      expect(colors[key], `color ${key}`).toMatch(/^rgb\(var\(--c-[a-z0-9-]+\) \/ <alpha-value>\)$/);
    }
    // accent se mantiene naranja (clase del proyecto); shadcn no la usa como hover en este slice.
    expect(colors.accent).toBe('rgb(var(--c-accent) / <alpha-value>)');
  });

  it('el flag shadcn_ui existe y es booleano', () => {
    expect(flags).toHaveProperty('shadcn_ui');
    expect(typeof flags.shadcn_ui).toBe('boolean');
  });
});

describe('v2-25 — cn() y button de shadcn', () => {
  it('cn mezcla clases y resuelve conflictos con tailwind-merge', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
    expect(cn('text-accent', false && 'hidden', undefined, 'p-1')).toBe('text-accent p-1');
  });

  it('button aplica base, variante, tamano y className propio', () => {
    const html = renderToStaticMarkup(<Button variant="destructive" className="mi-clase">Hola</Button>);
    expect(html).toContain('bg-destructive');
    expect(html).toContain('h-10');
    expect(html).toContain('mi-clase');
    expect(html).toContain('Hola');
    expect(html).toContain('type="button"');
  });

  it('className del consumidor gana conflictos de tailwind', () => {
    const html = renderToStaticMarkup(<Button className="px-10">Hola</Button>);
    expect(html).toContain('px-10');
    expect(html).not.toContain('px-4');
  });
});
