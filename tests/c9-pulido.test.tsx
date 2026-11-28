import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { Button } from '../components/ui/Button';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/i18n/navigation', () => ({
  usePathname: () => '/dashboard',
  Link: ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

import TopAppBar from '../components/layout/TopAppBar';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const EXERCISES = 'app/[locale]/(app)/exercises/page.tsx';
const SESSION_PAGE = 'app/[locale]/(session)/session/[id]/page.tsx';
const RUNNER = 'app/[locale]/(session)/session/[id]/session-runner.tsx';
const SETTINGS_CLIENT = 'app/[locale]/(app)/settings/settings-client.tsx';

const msgs = (lang: 'es' | 'en') => JSON.parse(read(`messages/${lang}.json`));
const catalog = (lang: 'es' | 'en') => msgs(lang).catalog;

describe('c9 — contraste de chips activos', () => {
  it('el par primary-container/on-primary-container se prueba en design-tokens', () => {
    const src = read('tests/design-tokens.test.ts');
    expect(src).toContain("['on-primary-container', 'primary-container']");
  });
});

describe('c9 — catálogo: filtros plegados', () => {
  it('un solo <details> cerrado por defecto, abierto si hay filtros', () => {
    const src = read(EXERCISES);
    expect((src.match(/<details\b/g) ?? []).length).toBe(1);
    expect(src).toContain('open={activeFilterCount > 0}');
    expect(src).toContain("t('filters')");
    expect(src).toMatch(/activeFilterCount > 0[\s\S]{0,80}activeFilterCount/);
  });

  it('los dos grupos de chips viven dentro del <details>', () => {
    const src = read(EXERCISES);
    const start = src.indexOf('<details');
    const end = src.indexOf('</details>', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const inside = src.slice(start, end);
    expect(inside).toContain('CATEGORIES.map');
    expect(inside).toContain('DIFFICULTIES.map');
  });

  it('orden: buscador, filtros, contador y lista', () => {
    const src = read(EXERCISES);
    const form = src.indexOf('<form');
    const details = src.indexOf('<details');
    const count = src.indexOf("t('resultsCount'");
    const list = src.indexOf('visible.length > 0');
    expect(form).toBeGreaterThan(-1);
    expect(details).toBeGreaterThan(form);
    expect(count).toBeGreaterThan(details);
    expect(list).toBeGreaterThan(count);
  });

  it('clave filters simétrica en es/en', () => {
    expect(catalog('es').filters).toBe('Filtros');
    expect(catalog('en').filters).toBe('Filters');
    expect(Object.keys(catalog('es')).sort()).toEqual(Object.keys(catalog('en')).sort());
  });
});

describe('c9 — Button secundario', () => {
  it('usa relleno de superficie y no borde grueso', () => {
    const html = renderToStaticMarkup(<Button variant="secondary">Atrás</Button>);
    expect(html).toContain('bg-surface-700');
    expect(html).toContain('text-text-primary');
    expect(html).not.toContain('border-2');
  });

  it('ghost conserva su borde de 1 px', () => {
    const html = renderToStaticMarkup(<Button variant="ghost">Cancelar</Button>);
    expect(html).toContain('border border-border');
  });
});

describe('c9 — nombres en el motor de sesión', () => {
  it('la página construye el índice y lo pasa al runner', () => {
    const src = read(SESSION_PAGE);
    expect(src).toContain('name_es');
    expect(src).toContain('buildMediaIndex');
    expect(src).toContain('mediaIndex={buildMediaIndex(catalog');
  });

  it('el runner resuelve nombres con resolveDisplayName y fallback', () => {
    const src = read(RUNNER);
    expect(src).toContain('resolveDisplayName');
    expect(src).toContain('displayExerciseName');
    expect(src).toMatch(/flattenSession\(session\)[\s\S]{0,300}resolveDisplayName/);
  });

  it('continuousStart coherente entre idiomas', () => {
    expect(msgs('es').session.continuousStart).toBe('De corrido');
    expect(msgs('en').session.continuousStart).toBe('Continuous');
    expect(msgs('es').session.continuousStart).not.toContain('Play');
  });
});

describe('c9 — avatar sin nombre', () => {
  it('TopAppBar muestra un icono User, no el punto', () => {
    const html = renderToStaticMarkup(<TopAppBar items={[]} showSettings />);
    expect(html).toContain('lucide-user');
    expect(html).not.toContain('>·<');
  });

  it('Configuración usa el mismo icono en vez de interrogación', () => {
    const src = read(SETTINGS_CLIENT);
    expect(src).toContain('lucide-react');
    expect(src).toContain('<User');
    expect(src).not.toMatch(/\|\|\s*'\?'/);
  });
});
