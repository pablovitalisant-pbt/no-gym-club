import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

const root = resolve(__dirname, '..');

describe('c11 Senal 3 — maxDuration en rutas LLM', () => {
  it('generate-phase declara maxDuration = 300', () => {
    const raw = readFileSync(resolve(root, 'app/api/generate-phase/route.ts'), 'utf-8');
    expect(raw).toMatch(/export const maxDuration\s*=\s*300\s*;/);
  });

  it('generate-session declara maxDuration = 300', () => {
    const raw = readFileSync(resolve(root, 'app/api/generate-session/route.ts'), 'utf-8');
    expect(raw).toMatch(/export const maxDuration\s*=\s*300\s*;/);
  });
});

describe('c11 Senal 3 — flags default seguro', () => {
  let dir: string;
  let missingPath: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'ngc-c11-flags-'));
    missingPath = join(dir, 'no-existe.json');
  });

  afterEach(() => {
    delete process.env.FEATURE_FLAGS_PATH;
    rmSync(dir, { recursive: true, force: true });
  });

  it('archivo ausente: devuelve false sin lanzar', async () => {
    process.env.FEATURE_FLAGS_PATH = missingPath;
    const { getFlag } = await import('@/lib/flags');
    expect(() => getFlag('landing_page')).not.toThrow();
    expect(getFlag('landing_page')).toBe(false);
  });

  it('JSON invalido: devuelve false sin lanzar', async () => {
    const bad = join(dir, 'bad.json');
    writeFileSync(bad, '{ esto no es json');
    process.env.FEATURE_FLAGS_PATH = bad;
    const { getFlag } = await import('@/lib/flags');
    expect(getFlag('landing_page')).toBe(false);
  });
});

describe('c11 Senal 3 — next.config incluye feature-flags.json', () => {
  it('outputFileTracingIncludes cubre /config/feature-flags.json en todas las rutas', () => {
    const raw = readFileSync(resolve(root, 'next.config.mjs'), 'utf-8');
    expect(raw).toContain('outputFileTracingIncludes');
    expect(raw).toContain('config/feature-flags.json');
    expect(raw).toContain('/**/*');
  });
});

describe('c11 Senal 3 — (app)/layout redirige sin user', () => {
  it('tras getUser() redirige al login del locale', () => {
    const raw = readFileSync(
      resolve(root, 'app/[locale]/(app)/layout.tsx'),
      'utf-8',
    );
    expect(raw).toContain("from 'next/navigation'");
    expect(raw).toMatch(/if\s*\(!user\)\s*{?\s*redirect\(/);
    expect(raw).toContain('/login');
    expect(raw).toContain('locale');
  });
});

describe('c11 Senal 3 — generate-session sin volcado de payload', () => {
  it('no loguea fragmentos de la respuesta cruda del modelo', () => {
    const raw = readFileSync(resolve(root, 'app/api/generate-session/route.ts'), 'utf-8');
    expect(raw).not.toContain('first 500 chars');
    expect(raw).not.toContain('accumulated.slice(0, 500)');
    expect(raw).not.toContain('rawResponse.slice(0, 500)');
  });
});
