import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const state = vi.hoisted(() => ({ pathname: '/dashboard' }));

const DICT: Record<string, string> = {
  'assessment.stepOf': 'Paso {current} de {total}',
  'assessment.about.title': 'Sobre ti',
  'assessment.progressLabel': 'Progreso de la evaluación',
  'assessment.parq.title': 'Cuestionario de salud',
};

vi.mock('next-intl', () => ({
  useTranslations: (ns: string) => (key: string, vals?: Record<string, unknown>) =>
    (DICT[`${ns}.${key}`] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/i18n/navigation', () => ({
  usePathname: () => state.pathname,
  Link: ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

vi.mock('@/app/[locale]/(app)/assessment/actions', () => ({
  saveProfile: vi.fn(),
}));

import BottomNavBar from '../components/layout/BottomNavBar';
import { AssessmentForm } from '../app/[locale]/(app)/assessment/assessment-form';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(p, 'utf-8');
const formPath = resolve(root, 'app/[locale]/(app)/assessment/assessment-form.tsx');
const pagePath = resolve(root, 'app/[locale]/(app)/assessment/page.tsx');
const parqPath = resolve(root, 'components/assessment/ParqStep.tsx');
const navPath = resolve(root, 'components/layout/BottomNavBar.tsx');

const ITEMS = [
  { href: '/dashboard', label: 'Hoy' },
  { href: '/program', label: 'Programa' },
  { href: '/progress', label: 'Progreso' },
  { href: '/community', label: 'Comunidad' },
];

describe('c3a — modo enfocado: la evaluación no tiene barra inferior', () => {
  it('BottomNavBar no se renderiza en /assessment ni en /assessment/test', () => {
    for (const pathname of ['/assessment', '/assessment/test']) {
      state.pathname = pathname;
      expect(renderToStaticMarkup(<BottomNavBar items={ITEMS} />), pathname).toBe('');
    }
  });

  it('en el resto de rutas la barra sigue igual', () => {
    state.pathname = '/dashboard';
    expect(renderToStaticMarkup(<BottomNavBar items={ITEMS} />)).toContain('<nav');
  });
});

describe('c3a — un solo indicador de progreso accesible', () => {
  it('sin camino dual: el form ya no acepta stepIndicator ni shadcnUi', () => {
    const src = read(formPath);
    expect(src).not.toContain('stepIndicator');
    expect(src).not.toContain('shadcnUi');
    const page = read(pagePath);
    expect(page).not.toContain('assessment_step_indicator');
    expect(page).not.toContain('shadcn_ui');
    expect(page).toContain("getFlag('assessment')");
  });

  it('muestra "Paso 1 de 8" con un único progressbar 1..8', () => {
    const html = renderToStaticMarkup(<AssessmentForm />);
    expect(html).toContain('Paso 1 de 8');
    expect(html).toContain('Sobre ti');
    expect(html.match(/role="progressbar"/g)).toHaveLength(1);
    expect(html).toContain('aria-valuenow="1"');
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="8"');
    expect(html).not.toMatch(/\b1\. /);
  });

  it('el indicador es la región de anuncio y recibe foco al cambiar de paso', () => {
    const html = renderToStaticMarkup(<AssessmentForm />);
    const nav = html.match(/<nav[^>]*>/)?.[0] ?? '';
    expect(nav).toContain('aria-live="polite"');
    expect(nav).toContain('aria-label="Progreso de la evaluación"');
    expect(nav).toMatch(/tabindex="-1"/i);

    const src = read(formPath);
    expect(src).toMatch(/useEffect\(/);
    expect(src).toMatch(/scrollIntoView/);
    expect(src).toMatch(/\.focus\(/);
  });
});

describe('c3a — error de guardado: resumen arriba con role alert', () => {
  it('el form enfoca un resumen role="alert" y ParqStep deja de pintar el error', () => {
    const src = read(formPath);
    expect(src).toContain('role="alert"');
    expect(src).toContain("t('errorTitle')");
    expect(src).toMatch(/errorRef\.current\?\.focus\(\)/);
    expect(src).not.toContain('Error saving profile');
    expect(src).toContain("t('errorSave')");

    const parq = read(parqPath);
    expect(parq).not.toContain('text-error');
    expect(parq).not.toContain('error:');
  });

  it('el guardado muestra un estado traducido y aria-busy, no "..."', () => {
    const parq = read(parqPath);
    expect(parq).toContain("t('saving')");
    expect(parq).toMatch(/aria-busy=\{loading\}/);
    expect(parq).not.toMatch(/'\.\.\.'/);
  });
});

describe('c3a — un solo CTA primario por paso', () => {
  it.each([
    'AboutStep',
    'ExperienceStep',
    'GoalStep',
    'FocusStep',
    'EquipmentStep',
    'HealthStep',
    'CardioStep',
    'ParqStep',
  ])(
    '%s tiene exactamente un variant="primary"',
    (name) => {
      const src = read(resolve(root, `components/assessment/${name}.tsx`));
      expect((src.match(/variant="primary"/g) ?? []).length, name).toBe(1);
    },
  );
});

describe('c3a — textos simétricos ES/EN y sin inglés en ES', () => {
  const es = JSON.parse(read(resolve(root, 'messages/es.json')));
  const en = JSON.parse(read(resolve(root, 'messages/en.json')));

  it('las keys nuevas existen en ambos idiomas', () => {
    for (const key of ['progressLabel', 'errorTitle', 'errorSave', 'saving']) {
      expect(es.assessment[key], `falta assessment.${key} en es`).toBeTruthy();
      expect(en.assessment[key], `falta assessment.${key} en en`).toBeTruthy();
    }
  });

  it('sentence case, sin mayúsculas totales ni emoji, y ES no copia el texto EN', () => {
    for (const key of ['progressLabel', 'errorTitle', 'errorSave', 'saving']) {
      const value: string = es.assessment[key];
      expect(value).not.toBe(value.toUpperCase());
      expect(value).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(value, key).not.toBe(en.assessment[key]);
    }
  });
});

describe('c3a — shell sin colores en duro', () => {
  it('form e indicador usan solo tokens', () => {
    for (const p of [formPath, navPath]) {
      expect(read(p)).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    }
  });
});
