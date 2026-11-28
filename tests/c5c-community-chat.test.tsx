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
  sendMessage: vi.fn(async () => ({ success: true })),
  markRead: vi.fn(async () => ({ success: true })),
  listMessages: vi.fn(async () => ({ success: true, messages: [] })),
}));

vi.mock('@/app/[locale]/(app)/community/actions', () => ({
  blockCommunityUser: vi.fn(async () => ({ success: true })),
  reportCommunityUser: vi.fn(async () => ({ success: true })),
}));

import ChatRoom from '../components/community/ChatRoom';
import ChatHeader from '../components/community/ChatHeader';
import ChatMessages from '../components/community/ChatMessages';
import ChatComposer from '../components/community/ChatComposer';
import { withDays } from '../lib/community/chat';
import type { CommunityMessage } from '../lib/community/types';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const es = JSON.parse(read('messages/es.json'));
const en = JSON.parse(read('messages/en.json'));

const accent = (html: string) =>
  (html.replace(/hover:bg-accent\/90/g, '').match(/\bbg-accent\b/g) ?? []).length;

const ME = '11111111-1111-1111-1111-111111111111';
const OTHER = '22222222-2222-2222-2222-222222222222';

function msg(id: string, sender: string, body: string, at: string): CommunityMessage {
  return { id, connection_id: 'c1', sender_id: sender, body, created_at: at, read_at: null };
}

const MESSAGES = [
  msg('m1', OTHER, 'hola', '2026-01-05T18:00:00.000Z'),
  msg('m2', ME, 'qué tal', '2026-01-06T12:00:00.000Z'),
];

