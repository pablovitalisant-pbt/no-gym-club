import { describe, it, expect } from 'vitest';
import {
  runApply,
  type ApplyOptions,
  type ExerciseRow,
  type ProposalFile,
  type ProposalEntry,
  type Db,
} from '@/scripts/exercise-muscles/apply';

const row = (
  slug: string,
  muscle_groups: string[],
  secondary_muscles: string[],
): ExerciseRow => ({ slug, name_en: slug, muscle_groups, secondary_muscles });

const entry = (
  confidence: ProposalEntry['confidence'],
  primary: string[],
  secondary: string[],
): ProposalEntry => ({
  current: { primary: ['triceps'], secondary: [] },
  proposed: { primary, secondary },
  confidence,
  reason: 'test',
});

function makeProposal(): ProposalFile {
  return {
    generatedAt: '2026-11-30T00:00:00.000Z',
    counts: { alta: 1, media: 1, baja: 1 },
    exercises: {
      'push-up': entry('alta', ['chest'], ['triceps']),
      'inverted-row': entry('media', ['lats'], ['biceps']),
      plank: entry('baja', ['core'], []),
    },
  };
}

function makeDb(calls: string[]): Db {
  const rows = [
    row('push-up', ['triceps'], []),
    row('inverted-row', ['biceps'], []),
    row('plank', ['core'], []),
  ];
  return {
    async selectAll() {
      return rows;
    },
    async update(slug, patch) {
      calls.push(`update:${slug}:${JSON.stringify(patch)}`);
    },
  };
}

function makeOptions(calls: string[], overrides: Partial<ApplyOptions> = {}): ApplyOptions {
  return {
    proposal: makeProposal(),
    db: makeDb(calls),
    backupPath: 'data/exercise-muscles.backup.json',
    apply: false,
    confirm: undefined,
    writeFile: (path) => calls.push(`write:${path}`),
    log: () => {},
    ...overrides,
  };
}

describe('c15 apply — dry-run por defecto', () => {
  it('sin --apply no actualiza la base', async () => {
    const calls: string[] = [];
    const result = await runApply(makeOptions(calls));
    expect(calls.filter((c) => c.startsWith('update:'))).toHaveLength(0);
    expect(result.applied).toBe(0);
  });

  it('escribe el backup completo antes de cualquier cambio', async () => {
    const calls: string[] = [];
    await runApply(makeOptions(calls));
    expect(calls).toContain('write:data/exercise-muscles.backup.json');
  });
});

describe('c15 apply — exige doble confirmacion', () => {
  it('--apply sin CONFIRMA_APLICAR_MUSCULOS=si no escribe nada', async () => {
    const calls: string[] = [];
    const result = await runApply(makeOptions(calls, { apply: true }));
    expect(result.refused).toBeTruthy();
    expect(calls.filter((c) => c.startsWith('update:'))).toHaveLength(0);
    expect(calls).toHaveLength(0);
  });

  it('--apply con confirmacion solo actualiza alta y media, no baja', async () => {
    const calls: string[] = [];
    const result = await runApply(makeOptions(calls, { apply: true, confirm: 'si' }));
    expect(result.applied).toBe(2);
    expect(calls.filter((c) => c.startsWith('update:'))).toHaveLength(2);
    expect(calls.some((c) => c.startsWith('update:plank'))).toBe(false);
  });

  it('solo escribe las dos columnas de musculos, por slug', async () => {
    const calls: string[] = [];
    await runApply(makeOptions(calls, { apply: true, confirm: 'si' }));
    const updates = calls.filter((c) => c.startsWith('update:'));
    for (const u of updates) {
      const rest = u.slice('update:'.length);
      const json = rest.slice(rest.indexOf(':') + 1);
      const patch = JSON.parse(json) as Record<string, unknown>;
      expect(Object.keys(patch).sort()).toEqual(['muscle_groups', 'secondary_muscles']);
    }
    expect(updates.some((u) => u.startsWith('update:push-up:'))).toBe(true);
  });

  it('el backup se escribe antes del primer update', async () => {
    const calls: string[] = [];
    await runApply(makeOptions(calls, { apply: true, confirm: 'si' }));
    const backupIndex = calls.indexOf('write:data/exercise-muscles.backup.json');
    const firstUpdate = calls.findIndex((c) => c.startsWith('update:'));
    expect(backupIndex).toBeGreaterThanOrEqual(0);
    expect(firstUpdate).toBeGreaterThan(backupIndex);
  });

  it('no actualiza filas cuyo propuesto ya coincide con lo actual', async () => {
    const calls: string[] = [];
    const proposal = makeProposal();
    proposal.exercises['push-up'] = {
      ...proposal.exercises['push-up'],
      proposed: { primary: ['triceps'], secondary: [] },
    };
    await runApply(makeOptions(calls, { apply: true, confirm: 'si', proposal }));
    expect(calls.some((c) => c.startsWith('update:push-up:'))).toBe(false);
  });
});
