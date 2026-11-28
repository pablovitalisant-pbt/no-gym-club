import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => `community.${key}`,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/app/[locale]/(app)/community/actions', () => ({
  saveCommunityProfile: vi.fn(async () => ({ success: true })),
  deactivateCommunityProfile: vi.fn(async () => ({ success: true })),
}));

import CommunityOptIn from '../components/community/CommunityOptIn';
import LocationButton from '../components/community/LocationButton';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const es = JSON.parse(read('messages/es.json'));
const en = JSON.parse(read('messages/en.json'));

const OPT_IN = 'components/community/CommunityOptIn.tsx';
const LOCATION = 'components/community/LocationButton.tsx';

const profile = {
  is_public: true,
  comuna: 'Providencia',
  bio: null,
  show_photo: true,
  show_level: true,
  show_goal: false,
  geo_lat: null,
  geo_lng: null,
};

const accentButtons = (html: string) => (html.replace(/hover:bg-accent\/90/g, '').match(/\bbg-accent\b/g) ?? []).length;

describe('c5d — activar y editar perfil público', () => {
  it('invitación: consentimiento visible, campos etiquetados y un solo CTA primario', () => {
    const html = renderToStaticMarkup(<CommunityOptIn initial={null} isPublic={false} />);
    expect(html).toContain('community.inviteTitle');
    expect(html).not.toContain('community.editTitle');
    expect(html).toContain('community.consent');
    expect(html).toContain('community.comunaLabel');
    expect(html).toContain('community.bioLabel');
    expect(html).toContain('community.visibilityTitle');
    expect(html).toContain('community.activate');
    expect(html).not.toContain('community.save');
    expect(html).toContain('for="community-comuna"');
    expect(html).toContain('for="community-bio"');
    expect(html).toContain('id="community-comuna"');
    expect(html).toContain('id="community-bio"');
    expect(html).toContain('<fieldset');
    expect(html).toContain('<legend');
    expect(accentButtons(html)).toBe(1);
  });

  it('edición: guarda cambios y deja desactivar en segundo plano, sin volver a pedir consentimiento', () => {
    const html = renderToStaticMarkup(<CommunityOptIn initial={profile} isPublic />);
    expect(html).toContain('community.editTitle');
    expect(html).toContain('community.save');
    expect(html).not.toContain('community.activate');
    expect(html).toContain('community.deactivate');
    expect(html).not.toContain('community.consent');
    expect(accentButtons(html)).toBe(1);
  });

  it('áreas táctiles de al menos 48 px en campos, consentimiento y visibilidad', () => {
    const html = renderToStaticMarkup(<CommunityOptIn initial={null} isPublic={false} />);
    expect((html.match(/min-h-\[48px\]/g) ?? []).length).toBeGreaterThanOrEqual(6);
    const src = read(OPT_IN);
    expect(src).toContain('min-h-[48px]');
    expect(src).not.toMatch(/\btext-sm\b/);
    expect(src).not.toMatch(/\bp-4\b/);
  });

  it('errores en español con rol de alerta y sin filtrar códigos crudos', () => {
    const src = read(OPT_IN);
    expect(src).toContain('role="alert"');
    expect(src).toContain("t('errors.generic')");
    expect(src).not.toContain(': code');
    expect(src).not.toContain('translateError(res.error ?? \'\')');
  });

  it('ubicación: estado anunciado, token success y botón secundario de token', () => {
    const html = renderToStaticMarkup(<LocationButton onLocated={() => {}} />);
    expect(html).toContain('community.useLocation');
    const src = read(LOCATION);
    expect(src).toContain('geolocation');
    expect(src).toContain('role="status"');
    expect(src).toContain('text-success');
    expect(src).toContain('border-input');
    expect(src).toContain('hover:bg-surface-700');
    expect(src).not.toContain('text-positive');
    expect(src).not.toMatch(/\bfont-label-sm\b/);
  });

  it('sin uppercase, brutalist, paleta transitoria, hex, emoji ni confirm nativo', () => {
    const sources = read(OPT_IN) + '\n' + read(LOCATION);
    expect(sources).not.toMatch(/\buppercase\b/);
    expect(sources).not.toMatch(/brutalist-/);
    expect(sources).not.toMatch(/\bfont-label-sm\b/);
    expect(sources).not.toMatch(/(?:bg|text|border|from|to|via)-(?:text-primary|text-muted|positive|caution|negative|negative-soft|cardio|finisher|scrim)\b/);
    expect(sources).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(sources).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    expect(sources).not.toContain('window.confirm');
    expect(sources).toContain('saveCommunityProfile');
  });

  it('conserva el consentimiento obligatorio y los límites de comuna y descripción', () => {
    const src = read(OPT_IN);
    expect(src).toContain('maxLength={BIO_MAX}');
    expect(src).toContain('{bio.length}/{BIO_MAX}');
    expect(src).toContain('!isPublic && !consent');
  });

  it('i18n: clave de guardado simétrica, en español y sentence case', () => {
    expect(es.community?.save).toBe('Guardar cambios');
    expect(en.community?.save).toBe('Save changes');
    for (const key of ['save', 'inviteTitle', 'editTitle', 'consent', 'comunaLabel', 'bioLabel', 'visibilityTitle', 'activate', 'deactivate', 'locationOk', 'locationDenied']) {
      expect(es.community?.[key], `falta es.community.${key}`).toBeTruthy();
      expect(en.community?.[key], `falta en.community.${key}`).toBeTruthy();
    }
    const strip = (o: unknown): string[] =>
      Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
        typeof v === 'string' ? [k] : v && typeof v === 'object' ? strip(v) : [],
      );
    expect(strip(es.community).sort()).toEqual(strip(en.community).sort());
  });
});
