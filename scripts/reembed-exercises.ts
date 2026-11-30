/**
 * c16: re-embebe SOLO el catálogo de ejercicios tras el cambio de muscle_groups (c15).
 * No toca sport_science_corpus (reembed-all.ts lo re-embebe y no cambió).
 *
 * Uso:
 *   npx tsx scripts/reembed-exercises.ts               # dry-run: conteo + 3 ejemplos
 *   npx tsx scripts/reembed-exercises.ts --apply       # re-embebe activos por lotes de 20
 *   npx tsx scripts/reembed-exercises.ts --apply --from 120  # retoma desde la fila 120 (1-based)
 *
 * getEmbedding() ya reintenta 429/5xx con backoff (lib/nvidia/client.ts).
 * Un 401/403 de NVIDIA detiene el script entero (la key está mal: no reintentar 319 filas).
 * Una fila que falla tras esos reintentos NO se escribe: se lista al final y exit != 0.
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';
import { getEmbedding, buildExerciseEmbeddingText, EMBEDDING_DIMENSIONS } from '@/lib/nvidia/client';

function isAuthError(err: unknown): boolean {
  return /NVIDIA API error: (401|403)\b/.test((err as Error)?.message ?? '');
}

export type ExerciseRow = {
  id: string;
  slug: string;
  name_en: string;
  category: string;
  muscle_groups: string[] | null;
};

export type ReembedOptions = {
  supabaseUrl: string;
  serviceKey: string;
  apply: boolean;
  from: number;
  batchSize?: number;
  pauseMs?: number;
};

export type ReembedDeps = {
  fetchFn: typeof fetch;
  getEmbedding: (text: string, type?: 'passage' | 'query') => Promise<number[]>;
  buildText: (ex: ExerciseRow) => string;
  dimensions: number;
  sleep: (ms: number) => Promise<void>;
  log: (msg: string) => void;
};

export type ReembedResult = {
  exitCode: number;
  total: number;
  embedded: number;
  failures: { id: string; slug: string; reason: string }[];
};

const PAGE_SIZE = 1000;
const EXAMPLES = ['push-up', 'inverted-row', 'squat-to-overhead-reach'];

function headers(key: string): Record<string, string> {
  return { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
}

async function fetchActiveExercises(
  base: string,
  key: string,
  fetchFn: typeof fetch,
): Promise<ExerciseRow[]> {
  const rows: ExerciseRow[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const url =
      `${base}/rest/v1/exercises?select=id,slug,name_en,category,muscle_groups` +
      `&is_active=eq.true&order=id.asc&limit=${PAGE_SIZE}&offset=${offset}`;
    const res = await fetchFn(url, { headers: headers(key) });
    if (!res.ok) throw new Error(`exercises: ${res.status} ${await res.text()}`);
    const page = (await res.json()) as ExerciseRow[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

async function patchEmbedding(
  base: string,
  key: string,
  fetchFn: typeof fetch,
  id: string,
  vector: number[],
) {
  const res = await fetchFn(
    `${base}/rest/v1/exercises?id=eq.${encodeURIComponent(id)}`,
    { method: 'PATCH', headers: headers(key), body: JSON.stringify({ embedding: vector }) },
  );
  if (!res.ok) throw new Error(`PATCH ${res.status} — ${(await res.text()).slice(0, 120)}`);
}

export async function runReembed(
  opts: ReembedOptions,
  deps: ReembedDeps,
): Promise<ReembedResult> {
  const rows = await fetchActiveExercises(opts.supabaseUrl, opts.serviceKey, deps.fetchFn);
  deps.log(`exercises activos: ${rows.length}`);

  if (!opts.apply) {
    for (const slug of EXAMPLES) {
      const ex = rows.find((r) => r.slug === slug);
      if (ex) deps.log(`  [${slug}] ${deps.buildText(ex)}`);
    }
    deps.log('Dry-run — no se escribió nada. Usar --apply para re-embeber.');
    return { exitCode: 0, total: rows.length, embedded: 0, failures: [] };
  }

  const batchSize = opts.batchSize ?? 20;
  const pauseMs = opts.pauseMs ?? 300;
  const pending = rows.slice(Math.max(0, opts.from - 1));
  const failures: ReembedResult['failures'] = [];
  let embedded = 0;

  for (let i = 0; i < pending.length; i += batchSize) {
    const batch = pending.slice(i, i + batchSize);
    for (const ex of batch) {
      try {
        const vector = await deps.getEmbedding(deps.buildText(ex), 'passage');
        if (!Array.isArray(vector) || vector.length !== deps.dimensions) {
          throw new Error(
            `dimensión inválida: ${Array.isArray(vector) ? vector.length : 'no-array'} ` +
              `(esperado ${deps.dimensions})`,
          );
        }
        await patchEmbedding(opts.supabaseUrl, opts.serviceKey, deps.fetchFn, ex.id, vector);
        embedded++;
      } catch (err) {
        const reason = (err as Error).message;
        if (isAuthError(err)) {
          deps.log(`Autenticacion NVIDIA rechazada — ${reason}`);
          failures.push({ id: ex.id, slug: ex.slug, reason });
          return { exitCode: 1, total: rows.length, embedded, failures };
        }
        failures.push({ id: ex.id, slug: ex.slug, reason });
      }
    }
    deps.log(`  ${Math.min(i + batch.length, pending.length)}/${pending.length} procesados`);
    if (i + batchSize < pending.length) await deps.sleep(pauseMs);
  }

  if (failures.length > 0) {
    deps.log(`\nFallaron ${failures.length} filas (no escritas):`);
    for (const f of failures) deps.log(`  ✗ ${f.slug} (${f.id}): ${f.reason}`);
  }
  deps.log(`\nDone. Actualizados: ${embedded} | Fallidos: ${failures.length}`);
  return { exitCode: failures.length > 0 ? 1 : 0, total: rows.length, embedded, failures };
}

// ── CLI ──────────────────────────────────────────────────────────────────────

function loadEnv(): Record<string, string> {
  const raw = readFileSync(resolve(__dirname, '..', '.env.local'), 'utf-8');
  const env: Record<string, string> = {};
  raw.split('\n').forEach((line) => {
    const [key, ...rest] = line.split('=');
    if (key && rest.length > 0) env[key.trim()] = rest.join('=').trim();
  });
  return env;
}

export function applyNvidiaApiKey(env: Record<string, string>): void {
  const key = (env['NVIDIA_API_KEY'] ?? '').trim();
  if (!key) {
    throw new Error('NVIDIA_API_KEY vacía o ausente en .env.local');
  }
  process.env.NVIDIA_API_KEY = key;
}

async function main() {
  const env = loadEnv();
  const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'];
  const serviceKey = env['SUPABASE_SERVICE_ROLE_KEY'];
  if (!supabaseUrl || !serviceKey || !env['NVIDIA_API_KEY']) {
    console.error('Missing required env vars (Supabase URL, service role, NVIDIA key)');
    process.exit(1);
  }
  applyNvidiaApiKey(env);

  const apply = process.argv.includes('--apply');
  const at = process.argv.indexOf('--from');
  const from = at !== -1 ? Number(process.argv[at + 1]) : 1;
  if (!Number.isInteger(from) || from < 1) {
    console.error('--from requiere un entero >= 1');
    process.exit(1);
  }

  const result = await runReembed(
    { supabaseUrl, serviceKey, apply, from },
    {
      fetchFn: fetch,
      getEmbedding,
      buildText: buildExerciseEmbeddingText,
      dimensions: EMBEDDING_DIMENSIONS,
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      log: (msg) => console.log(msg),
    },
  );
  process.exit(result.exitCode);
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('/reembed-exercises.ts')) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
