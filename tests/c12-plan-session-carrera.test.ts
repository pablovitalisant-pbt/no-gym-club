import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── MEDIO 8: startPlanSession tolera 23505 ───
const h = vi.hoisted(() => ({
  user: { id: 'user-1' } as { id: string } | null,
  plan: null as Record<string, unknown> | null,
  firstRead: null as { id: string } | null,
  reread: null as { id: string } | null,
  reads: 0,
  insertError: null as { message: string; code?: string } | null,
  inserts: 0,
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: h.user }, error: null }) },
    from: (table: string) => {
      if (table === 'training_plans') {
        const chain: Record<string, unknown> = {
          select: () => chain,
          eq: () => chain,
          maybeSingle: () => Promise.resolve({ data: h.plan, error: null }),
        };
        return chain;
      }
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: () => chain,
        is: () => chain,
        maybeSingle: () => {
          h.reads += 1;
          const data = h.reads === 1 ? h.firstRead : h.reread;
          return Promise.resolve({ data, error: null });
        },
        insert: () => {
          h.inserts += 1;
          return {
            select: () => ({
              single: () =>
                Promise.resolve({
                  data: h.insertError ? null : { id: 'nueva' },
                  error: h.insertError,
                }),
            }),
          };
        },
      };
      return chain;
    },
  }),
}));

import { startPlanSession } from '@/app/[locale]/(app)/dashboard/plan-actions';

beforeEach(() => {
  h.user = { id: 'user-1' };
  h.plan = {
    current_day_index: 0,
    completed_day_indexes: [],
    plan_data: {
      phases: [
        {
          week_template: Array.from({ length: 7 }, () => ({
            type: 'rest',
            label_es: 'x',
            label_en: 'x',
            session: { title: 'x', blocks: [] },
          })),
        },
      ],
    },
  };
  h.firstRead = null;
  h.reread = null;
  h.reads = 0;
  h.insertError = null;
  h.inserts = 0;
});

describe('MEDIO 8 — startPlanSession ante carrera', () => {
  it('si el insert choca con el índice único (23505) relee y devuelve la sesión abierta', async () => {
    h.insertError = { message: 'duplicate key', code: '23505' };
    h.firstRead = null;
    h.reread = { id: 'existente' };

    const res = await startPlanSession('plan-1', 0);
    expect(res.success).toBe(true);
    expect(res.sessionId).toBe('existente');
  });

  it('sin índice aplicado funciona igual: reusa la sesión abierta', async () => {
    h.firstRead = { id: 'abierta' };
    const res = await startPlanSession('plan-1', 0);
    expect(res.success).toBe(true);
    expect(res.sessionId).toBe('abierta');
    expect(h.inserts).toBe(0);
  });
});