describe('c5c — chat 1:1', () => {
  it('compositor: etiqueta visible, campo de token y un solo CTA de acento', () => {
    const html = renderToStaticMarkup(
      <ChatComposer
        draft=""
        sendable
        onChange={vi.fn()}
        onKeyDown={vi.fn()}
        onSend={vi.fn()}
      />,
    );
    expect(html).toContain('for="chat-message"');
    expect(html).toContain('id="chat-message"');
    expect(html).toContain('community.messageLabel');
    expect(html).toContain('community.messagePlaceholder');
    expect(html).toContain('border-input');
    expect(html).toContain('bg-surface-900');
    expect(html).toContain('focus-visible:ring-2');
    expect(html).toContain('min-h-[56px]');
    expect(html).toContain('text-on-primary');
    expect(accent(html)).toBe(1);
  });

  it('burbujas: superficie por token, radio único y remitente también en texto', () => {
    const html = renderToStaticMarkup(
      <ChatMessages
        rows={withDays(MESSAGES, 'es')}
        myId={ME}
        onLoadOlder={vi.fn()}
        loadingOlder={false}
        onRetry={vi.fn()}
      />,
    );
    expect(html).toContain('data-own="true"');
    expect(html).toContain('data-own="false"');
    expect(html).toContain('bg-surface-700');
    expect(html).toContain('border-outline-variant');
    expect(html).toContain('rounded');
    expect(html).toContain('sr-only');
    expect(html).toContain('community.messageFromYou');
    expect(html).toContain('community.messageFromOther');
    expect(html).not.toContain('text-surface-900');
    expect(html).not.toContain('border-2');
    expect(html).toContain('min-h-[48px]');
  });

  it('cabecera: menú en disclosure con nombre accesible, sin segundo CTA de acento', () => {
    const html = renderToStaticMarkup(
      <ChatHeader otherUserId={OTHER} name="Ana" avatarUrl={null} disabled={false} />,
    );
    expect(html).toContain('<details');
    expect(html).toContain('community.menu');
    expect(html).toContain('aria-label="community.chatActions"');
    expect(html).toContain('community.block');
    expect(html).toContain('community.report');
    expect(html).toContain('min-h-[48px]');
    expect(html).toContain('border-input');
    expect(accent(html)).toBe(0);
  });

  it('cabecera: errores localizados, éxito con role status y confirmación agrupada', () => {
    const src = read('components/community/ChatHeader.tsx');
    expect(src).toContain('communityErrorKey');
    expect(src).not.toContain('setError(res.error)');
    expect(src).toContain('role="status"');
    expect(src).toContain('role="alert"');
    expect(src).toContain('text-success');
    expect(src).toMatch(/role="group"/);
    expect(src).toMatch(/aria-label=\{t\('blockConfirm'/);
    expect(src).toMatch(/aria-label=\{t\('reportTitle'\)\}/);
    expect(src).toContain('htmlFor="chat-report"');
    expect(src).toContain('border-input');
    expect(src).not.toMatch(/\buppercase\b/);
  });

  it('hilo no disponible: aviso accesible, superficie de tarjeta y envío deshabilitado', () => {
    const html = renderToStaticMarkup(
      <ChatRoom
        connectionId="c1"
        myId={ME}
        otherUserId={OTHER}
        otherName="Ana"
        otherAvatarUrl={null}
        initialMessages={[]}
        canSend={false}
      />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain('community.chatUnavailable');
    expect(html).toContain('bg-surface-800');
    expect(html).toContain('border-outline-variant');
    expect(html).not.toContain('brutalist-border');
    expect(html).toContain('disabled');
  });

  it('hilo: error también con role alert y comportamiento existente intacto', () => {
    const src = read('components/community/ChatRoom.tsx');
    expect(src).toContain('role="alert"');
    expect(src).toContain('mx-auto');
    expect(src).toContain('useChatRealtime');
    expect(src).toContain('withDays');
    expect(src).toContain('MESSAGE_MAX');
    expect(src).toContain('sendMessage');
    expect(src).toContain('listMessages');
    expect(src).toContain('communityErrorKey');
    expect(src).toContain('pointer: fine');
    expect(src).toContain('Enter');
    expect(src).not.toContain('dangerouslySetInnerHTML');
  });

  it('página del hilo: no disponible con alerta y volver táctil con foco visible', () => {
    const src = read('app/[locale]/(app)/community/chat/[connectionId]/page.tsx');
    expect(src).not.toContain('brutalist-border');
    expect(src).toMatch(/role="alert"/);
    expect(src).toContain('chatUnavailable');
    expect(src).toContain('min-h-[48px]');
    expect(src).toContain('focus-visible:ring-2');
  });

  it('sin uppercase, bordes brutales, pill, paleta transitoria, hex ni emoji', () => {
    const sources = [
      'components/community/ChatRoom.tsx',
      'components/community/ChatHeader.tsx',
      'components/community/ChatMessages.tsx',
      'components/community/ChatComposer.tsx',
      'app/[locale]/(app)/community/chat/[connectionId]/page.tsx',
    ]
      .map(read)
      .join('\n');
    expect(sources).not.toMatch(/\buppercase\b/);
    expect(sources).not.toMatch(/brutalist-border|brutalist-input/);
    expect(sources).not.toMatch(/\bborder-2\b/);
    expect(sources).not.toMatch(/rounded-full/);
    expect(sources).not.toMatch(/(?:bg|text|border|from|to|via)-(?:positive|caution|negative|negative-soft|cardio|finisher|scrim|surface-900 text)/);
    expect(sources).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(sources).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('i18n: claves nuevas simétricas, en español y sentence case', () => {
    for (const key of ['messageLabel', 'chatActions', 'messageFromYou', 'messageFromOther']) {
      expect(es.community?.[key], `falta es.community.${key}`).toBeTruthy();
      expect(en.community?.[key], `falta en.community.${key}`).toBeTruthy();
    }
    expect(es.community.messageLabel).toBe('Mensaje');
    expect(es.community.chatActions).toBe('Acciones de la conversación');
    expect(es.community.messageFromYou).toBe('Mensaje tuyo');
    expect(es.community.messageFromOther).toBe('Mensaje recibido');
    for (const key of ['messageLabel', 'chatActions', 'messageFromYou', 'messageFromOther']) {
      expect(es.community[key]).not.toMatch(/\b(message|actions|your|received)\b/i);
    }
    const strip = (o: unknown): string[] =>
      Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
        typeof v === 'string' ? [k] : v && typeof v === 'object' ? strip(v) : [],
      );
    expect(strip(es.community).sort()).toEqual(strip(en.community).sort());
  });
});
