import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, vals?: Record<string, unknown>) =>
    `community.${key}${vals?.name ? `:${vals.name}` : ''}`,
  useLocale: () => 'es',
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('@/app/[locale]/(app)/community/connections-actions', () => ({
  requestConnection: vi.fn(async () => ({ success: true })),
  cancelConnection: vi.fn(async () => ({ success: true })),
  respondConnection: vi.fn(async () => ({ success: true })),
}));

vi.mock('@/app/[locale]/(app)/community/actions', () => ({
  blockCommunityUser: vi.fn(async () => ({ success: true })),
  reportCommunityUser: vi.fn(async () => ({ success: true })),
}));

import ConnectionActions from '../components/community/ConnectionActions';
import CommunityProfileView from '../components/community/CommunityProfileView';
import ProfileCard from '../components/community/ProfileCard';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const es = JSON.parse(read('messages/es.json'));
const en = JSON.parse(read('messages/en.json'));

const accent = (html: string) =>
  (html.replace(/hover:bg-accent\/90/g, '').match(/\bbg-accent\b/g) ?? []).length;

const person = {
  user_id: 'u1',
  display_name: 'Ana María',
  avatar_url: null,
  level: 'beginner',
  primary_goal: 'build_muscle',
  focus_areas: ['chest'],
  comuna: 'Providencia',
  distance_km: 3,
  bio: 'Entreno tres veces por semana.',
};

const conn = (requester: string, addressee: string, status: 'pending' | 'accepted') => ({
  id: 'c1',
  requester_id: requester,
  addressee_id: addressee,
  status,
  created_at: '',
  responded_at: null,
});

describe('c5b — perfil de comunidad', () => {
  it('sin relación: un solo CTA primario (enviar solicitud)', () => {
    const html = renderToStaticMarkup(
      <ConnectionActions myId="me" targetUserId="u1" name="Ana" connection={null} />,
    );
    expect(html).toContain('community.sendRequest');
    expect(accent(html)).toBe(1);
    expect(html).toContain('aria-label="community.profileActions"');
    expect(html).not.toContain('community.cancelRequest');
  });

  it('pendiente enviada: estado en texto y cancelar en ghost, sin acento', () => {
    const html = renderToStaticMarkup(
      <ConnectionActions myId="me" targetUserId="u1" name="Ana" connection={conn('me', 'u1', 'pending')} />,
    );
    expect(html).toContain('community.requestSent');
    expect(html).toContain('community.cancelRequest');
    expect(accent(html)).toBe(0);
    expect(html).toContain('border-input');
    expect(html).toContain('min-h-[56px]');
  });

  it('pendiente recibida: aceptar es el único CTA primario y rechazar es ghost', () => {
    const html = renderToStaticMarkup(
      <ConnectionActions myId="me" targetUserId="u1" name="Ana" connection={conn('u1', 'me', 'pending')} />,
    );
    expect(html).toContain('community.accept');
    expect(html).toContain('community.reject');
    expect(accent(html)).toBe(1);
    expect(html).toContain('border-input');
  });

  it('aceptada: un CTA primario a la conversación y desconectar en ghost', () => {
    const html = renderToStaticMarkup(
      <ConnectionActions myId="me" targetUserId="u1" name="Ana" connection={conn('me', 'u1', 'accepted')} />,
    );
    expect(html).toContain('community.sendMessage');
    expect(html).toContain('href="/community/chat/c1"');
    expect(html).toContain('community.disconnect');
    expect(accent(html)).toBe(1);
    expect(html).toContain('border-input');
  });

  it('desconectar y bloquear exigen confirmación accesible', () => {
    const src = read('components/community/ConnectionActions.tsx');
    expect(src).toContain('disconnectConfirm');
    expect(src).toMatch(/role="group"/);
    expect(src).toMatch(/aria-label=\{t\('disconnectConfirm'/);
    expect(src).toContain("t('cancel')");

    const view = read('components/community/CommunityProfileView.tsx');
    expect(view).not.toContain('window.confirm');
    expect(view).toMatch(/role="group"/);
    expect(view).toMatch(/aria-label=\{t\('blockConfirm'/);
    expect(view).toMatch(/aria-label=\{t\('reportTitle'\)\}/);
  });

  it('perfil: bloquear y reportar viven en un disclosure con nombre accesible', () => {
    const html = renderToStaticMarkup(
      <CommunityProfileView person={person} connection={null} myId="me" chatEnabled />,
    );
    expect(html).toContain('<details');
    expect(html).toContain('community.moreActions');
    expect(html).toContain('community.block');
    expect(html).toContain('community.report');
    expect(html).toContain('aria-label="community.profileActions"');
    expect(accent(html)).toBe(1);
  });

  it('perfil: éxito en text-success y errores localizados con role alert/status', () => {
    const src = read('components/community/CommunityProfileView.tsx');
    expect(src).toContain('text-success');
    expect(src).toContain('role="status"');
    expect(src).toContain('role="alert"');
    expect(src).toContain('communityErrorKey');
    expect(src).toMatch(/htmlFor="report-reason"/);
    expect(src).toContain('bg-surface-900');
    expect(src).toContain('border-input');
  });

  it('perfil: sin uppercase, bordes brutales, pill, paleta transitoria, hex ni emoji', () => {
    const sources = [
      'components/community/CommunityProfileView.tsx',
      'components/community/ConnectionActions.tsx',
      'components/community/ProfileCard.tsx',
      'components/community/CommunityAvatar.tsx',
    ]
      .map(read)
      .join('\n');
    expect(sources).not.toMatch(/\buppercase\b/);
    expect(sources).not.toMatch(/brutalist-border|brutalist-input/);
    expect(sources).not.toMatch(/\bborder-2\b/);
    expect(sources).not.toMatch(/rounded-full/);
    expect(sources).not.toMatch(/(?:bg|text|border|from|to|via)-(?:positive|caution|negative|negative-soft|cardio|finisher|scrim)\b/);
    expect(sources).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(sources).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('tarjeta: enlace con foco visible y textos largos truncados', () => {
    const html = renderToStaticMarkup(
      <ProfileCard
        person={{ ...person, display_name: 'Nombre muy largo que no debe desbordar la fila de la lista' }}
      />,
    );
    expect(html).toContain('href="/community/u1"');
    expect(html).toContain('focus-visible:ring-2');
    expect(html).toContain('truncate');
    expect(html).toContain('min-w-0');
  });

  it('bloque y reporte conservan sus acciones cableadas', () => {
    const src = read('components/community/CommunityProfileView.tsx');
    expect(src).toContain('blockCommunityUser');
    expect(src).toContain('reportCommunityUser');
    expect(src).toContain('REPORT_MAX');
    expect(src).toContain('reportDone');
    expect(src).toContain('reportError');
  });

  it('i18n: claves nuevas simétricas, en español y sentence case', () => {
    for (const key of ['profileActions', 'moreActions']) {
      expect(es.community?.[key], `falta es.community.${key}`).toBeTruthy();
      expect(en.community?.[key], `falta en.community.${key}`).toBeTruthy();
    }
    expect(es.community.moreActions).toBe('Más acciones');
    expect(es.community.profileActions).toBe('Acciones del perfil');
    expect(es.community.moreActions).not.toMatch(/\b(actions|more)\b/i);
  });
});
