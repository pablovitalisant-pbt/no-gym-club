import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { renderToStaticMarkup } from 'react-dom/server';

const DICT: Record<string, string> = {
  'auth.login': 'Entrar',
  'auth.signup': 'Crear cuenta',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.confirmPassword': 'Confirmar',
  'auth.emailPlaceholder': 'tu@email.com',
  'auth.loginButton': 'Entrar',
  'auth.signupButton': 'Crear cuenta',
  'auth.error.passwordMismatch': 'No coinciden',
  'assessment.stepOf': 'Paso {current} de {total}',
  'assessment.about.title': 'Sobre ti',
};

vi.mock('next-intl', () => ({
  useTranslations: (ns: string) => (key: string, vals?: Record<string, unknown>) =>
    (DICT[`${ns}.${key}`] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  Link: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
    },
  }),
}));

vi.mock('@/app/[locale]/(app)/assessment/actions', () => ({
  saveProfile: vi.fn(),
}));

import { UiFlagProvider } from '../components/shadcn/ui-flag';
import { Progress } from '../components/shadcn/progress';
import { Button } from '../components/shadcn/button';
import LoginPage from '../app/[locale]/(auth)/login/page';
import SignupPage from '../app/[locale]/(auth)/signup/page';
import { AssessmentForm } from '../app/[locale]/(app)/assessment/assessment-form';

const root = resolve(__dirname, '..');

function inputs(html: string): string[] {
  return [...html.matchAll(/<input[^>]*class="([^"]*)"/g)].map((m) => m[1]);
}

describe('v2-27 — login/signup con shadcn_ui encendido', () => {
  it('login usa Input shadcn (alto tactil >=56px y estilo del proyecto)', () => {
    const html = renderToStaticMarkup(
      <UiFlagProvider value={true}>
        <LoginPage />
      </UiFlagProvider>,
    );
    const cls = inputs(html);
    expect(cls).toHaveLength(2);
    for (const c of cls) {
      expect(c).toContain('min-h-[56px]');
      expect(c).toContain('bg-surface-700');
      expect(c).toContain('border-input');
    }
  });

  it('login usa Label shadcn (htmlFor apuntando al input)', () => {
    const html = renderToStaticMarkup(
      <UiFlagProvider value={true}>
        <LoginPage />
      </UiFlagProvider>,
    );
    const labels = [...html.matchAll(/<label[^>]*>/g)].map((m) => m[0]);
    for (const id of ['email', 'password']) {
      const tag = labels.find((l) => l.includes(`for="${id}"`));
      expect(tag, `label ${id}`).toBeDefined();
      expect(tag).toContain('font-label-bold');
    }
  });

  it('submit usa Button shadcn naranja, texto on-primary y alto 56', () => {
    const html = renderToStaticMarkup(
      <UiFlagProvider value={true}>
        <LoginPage />
      </UiFlagProvider>,
    );
    const btn = html.match(/<button[^>]*type="submit"[^>]*class="([^"]*)"/)?.[1] ?? '';
    expect(btn).toContain('bg-accent');
    expect(btn).toContain('text-on-primary');
    expect(btn).not.toContain('uppercase');
    expect(btn).toContain('h-14');
    expect(btn).toContain('rounded');
    expect(btn).not.toContain('hover:bg-accent');
  });

  it('signup con flag encendido usa 3 Input shadcn', () => {
    const html = renderToStaticMarkup(
      <UiFlagProvider value={true}>
        <SignupPage />
      </UiFlagProvider>,
    );
    const cls = inputs(html);
    expect(cls).toHaveLength(3);
    for (const c of cls) expect(c).toContain('min-h-[56px]');
  });
});

describe('v2-27 — Progress accesible', () => {
  it('expone role progressbar, aria-valuenow/min/max y ancho en %', () => {
    const html = renderToStaticMarkup(<Progress value={2} max={5} />);
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="2"');
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="5"');
    expect(html).toContain('width:40%');
  });

  it('clampea 0..100 el ancho', () => {
    expect(renderToStaticMarkup(<Progress value={9} max={5} />)).toContain('width:100%');
    expect(renderToStaticMarkup(<Progress value={-1} max={5} />)).toContain('width:0%');
  });

  it('evaluacion usa Progress siempre, sin camino dual (c3a)', () => {
    const html = renderToStaticMarkup(<AssessmentForm />);
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="1"');
    expect(html).toContain('aria-valuemax="8"');
  });
});

describe('v2-27-fix — boton cuadrado y en negrita', () => {
  it('la base de Button no trae rounded-md (diseno cuadrado)', () => {
    const html = renderToStaticMarkup(<Button>Entrar</Button>);
    const cls = html.match(/class="([^"]*)"/)?.[1] ?? '';
    expect(cls).not.toContain('rounded-md');
    expect(cls).toContain('rounded');
  });

  it.each([
    ['login', LoginPage],
    ['signup', SignupPage],
  ])('submit de %s con flag on: font-bold y sin font-medium', (_name, Page) => {
    const html = renderToStaticMarkup(
      <UiFlagProvider value={true}>
        <Page />
      </UiFlagProvider>,
    );
    const btn = html.match(/<button[^>]*type="submit"[^>]*class="([^"]*)"/)?.[1] ?? '';
    expect(btn).toContain('font-bold');
    expect(btn).not.toContain('font-medium');
  });
});

describe('v2-27 — primario naranja sobrevive a cn', () => {
  it('className bg-accent + text-surface-900 gana a la variante default', () => {
    const html = renderToStaticMarkup(
      <Button type="submit" className="h-14 w-full bg-accent text-surface-900 uppercase">Entrar</Button>,
    );
    const cls = html.match(/class="([^"]*)"/)?.[1] ?? '';
    expect(cls).toContain('bg-accent');
    expect(cls).toContain('text-surface-900');
    expect(cls).toContain('h-14');
    expect(cls).not.toMatch(/(^|\s)bg-primary(\s|$)/);
    expect(cls).not.toContain('text-primary-foreground');
  });

  it('(auth)/layout.tsx entrega el flag shadcn_ui via UiFlagProvider', () => {
    const raw = readFileSync(resolve(root, 'app/[locale]/(auth)/layout.tsx'), 'utf-8');
    expect(raw).toContain('UiFlagProvider');
    expect(raw).toContain("getFlag('shadcn_ui')");
  });
});
