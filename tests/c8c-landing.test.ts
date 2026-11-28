import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const page = read('app/[locale]/page.tsx');
const es = JSON.parse(read('messages/es.json'));
const en = JSON.parse(read('messages/en.json'));

function value(dict: Record<string, unknown>, key: string): unknown {
  return key.split('.').reduce<unknown>((acc, part) => (acc as Record<string, unknown> | undefined)?.[part], dict);
}

describe('c8c — landing manifiesto', () => {
  it('sigue siendo Server Component y conserva el redirect de sesión (riesgo PWA)', () => {
    expect(page).not.toContain("'use client'");
    expect(page).not.toContain('"use client"');
    expect(page).toContain('getUser()');
    expect(page).toContain('redirect(');
    expect(page).toContain("getFlag('landing_page')");
  });

  it('sin rama legacy ni flag landing_auth_v2', () => {
    expect(page).not.toContain('landing_auth_v2');
    expect(page).not.toContain('landing_hero_mobile_bar');
    expect(page).not.toContain('TopAppBar');
    expect(page).not.toContain('brutalist-border');
    expect(page).not.toContain('vignette');
    expect(page).not.toContain('scanline');
    expect(page).not.toContain('primary-container');
    expect(page).not.toContain('text-outline');
  });

  it('elimina stats, bento, CTA strip y footer social', () => {
    expect(page).not.toMatch(/members|comfort|availability|statsProgress/);
    expect(page).not.toMatch(/anywhereTitle|brutalWorkouts|noExcuses|readyTitle|joinClub|footerDesc/);
    expect(page).not.toContain('href="#"');
  });

  it('un solo CTA primario bg-accent y secundario no-acento', () => {
    expect(page.match(/bg-accent/g) ?? []).toHaveLength(1);
    expect(page).toContain('href="/signup"');
    expect(page).toContain('href="/login"');
    expect(page).not.toMatch(/href="\/login"[^>]*accent/);
  });

  it('columna centrada max-w-[1020px] con margen móvil y sin anchos fijos mayores', () => {
    expect(page).toContain('max-w-[1020px]');
    expect(page).toContain('px-margin-mobile');
    for (const m of page.matchAll(/max-w-\[(\d+)px\]/g)) {
      expect(Number(m[1])).toBeLessThanOrEqual(1020);
    }
  });

  it('manifiesto completo en divulgación progresiva details/summary', () => {
    expect(page).toContain('<details');
    expect(page).toContain('<summary');
    expect(page).toContain("t('manifestoTitle')");
    expect(page).toContain("t('manifesto')");
  });

  it('cero uppercase, cero emoji, cero colores duros y un solo radio', () => {
    expect(page).not.toContain('uppercase');
    expect(page).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    expect(page).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(page).not.toMatch(/\b(?:bg|text|border)-(?:red|green|blue|white|black|gray|neutral|slate|zinc)-\d/);
    expect(page).not.toMatch(/rounded-(?:sm|md|lg|xl|2xl|3xl|full|none)\b/);
  });

  it('áreas táctiles: CTA primario 56, secundario y summary >=48', () => {
    expect(page).toContain('min-h-[56px]');
    expect((page.match(/min-h-\[48px\]/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });

  it('un único h1 y wordmark conservado', () => {
    expect((page.match(/<h1/g) ?? []).length).toBe(1);
    expect(page).toContain('NO GYM CLUB');
  });

  it('textos nuevos simétricos y no vacíos en ES/EN', () => {
    for (const key of [
      'landing.valueProp',
      'landing.ctaStart',
      'landing.ctaLogin',
      'landing.manifestoTitle',
      'landing.manifestoShort',
    ]) {
      expect(value(es, key), `falta ${key} en es`).toBeTruthy();
      expect(value(en, key), `falta ${key} en en`).toBeTruthy();
    }
    expect(value(es, 'landing.valueProp')).not.toBe(value(en, 'landing.valueProp'));
    expect(value(es, 'landing.ctaStart')).not.toBe(value(en, 'landing.ctaStart'));
  });
});
