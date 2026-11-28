import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

const state = vi.hoisted(() => ({ pathname: '/dashboard' }));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/i18n/navigation', () => ({
  usePathname: () => state.pathname,
  Link: ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

import { isNavItemActive, formatNavBadge } from '../lib/nav';
import BottomNavBar from '../components/layout/BottomNavBar';
import TopAppBar from '../components/layout/TopAppBar';

const root = resolve(__dirname, '..');
const ITEMS = [
  { href: '/dashboard', label: 'Hoy' },
  { href: '/program', label: 'Programa' },
  { href: '/progress', label: 'Progreso' },
  { href: '/community', label: 'Comunidad' },
];

describe('C1a — isNavItemActive', () => {
  it('Hoy solo en /dashboard', () => {
    expect(isNavItemActive('/dashboard', '/dashboard')).toBe(true);
    expect(isNavItemActive('/program', '/dashboard')).toBe(false);
  });

  it('Programa en /program y en /exercises (anidado)', () => {
    expect(isNavItemActive('/program', '/program')).toBe(true);
    expect(isNavItemActive('/exercises', '/program')).toBe(true);
    expect(isNavItemActive('/exercises/pecho', '/program')).toBe(true);
  });

  it('Progreso en /progress y en /weekly-report', () => {
    expect(isNavItemActive('/progress', '/progress')).toBe(true);
    expect(isNavItemActive('/weekly-report', '/progress')).toBe(true);
    expect(isNavItemActive('/program', '/progress')).toBe(false);
  });

  it('ruta desconocida y anclas no activan nada', () => {
    const path = '/journal/abc';
    for (const item of ITEMS) expect(isNavItemActive(path, item.href)).toBe(false);
    expect(isNavItemActive('/dashboard', '#manifiesto')).toBe(false);
  });
});

describe('C1a — formatNavBadge', () => {
  it('0 y undefined no se muestran; 99+ se recorta', () => {
    expect(formatNavBadge(0)).toBeNull();
    expect(formatNavBadge(undefined)).toBeNull();
    expect(formatNavBadge(3)).toBe('3');
    expect(formatNavBadge(99)).toBe('99');
    expect(formatNavBadge(120)).toBe('99+');
  });
});

describe('C1a — middleware y rutas', () => {
  const middleware = readFileSync(resolve(root, 'middleware.ts'), 'utf-8');

  it('/program queda protegida sin perder las rutas existentes', () => {
    expect(middleware).toMatch(/PROTECTED_PATHS\s*=\s*\[[^\]]*'\/program'/);
    expect(middleware).toContain("'/exercises'");
    expect(middleware).toContain("'/weekly-report'");
  });

  it('las rutas de los destinos existen (sin enlaces muertos)', () => {
    const routes = ['dashboard', 'program', 'progress', 'community', 'exercises', 'weekly-report'];
    for (const r of routes) {
      expect(existsSync(resolve(root, `app/[locale]/(app)/${r}/page.tsx`)), r).toBe(true);
    }
  });

  it('/program tiene estados de carga y error con reintento', () => {
    expect(existsSync(resolve(root, 'app/[locale]/(app)/program/loading.tsx'))).toBe(true);
    const error = readFileSync(resolve(root, 'app/[locale]/(app)/program/error.tsx'), 'utf-8');
    expect(error).toMatch(/reset|\bretry\b/);
  });

  it('la pagina Programa reutiliza el calendario y no usa TodayCard', () => {
    const page = readFileSync(resolve(root, 'app/[locale]/(app)/program/page.tsx'), 'utf-8');
    expect(page).toContain('PlanCalendar');
    expect(page).not.toContain('TodayCard');
  });
});

