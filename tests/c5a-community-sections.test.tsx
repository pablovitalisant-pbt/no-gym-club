import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => `community.${key}`,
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
  respondConnection: vi.fn(async () => ({ success: true })),
  cancelConnection: vi.fn(async () => ({ success: true })),
}));

import CommunitySectionHeader from '../components/community/CommunitySectionHeader';
import NearbyList from '../components/community/NearbyList';
import RequestsView from '../components/community/RequestsView';
import ChatsList from '../components/community/ChatsList';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const es = JSON.parse(read('messages/es.json'));
const en = JSON.parse(read('messages/en.json'));

const LISTS = [
  'components/community/NearbyList.tsx',
  'components/community/RequestsView.tsx',
  'components/community/ChatsList.tsx',
  'components/community/ProfileCard.tsx',
  'components/community/CommunityAvatar.tsx',
];
const PAGES = [
  'app/[locale]/(app)/community/page.tsx',
  'app/[locale]/(app)/community/requests/page.tsx',
  'app/[locale]/(app)/community/chats/page.tsx',
];

describe('c5a — sección comunidad', () => {
  it('cabecera segmentada con 3 destinos en orden y aria-current', () => {
    const html = renderToStaticMarkup(<CommunitySectionHeader active="requests" />);
    const nearby = html.indexOf('href="/community"');
    const requests = html.indexOf('href="/community/requests"');
    const chats = html.indexOf('href="/community/chats"');
    expect(nearby).toBeGreaterThan(-1);
    expect(requests).toBeGreaterThan(nearby);
    expect(chats).toBeGreaterThan(requests);
    expect((html.match(/<a /g) ?? []).length).toBe(3);
    expect(html).toContain('aria-current="page"');
    const src = read('components/community/CommunitySectionHeader.tsx');
    expect(src).toContain('min-h-[48px]');
    expect(src).toContain("t('sectionLabel')");
    expect(src).toContain("label: 'sectionNearby'");
    expect(src).toContain("label: 'sectionRequests'");
    expect(src).toContain("label: 'sectionChats'");
  });

  it('las tres listas usan la cabecera compartida como navegación', () => {
    expect(read('components/community/NearbyList.tsx')).toContain('<CommunitySectionHeader active="nearby"');
    expect(read('components/community/RequestsView.tsx')).toContain('<CommunitySectionHeader active="requests"');
    expect(read('components/community/ChatsList.tsx')).toContain('<CommunitySectionHeader active="chats"');
    for (const file of LISTS) {
      const src = read(file);
      expect(src).toMatch(/<h1|<CommunitySectionHeader|<Link|<img|<div/);
    }
  });

  it('sin uppercase, bordes gruesos, radio pill, paleta transitoria ni hex', () => {
    const sources = LISTS.map(read).join('\n');
    expect(sources).not.toMatch(/\buppercase\b/);
    expect(sources).not.toMatch(/brutalist-border/);
    expect(sources).not.toMatch(/\bborder-2\b/);
    expect(sources).not.toMatch(/rounded-full/);
    expect(sources).not.toMatch(/(?:bg|text|border|from|to|via)-(?:positive|caution|negative|negative-soft|cardio|finisher|scrim)\b/);
    expect(sources).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(sources).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('Cerca vacío ofrece ampliar el radio y no pierde el selector', () => {
    const html = renderToStaticMarkup(<NearbyList people={[]} radius={5} />);
    expect(html).toContain('community.emptyNearbyCta');
    expect(html).toContain('/community?radio=25');
    expect(html).toContain('aria-label="community.radiusLabel"');
    expect(html).toContain('/community?edit=1');
    const src = read('components/community/NearbyList.tsx');
    expect(src).not.toContain('requestsLink');
  });

  it('Solicitudes: pestañas accesibles, un aceptar primario por fila y vacío con acción', () => {
    const html = renderToStaticMarkup(
      <RequestsView
        received={[
          { connectionId: 'c1', otherUserId: 'u1', displayName: 'Ana', avatarUrl: null, level: 'beginner', comuna: 'Providencia' },
        ]}
        sent={[]}
      />,
    );
    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('community.accept');
    expect(html).toContain('community.reject');
    expect(html).toContain('min-h-[48px]');
    expect(html).toContain('/community/u1');

    const empty = renderToStaticMarkup(<RequestsView received={[]} sent={[]} />);
    expect(empty).toContain('community.emptyReceived');
    expect(empty).toContain('community.emptyRequestsCta');
    expect(empty).toContain('href="/community"');
  });

  it('Mensajes: vacío con acción a Cerca y filas abren la conversación', () => {
    const empty = renderToStaticMarkup(<ChatsList items={[]} />);
    expect(empty).toContain('community.chatsEmpty');
    expect(empty).toContain('community.emptyChatsCta');
    expect(empty).toContain('href="/community"');

    const html = renderToStaticMarkup(
      <ChatsList
        items={[
          { connectionId: 'c1', otherUserId: 'u1', name: 'Ana', avatarUrl: null, excerpt: 'hola', time: '10:00', unread: 2 },
        ]}
      />,
    );
    expect(html).toContain('/community/chat/c1');
    expect(html).toContain('data-unread="true"');
    expect(html).toContain('>2<');
    expect(html).toContain('truncate');
  });

  it('sesión ausente y error de carga se muestran en español y con acción', () => {
    const pages = PAGES.map(read).join('\n');
    expect(pages).not.toContain('Unauthorized');
    expect(pages).toContain("t('errors.unauthorized')");
    expect(pages).toContain("t('signIn')");
    expect(pages).toContain("t('errors.generic')");
    expect(pages).toContain("t('retry')");
    expect(pages).toMatch(/\/login/);
  });

  it('i18n: claves nuevas simétricas, en español y sentence case', () => {
    const keys = ['sectionLabel', 'sectionNearby', 'sectionRequests', 'sectionChats', 'emptyNearbyCta', 'emptyRequestsCta', 'emptyChatsCta', 'signIn'];
    for (const key of keys) {
      expect(es.community?.[key], `falta es.community.${key}`).toBeTruthy();
      expect(en.community?.[key], `falta en.community.${key}`).toBeTruthy();
    }
    expect(es.community.sectionNearby).toBe('Cerca');
    expect(es.community.sectionRequests).toBe('Solicitudes');
    expect(es.community.sectionChats).toBe('Mensajes');
    expect(es.community.comingSoon).toBe('Próximamente');
    const strip = (o: unknown): string[] =>
      Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
        typeof v === 'string' ? [k] : v && typeof v === 'object' ? strip(v) : [],
      );
    expect(strip(es.community).sort()).toEqual(strip(en.community).sort());
  });
});
