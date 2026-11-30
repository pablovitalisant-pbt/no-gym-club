import { describe, it, expect, vi } from 'vitest';
import {
  runReembed,
  applyNvidiaApiKey,
  type ExerciseRow,
  type ReembedDeps,
} from '@/scripts/reembed-exercises';
import { getEmbedding } from '@/lib/nvidia/client';

const DIM = 1024;

const ROWS: ExerciseRow[] = [
  { id: '1', slug: 'push-up', name_en: 'Push-Up', category: 'strength', muscle_groups: ['chest'] },
  { id: '2', slug: 'inverted-row', name_en: 'Inverted Row', category: 'strength', muscle_groups: ['back'] },
  { id: '3', slug: 'squat-to-overhead-reach', name_en: 'Squat to Overhead Reach', category: 'mobility', muscle_groups: ['legs'] },
  { id: '4', slug: 'other', name_en: 'Other Move', category: 'core', muscle_groups: [] },
];

type Call = { url: string; init?: RequestInit };

function makeDeps(overrides: Partial<ReembedDeps> = {}) {
  const calls: Call[] = [];
  const fetchFn = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    const method = init?.method ?? 'GET';
    if (method === 'GET') {
      return {
        ok: true,
        status: 200,
        json: async () => ROWS,
        text: async () => '',
      } as unknown as Response;
    }
    return { ok: true, status: 204, text: async () => '' } as unknown as Response;
  });
  const patches = () => calls.filter((c) => c.init?.method === 'PATCH');
  const deps: ReembedDeps = {
    fetchFn: fetchFn as unknown as typeof fetch,
    getEmbedding: vi.fn(async () => new Array(DIM).fill(0.1)),
    buildText: (ex) => `${ex.name_en} — ${ex.category} — works ${(ex.muscle_groups ?? []).join(', ')}`,
    dimensions: DIM,
    sleep: async () => {},
    log: () => {},
    ...overrides,
  };
  return { deps, calls, patches };
}

const BASE = { supabaseUrl: 'https://sb.test', serviceKey: 'k' };

describe('c16 — scripts/reembed-exercises.ts', () => {
  it('dry-run no llama a getEmbedding ni escribe', async () => {
    const { deps, patches } = makeDeps();
    const res = await runReembed({ ...BASE, apply: false, from: 1 }, deps);

    expect(res.exitCode).toBe(0);
    expect(res.total).toBe(4);
    expect(deps.getEmbedding).not.toHaveBeenCalled();
    expect(patches()).toHaveLength(0);
  });

  it('dry-run muestra el texto de los 3 ejemplos pedidos', async () => {
    const lines: string[] = [];
    const { deps } = makeDeps({ log: (m) => lines.push(m) });
    await runReembed({ ...BASE, apply: false, from: 1 }, deps);

    const out = lines.join('\n');
    expect(out).toContain('Push-Up — strength — works chest');
    expect(out).toContain('Inverted Row — strength — works back');
    expect(out).toContain('Squat to Overhead Reach — mobility — works legs');
  });

  it('apply updatea SOLO la columna embedding, por id', async () => {
    const { deps, patches } = makeDeps();
    const res = await runReembed({ ...BASE, apply: true, from: 1 }, deps);

    expect(res.exitCode).toBe(0);
    expect(res.embedded).toBe(4);
    const ps = patches();
    expect(ps).toHaveLength(4);
    for (const p of ps) {
      expect(p.url).toMatch(/\/rest\/v1\/exercises\?id=eq\./);
      const body = JSON.parse(String(p.init?.body)) as Record<string, unknown>;
      expect(Object.keys(body)).toEqual(['embedding']);
      expect(Array.isArray(body.embedding)).toBe(true);
    }
  });

  it('una fila fallida no se escribe y exitCode != 0', async () => {
    const getEmbedding = vi.fn(async (text: string) => {
      if (text.includes('Inverted Row')) throw new Error('NVIDIA 500');
      return new Array(DIM).fill(0.2);
    });
    const { deps, patches } = makeDeps({ getEmbedding });
    const res = await runReembed({ ...BASE, apply: true, from: 1 }, deps);

    expect(res.exitCode).not.toBe(0);
    expect(res.failures.map((f) => f.id)).toContain('2');
    expect(patches().some((p) => p.url.includes('id=eq.2'))).toBe(false);
    expect(patches()).toHaveLength(3);
  });

  it('rechaza dimension incorrecta y no escribe', async () => {
    const { deps, patches } = makeDeps({
      getEmbedding: vi.fn(async () => new Array(512).fill(0.1)),
    });
    const res = await runReembed({ ...BASE, apply: true, from: 1 }, deps);

    expect(res.exitCode).not.toBe(0);
    expect(res.embedded).toBe(0);
    expect(res.failures).toHaveLength(4);
    expect(patches()).toHaveLength(0);
  });

  it('--from reanuda: salta las primeras N-1 filas', async () => {
    const { deps, patches } = makeDeps();
    const res = await runReembed({ ...BASE, apply: true, from: 3 }, deps);

    expect(res.exitCode).toBe(0);
    expect(res.embedded).toBe(2);
    expect(patches().map((p) => p.url)).toEqual([
      'https://sb.test/rest/v1/exercises?id=eq.3',
      'https://sb.test/rest/v1/exercises?id=eq.4',
    ]);
  });
});

describe('c16b — key de NVIDIA desde .env.local', () => {
  it('applyNvidiaApiKey asigna process.env y getEmbedding la manda sin "undefined"', async () => {
    const prev = process.env.NVIDIA_API_KEY;
    applyNvidiaApiKey({ NVIDIA_API_KEY: '  nvapi-abc123  ' });
    expect(process.env.NVIDIA_API_KEY).toBe('nvapi-abc123');

    const fetchSpy = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [{ embedding: new Array(DIM).fill(0.1) }] }), {
          status: 200,
        }),
    );
    vi.stubGlobal('fetch', fetchSpy);
    try {
      await getEmbedding('hola');
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const init = (fetchSpy.mock.calls[0] as unknown[])[1] as RequestInit;
      const auth = (init.headers as Record<string, string>).Authorization;
      expect(auth).toBe('Bearer nvapi-abc123');
      expect(auth).not.toContain('undefined');
    } finally {
      vi.unstubAllGlobals();
      process.env.NVIDIA_API_KEY = prev;
    }
  });

  it('applyNvidiaApiKey falla con mensaje claro si la key falta', () => {
    expect(() => applyNvidiaApiKey({ NVIDIA_API_KEY: '   ' })).toThrow(/NVIDIA_API_KEY/);
  });

  it('un 401 de NVIDIA detiene el lote tras el primer fallo: sin más llamadas ni escrituras', async () => {
    const getEmbedding = vi.fn(async () => {
      throw new Error('NVIDIA API error: 401 — Invalid JWT serialization');
    });
    const logs: string[] = [];
    const { deps, patches } = makeDeps({ getEmbedding, log: (m) => logs.push(m) });

    const res = await runReembed({ ...BASE, apply: true, from: 1 }, deps);

    expect(getEmbedding).toHaveBeenCalledTimes(1);
    expect(patches()).toHaveLength(0);
    expect(res.exitCode).toBe(1);
    expect(logs.join('\n')).toContain('Autenticacion NVIDIA rechazada');
  });
});
