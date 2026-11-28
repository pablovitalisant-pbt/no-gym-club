import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── MEDIO 7: saveTestResults idempotente ───
const h = vi.hoisted(() => ({
  user: { id: 'user-1' } as { id: string } | null,
  recent: null as { id: string } | null,
  inserts: [] as Record<string, unknown>[],
  insertError: null as { message: string } | null,
  profileError: null as { message: string } | null,
  recentFilters: [] as [string, unknown][],
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: h.user }, error: null }) },
    from: (table: string) => {
      if (table === 'assessment_results') {
        const selectChain: Record<string, unknown> = {
          select: () => selectChain,
          eq: (k: string, v: unknown) => {
            h.recentFilters.push([k, v]);
            return selectChain;
          },
          gte: (k: string, v: unknown) => {
            h.recentFilters.push([k, v]);
            return selectChain;
          },
          order: () => selectChain,
          limit: () => selectChain,
          maybeSingle: () => Promise.resolve({ data: h.recent, error: null }),
        };
        return {
          select: () => selectChain,
          insert: (row: Record<string, unknown>) => {
            h.inserts.push(row);
            return Promise.resolve({ error: h.insertError });
          },
        };
      }
      // profiles
      return {
        update: () => ({
          eq: () => Promise.resolve({ error: h.profileError }),
        }),
      };
    },
  }),
}));

import { saveTestResults } from '@/app/[locale]/(app)/assessment/test/actions';

const payload = {
  max_pushups: 10,
  max_pullups: 3,
  max_squats: 20,
  max_dips: 5,
  plank_seconds: 40,
};

beforeEach(() => {
  h.user = { id: 'user-1' };
  h.recent = null;
  h.inserts = [];
  h.insertError = null;
  h.profileError = null;
  h.recentFilters = [];
});

describe('MEDIO 7 — saveTestResults sin estado ambiguo', () => {
  it('un doble envío reciente no crea una segunda fila', async () => {
    h.recent = { id: 'row-reciente' };
    const res = await saveTestResults(payload);
    expect(res.success).toBe(true);
    expect(h.inserts).toHaveLength(0);
  });

  it('sin fila reciente sí inserta', async () => {
    const res = await saveTestResults(payload);
    expect(res.success).toBe(true);
    expect(h.inserts).toHaveLength(1);
    expect(h.inserts[0].user_id).toBe('user-1');
  });

  it('si falla el update de profiles devuelve error claro y el reintento no duplica', async () => {
    h.profileError = { message: 'db down' };
    const first = await saveTestResults(payload);
    expect(first.success).toBe(false);
    expect(first.error).toBeTruthy();

    // El insert ya quedó; el reintento lo encuentra como reciente.
    h.recent = { id: 'row-1' };
    h.profileError = null;
    const retry = await saveTestResults(payload);
    expect(retry.success).toBe(true);
    expect(h.inserts).toHaveLength(1);
  });
});
