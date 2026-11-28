import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const SELECTOR = 'components/settings/ThemeSelector.tsx';
const GATE = 'components/settings/ThemeSelectorGate.tsx';
const CLIENT = 'app/[locale]/(app)/settings/settings-client.tsx';
const PAGE = 'app/[locale]/(app)/settings/page.tsx';
const THEME = 'lib/theme.ts';
const settings = (lang: 'es' | 'en'): Record<string, string> =>
  JSON.parse(read(`messages/${lang}.json`)).settings;

const selector = () => read(SELECTOR);
const client = () => read(CLIENT);
const page = () => read(PAGE);

const FORBIDDEN_COLOR =
  /(?:bg|text|border|from|to|via)-\[#|(?:bg|text|border)-(?:white|black|red|green|blue|yellow|amber|orange|gray|slate|zinc|neutral|stone)-\d|\btext-(?:white|black)\b/;

describe('c7b — fuente única del tema', () => {
  it('ThemeSelector arranca con el tema del servidor y no lo re-decide', () => {
    const src = selector();
    expect(src).toContain('initialTheme');
    expect(src).toMatch(/useState<Theme>\(\s*initialTheme\s*\)/);
    expect(src).not.toMatch(/setTheme\(\s*readTheme\(\)\s*\)/);
  });

  it('la página pasa theme_preference del perfil como initialTheme', () => {
    const src = page();
    expect(src).toContain('theme_preference');
    expect(src).toMatch(/\.select\([^)]*display_name[^)]*theme_preference/);
    expect(src).toContain('isTheme(');
    expect(src).toMatch(/initialTheme=\{/);
  });

  it('el cliente recibe la prop y la reenvía al selector', () => {
    const src = client();
    expect(src).toMatch(/initialTheme:\s*Theme/);
    expect(src).toContain("initialTheme={p.initialTheme}");
  });

  it('el script pre-paint sigue intacto y el selector conserva readTheme/applyTheme', () => {
    expect(read(THEME)).toContain('export const THEME_INIT_SCRIPT');
    const src = selector();
    expect(src).toContain('readTheme');
    expect(src).toContain('applyTheme');
    expect(src).toMatch(/applyTheme\(value\)/);
  });

  it('ThemeSelectorGate compila con la prop requerida', () => {
    expect(read(GATE)).toContain('initialTheme=');
  });
});

describe('c7b — aria, targets y tokens', () => {
  it('aria del grupo traducido, sin literales', () => {
    const src = selector();
    expect(src).toContain("aria-label={t('themeAria')}");
    expect(src).not.toMatch(/aria-label="/);
    expect(src).not.toContain('>Tema<');
  });

  it('etiquetas de opción solo por clave de traducción', () => {
    const src = selector();
    expect(src).not.toMatch(/>\s*(?:Light|Dark|System|Claro|Oscuro|Sistema)\s*</);
    expect(src).toMatch(/\{t\(key\)\}/);
  });

  it('targets >=48 con un solo radio y tokens de color', () => {
    const src = selector();
    expect(src).toMatch(/min-h-\[48px\]/);
    expect(src).toMatch(/rounded[^`"']*\bborder\b|\bborder\b[^`"']*rounded/);
    expect(src).toContain('border-accent');
    expect(src).toContain('border-input');
    expect(src).not.toMatch(FORBIDDEN_COLOR);
  });
});

describe('c7b — guardado del tema con error y reintento', () => {
  it('espera el resultado de saveThemePreference y ofrece reintento', () => {
    const src = client();
    expect(src).toContain('await saveThemePreference');
    expect(src).not.toContain('void saveThemePreference');
    expect(src).toContain('failedTheme');
    expect(src).toContain('retryThemeSave');
    expect(src).toContain("t('themeSaveError')");
    expect(src).toContain("t('retry')");
  });
});

describe('c7b — i18n simétrico', () => {
  it('claves nuevas en es y en', () => {
    const es = settings('es');
    const en = settings('en');
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
    for (const k of ['themeAria', 'themeSaveError', 'retry']) {
      expect(typeof es[k]).toBe('string');
      expect(typeof en[k]).toBe('string');
      expect(es[k].trim().length).toBeGreaterThan(0);
    }
    expect(es.themeAria).toBe('Tema de la interfaz');
    expect(en.themeAria).toBe('Interface theme');
    expect(es.retry).toBe('Reintentar');
    expect(en.retry).toBe('Try again');
  });
});
