import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { renderToStaticMarkup } from 'react-dom/server';

const DICT: Record<string, string> = {
  'auth.login': 'Iniciar sesión',
  'auth.signup': 'Crear cuenta',
  'auth.email': 'Correo electrónico',
  'auth.password': 'Contraseña',
  'auth.confirmPassword': 'Confirmar contraseña',
  'auth.emailPlaceholder': 'tu@correo.com',
  'auth.loginButton': 'Entrar',
  'auth.signupButton': 'Registrarse',
  'auth.loadingLogin': 'Entrando…',
  'auth.loadingSignup': 'Creando cuenta…',
  'auth.checkEmail': 'Revisa tu correo',
  'auth.checkEmailHint': 'Te enviamos un enlace para confirmar la cuenta.',
};

vi.mock('next-intl', () => ({
  useTranslations: (ns: string) => (key: string) => DICT[`${ns}.${key}`] ?? key,
}));

vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  Link: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({ auth: { signInWithPassword: vi.fn(), signUp: vi.fn() } }),
}));

import LoginPage from '../app/[locale]/(auth)/login/page';
import SignupPage from '../app/[locale]/(auth)/signup/page';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');

function inputs(html: string): string[] {
  return [...html.matchAll(/<input[^>]*class="([^"]*)"/g)].map((m) => m[1]);
}

describe('c8b — login y signup con el sistema de diseno', () => {
  it.each([
    ['login', LoginPage, 2],
    ['signup', SignupPage, 3],
  ] as const)('%s: inputs de token, sin uppercase ni brutalist', (_n, Page, count) => {
    const html = renderToStaticMarkup(<Page />);
    const cls = inputs(html);
    expect(cls).toHaveLength(count);
    for (const c of cls) {
      expect(c).toContain('min-h-[56px]');
      expect(c).toContain('bg-surface-700');
      expect(c).toContain('border-input');
      expect(c).toContain('rounded');
      expect(c).not.toContain('uppercase');
      expect(c).not.toContain('brutalist');
    }
    expect(html).not.toContain('uppercase');
    expect(html).not.toContain('brutalist');
  });

  it.each([
    ['login', LoginPage],
    ['signup', SignupPage],
  ] as const)('%s: etiquetas visibles y encima del campo', (_n, Page) => {
    const html = renderToStaticMarkup(<Page />);
    for (const id of ['email', 'password']) {
      const label = html.indexOf(`for="${id}"`);
      const input = html.indexOf(`id="${id}"`);
      expect(label, `label ${id}`).toBeGreaterThan(-1);
      expect(label).toBeLessThan(input);
    }
  });

  it.each([
    ['login', LoginPage],
    ['signup', SignupPage],
  ] as const)('%s: un solo CTA primario, 56 px, token de acento', (_n, Page) => {
    const html = renderToStaticMarkup(<Page />);
    expect([...html.matchAll(/type="submit"/g)]).toHaveLength(1);
    const btn = html.match(/<button[^>]*type="submit"[^>]*class="([^"]*)"/)?.[1] ?? '';
    expect(btn).toContain('bg-accent');
    expect(btn).toContain('text-on-primary');
    expect(btn).toContain('min-h-[56px]');
    expect(btn).toContain('rounded');
    expect(btn).not.toContain('uppercase');
  });

  it('login y signup no muestran el mensaje crudo de Supabase', () => {
    for (const page of ['login', 'signup']) {
      const raw = read(`app/[locale]/(auth)/${page}/page.tsx`);
      expect(raw).not.toContain('authError.message');
      expect(raw).not.toMatch(/from ['"]next\/navigation['"]/);
    }
  });

  it('login valida, mapea errores y navega con locale', () => {
    const raw = read('app/[locale]/(auth)/login/page.tsx');
    expect(raw).toContain('validateLogin');
    expect(raw).toContain('mapAuthError');
    expect(raw).toContain('useRouter');
    expect(raw).toContain("from '@/i18n/navigation'");
    expect(raw).not.toContain('useUiFlag');
  });

  it('signup valida, mapea errores y muestra el estado revisa tu correo', () => {
    const raw = read('app/[locale]/(auth)/signup/page.tsx');
    expect(raw).toContain('validateSignup');
    expect(raw).toContain('mapAuthError');
    expect(raw).toContain('checkEmail');
    expect(raw).not.toContain('useUiFlag');
  });
});

describe('c8b — layout de acceso', () => {
  it('mantiene el flag auth y el provider, sin decoracion cruda', () => {
    const raw = read('app/[locale]/(auth)/layout.tsx');
    expect(raw).toContain("getFlag('auth')");
    expect(raw).toContain('UiFlagProvider');
    expect(raw).not.toContain('Manual v4.01');
    expect(raw).not.toContain('vignette');
    expect(raw).not.toContain('brutalist');
    expect(raw).not.toContain('clipPath');
  });
});

describe('c8b — mensajes simetricos es/en', () => {
  const es = JSON.parse(read('messages/es.json'));
  const en = JSON.parse(read('messages/en.json'));

  it.each(['loadingLogin', 'loadingSignup', 'checkEmail', 'checkEmailHint'])('%s existe en ES y EN', (key) => {
    expect(es.auth[key], `es ${key}`).toBeTruthy();
    expect(en.auth[key], `en ${key}`).toBeTruthy();
  });
});
