import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');

type Json = Record<string, unknown>;

function flatten(obj: Json, prefix = ''): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      out.push(...flatten(value as Json, path));
    } else {
      out.push(path);
    }
  }
  return out;
}

describe('c14 — paridad i18n anidada (hallazgo 9)', () => {
  it('todas las rutas completas de claves coinciden entre es.json y en.json', () => {
    const es = JSON.parse(readFileSync(resolve(root, 'messages/es.json'), 'utf-8')) as Json;
    const en = JSON.parse(readFileSync(resolve(root, 'messages/en.json'), 'utf-8')) as Json;
    const esKeys = new Set(flatten(es));
    const enKeys = new Set(flatten(en));
    const onlyEs = [...esKeys].filter((k) => !enKeys.has(k)).sort();
    const onlyEn = [...enKeys].filter((k) => !esKeys.has(k)).sort();
    expect(onlyEs, `faltan en en.json: ${onlyEs.join(', ')}`).toEqual([]);
    expect(onlyEn, `faltan en es.json: ${onlyEn.join(', ')}`).toEqual([]);
  });
});

describe('c14 — cabeceras de seguridad (hallazgo 10)', () => {
  const raw = readFileSync(resolve(root, 'next.config.mjs'), 'utf-8');

  it('declara las cabeceras base', () => {
    expect(raw).toContain('X-Content-Type-Options');
    expect(raw).toContain('nosniff');
    expect(raw).toContain('X-Frame-Options');
    expect(raw).toContain('DENY');
    expect(raw).toContain('Referrer-Policy');
    expect(raw).toContain('strict-origin-when-cross-origin');
    expect(raw).toContain('Permissions-Policy');
    expect(raw).toContain('Strict-Transport-Security');
  });

  it('permite geolocalizacion solo para self; camara y microfono bloqueados', () => {
    expect(raw).toMatch(/geolocation=\(self\)/);
    expect(raw).toMatch(/camera=\(\)/);
    expect(raw).toMatch(/microphone=\(\)/);
  });

  it('no introduce CSP (pendiente por QA visual) y conserva el tracing de flags', () => {
    expect(raw).not.toContain('Content-Security-Policy');
    expect(raw).toContain('outputFileTracingIncludes');
    expect(raw).toContain('config/feature-flags.json');
  });
});

describe('c14 — sin error.message crudo al cliente (hallazgo 13)', () => {
  const files = [
    'app/api/generate-phase/route.ts',
    'app/api/generate-session/route.ts',
    'app/[locale]/(app)/assessment/actions.ts',
    'app/[locale]/(app)/assessment/test/actions.ts',
    'app/[locale]/(app)/community/actions.ts',
    'app/[locale]/(app)/community/connections-actions.ts',
    'app/[locale]/(app)/dashboard/plan-actions.ts',
    'app/[locale]/(app)/settings/actions.ts',
    'app/[locale]/(session)/session/[id]/actions.ts',
    'components/session/actions.ts',
  ];

  for (const file of files) {
    it(`${file} no filtra mensajes internos`, () => {
      const src = readFileSync(resolve(root, file), 'utf-8');
      expect(src).not.toMatch(/\.message\b/);
    });
  }
});
