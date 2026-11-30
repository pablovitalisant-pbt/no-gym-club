// c15: tipos y acceso a datos compartidos por los scripts de musculos.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

export type Confidence = 'alta' | 'media' | 'baja';

export interface ExerciseRow {
  slug: string;
  name_en: string;
  category?: string;
  instructions_en?: string[] | null;
  muscle_groups: string[];
  secondary_muscles: string[];
}

export interface ProposalEntry {
  current: { primary: string[]; secondary: string[] };
  proposed: { primary: string[]; secondary: string[] };
  confidence: Confidence;
  reason: string;
}

export interface ProposalFile {
  generatedAt: string;
  counts: { alta: number; media: number; baja: number };
  exercises: Record<string, ProposalEntry>;
}

export interface BackupFile {
  createdAt: string;
  rows: Record<string, { muscle_groups: string[]; secondary_muscles: string[] }>;
}

export interface Db {
  selectAll(): Promise<ExerciseRow[]>;
  update(slug: string, patch: { muscle_groups: string[]; secondary_muscles: string[] }): Promise<void>;
}

export function loadEnvLocal(): void {
  const path = '.env.local';
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

export function restDb(): Db {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local');
  }
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Prefer: 'return=minimal',
  };

  return {
    async selectAll() {
      const res = await fetch(
        `${url}/rest/v1/exercises?is_active=eq.true&select=slug,name_en,category,instructions_en,muscle_groups,secondary_muscles&order=slug`,
        { headers },
      );
      if (!res.ok) throw new Error(`SELECT fallo (${res.status}): ${await res.text()}`);
      return (await res.json()) as ExerciseRow[];
    },
    async update(slug, patch) {
      const res = await fetch(`${url}/rest/v1/exercises?slug=eq.${encodeURIComponent(slug)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(`PATCH fallo para ${slug} (${res.status}): ${await res.text()}`);
    },
  };
}

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

export function writeJson(path: string, data: unknown): void {
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n', 'utf8');
}
