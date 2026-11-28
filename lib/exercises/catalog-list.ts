export const CATEGORIES = ['push', 'pull', 'core', 'legs', 'cardio', 'mobility', 'skill'] as const;
export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;

export type CatalogRow = {
  name_es: string | null;
  name_en: string | null;
  category: string;
  difficulty: string;
};

const normalize = (value: string) =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function filterExercises<T extends CatalogRow>(
  rows: T[],
  { q, category, difficulty }: { q?: string; category?: string; difficulty?: string },
): T[] {
  const query = normalize(q ?? '');
  return rows.filter(
    (row) =>
      (!category || row.category === category) &&
      (!difficulty || row.difficulty === difficulty) &&
      (!query || [row.name_es, row.name_en].some((name) => name && normalize(name).includes(query))),
  );
}

export function countValues<T>(rows: T[], values: readonly string[], get: (row: T) => string): Record<string, number> {
  const counts = Object.fromEntries(values.map((value) => [value, 0]));
  for (const row of rows) if (get(row) in counts) counts[get(row)] += 1;
  return counts;
}