describe('C1a — textos de navegacion es/en', () => {
  const es = JSON.parse(readFileSync(resolve(root, 'messages/es.json'), 'utf-8'));
  const en = JSON.parse(readFileSync(resolve(root, 'messages/en.json'), 'utf-8'));

  it('claves simetricas y etiquetas del contrato', () => {
    expect(Object.keys(es.nav).sort()).toEqual(Object.keys(en.nav).sort());
    expect(es.nav.today).toBe('Hoy');
    expect(es.nav.program).toBe('Programa');
    expect(es.nav.progress).toBe('Progreso');
    expect(es.nav.community).toBe('Comunidad');
    expect(en.nav.today).toBe('Today');
    expect(en.nav.program).toBe('Program');
  });

  it('sin mayusculas totales (sentence case) en la navegacion', () => {
    for (const dict of [es, en]) {
      for (const value of Object.values(dict.nav) as string[]) {
        expect(value).not.toBe(value.toUpperCase());
      }
    }
  });

  it('la pagina Programa tiene textos en ambos idiomas', () => {
    for (const dict of [es, en]) {
      expect(dict.program?.title, 'program.title').toBeTruthy();
      expect(dict.program?.exercisesCta, 'program.exercisesCta').toBeTruthy();
      expect(dict.program?.retry, 'program.retry').toBeTruthy();
    }
  });

  it('Progreso enlaza al reporte semanal en ambos idiomas', () => {
    expect(es.progress.reportLink).toBeTruthy();
    expect(en.progress.reportLink).toBeTruthy();
  });
});

describe('C1a — BottomNavBar', () => {
  function html(pathname: string, items = ITEMS) {
    state.pathname = pathname;
    return renderToStaticMarkup(<BottomNavBar items={items} />);
  }

  it('en /exercises resalta Programa con >=2 señales (color + borde)', () => {
    const out = html('/exercises/pecho');
    const program = out.match(/<a[^>]*href="\/program"[^>]*>/i)?.[0] ?? '';
    expect(program).toContain('text-accent');
    expect(program).toContain('border-t-2');
    const dashboard = out.match(/<a[^>]*href="\/dashboard"[^>]*>/i)?.[0] ?? '';
    expect(dashboard).not.toContain('border-t-2');
  });

  it('en /weekly-report resalta Progreso', () => {
    const out = html('/weekly-report');
    const progress = out.match(/<a[^>]*href="\/progress"[^>]*>/i)?.[0] ?? '';
    expect(progress).toContain('border-t-2');
  });

  it('ruta desconocida no resalta ningun destino', () => {
    expect(html('/journal/abc')).not.toContain('border-t-2');
  });

  it('badge 0 no se renderiza y >99 muestra 99+', () => {
    const zero = html('/dashboard', ITEMS.map((i) => (i.href === '/community' ? { ...i, badge: 0 } : i)));
    expect(zero).not.toContain('99+');
    const big = html('/dashboard', ITEMS.map((i) => (i.href === '/community' ? { ...i, badge: 120 } : i)));
    expect(big).toContain('99+');
    expect(big).toContain('bg-error');
    expect(big).toContain('text-on-error');
  });

  it('sin uppercase, etiqueta 12px y sin colores en duro', () => {
    const out = html('/dashboard');
    expect(out).not.toContain('uppercase');
    expect(out).toContain('text-[12px]');
    expect(out).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});

describe('C1a — TopAppBar', () => {
  function html(pathname: string) {
    state.pathname = pathname;
    return renderToStaticMarkup(
      <TopAppBar items={[...ITEMS, { href: '#manifiesto', label: 'Manifiesto' }]} displayName="ana" />,
    );
  }

  it('en /dashboard resalta Hoy y no Programa', () => {
    const out = html('/dashboard');
    const today = out.match(/<a[^>]*href="\/dashboard"[^>]*>/i)?.[0] ?? '';
    expect(today).toContain('border-b-2');
    expect(today).toContain('text-accent');
    const program = out.match(/<a[^>]*href="\/program"[^>]*>/i)?.[0] ?? '';
    expect(program).not.toContain('border-b-2');
  });

  it('landing sigue funcionando con anclas y sin uppercase fuera del wordmark', () => {
    const out = html('/');
    expect(out).toContain('href="#manifiesto"');
    const withoutWordmark = out.replace(/<h1[^>]*>NO GYM CLUB<\/h1>/, '');
    expect(withoutWordmark).not.toContain('uppercase');
    expect(out).toContain('text-[12px]');
  });

  it('en /program resalta Programa (tambien en /exercises)', () => {
    const out = html('/exercises/pecho');
    const program = out.match(/<a[^>]*href="\/program"[^>]*>/i)?.[0] ?? '';
    expect(program).toContain('border-b-2');
  });
});
