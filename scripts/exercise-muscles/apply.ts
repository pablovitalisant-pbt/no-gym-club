// c15: aplica la propuesta de musculos. Dry-run por defecto; --apply exige
// CONFIRMA_APLICAR_MUSCULOS=si. Solo toca muscle_groups y secondary_muscles.
import {
  readJson,
  writeJson,
  restDb,
  type BackupFile,
  type Db,
  type ExerciseRow,
  type ProposalEntry,
  type ProposalFile,
} from './shared';

export type { ExerciseRow, ProposalEntry, ProposalFile, Db };

export interface ApplyOptions {
  proposal: ProposalFile;
  db: Db;
  backupPath: string;
  apply: boolean;
  confirm: string | undefined;
  writeFile: (path: string, data?: unknown) => void;
  log: (line: string) => void;
}

export interface ApplyResult {
  applied: number;
  refused: string | null;
  skippedNoop: number;
  notEditable: number;
}

const PROPOSAL_PATH = 'data/exercise-muscles.proposal.json';
const BACKUP_PATH = 'data/exercise-muscles.backup.json';
const CONFIRM_ENV = 'CONFIRMA_APLICAR_MUSCULOS';

function same(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

export async function runApply(opts: ApplyOptions): Promise<ApplyResult> {
  const { proposal, db, apply, confirm, writeFile, log } = opts;

  if (apply && confirm !== 'si') {
    const refused = `--apply requiere ${CONFIRM_ENV}=si (recibido: ${confirm ?? 'nada'})`;
    log(`RECHAZADO: ${refused}. No se escribio nada.`);
    return { applied: 0, refused, skippedNoop: 0, notEditable: 0 };
  }

  const rows = await db.selectAll();
  const bySlug = new Map(rows.map((r) => [r.slug, r]));

  const backup: BackupFile = { createdAt: new Date().toISOString(), rows: {} };
  for (const row of rows) {
    backup.rows[row.slug] = {
      muscle_groups: row.muscle_groups ?? [],
      secondary_muscles: row.secondary_muscles ?? [],
    };
  }
  writeFile(opts.backupPath, backup);
  log(`Backup escrito: ${opts.backupPath} (${rows.length} filas).`);

  const changes: { slug: string; name: string; entry: ProposalEntry }[] = [];
  let skippedNoop = 0;

  for (const [slug, entry] of Object.entries(proposal.exercises)) {
    if (entry.confidence === 'baja') continue;
    const row = bySlug.get(slug);
    if (!row) continue;
    if (
      same(row.muscle_groups ?? [], entry.proposed.primary) &&
      same(row.secondary_muscles ?? [], entry.proposed.secondary)
    ) {
      skippedNoop += 1;
      continue;
    }
    changes.push({ slug, name: row.name_en, entry });
  }

  log('');
  log(`Cambios propuestos: ${changes.length} (alta/media), sin cambios: ${skippedNoop}`);
  log('');
  for (const c of changes) {
    const cur = `${c.entry.current.primary.join(',') || '-'} / ${c.entry.current.secondary.join(',') || '-'}`;
    const next = `${c.entry.proposed.primary.join(',') || '-'} / ${c.entry.proposed.secondary.join(',') || '-'}`;
    log(`  ${c.slug} [${c.entry.confidence}] ${c.name}`);
    log(`    actual: ${cur}`);
    log(`    nuevo : ${next}`);
    log(`    motivo: ${c.entry.reason}`);
  }
  log('');

  if (!apply) {
    log('DRY-RUN: no se escribio nada en la base. Para aplicar: --apply y ' + CONFIRM_ENV + '=si');
    return { applied: 0, refused: null, skippedNoop, notEditable: 0 };
  }

  let applied = 0;
  for (const c of changes) {
    await db.update(c.slug, {
      muscle_groups: c.entry.proposed.primary,
      secondary_muscles: c.entry.proposed.secondary,
    });
    applied += 1;
  }
  log(`Aplicados: ${applied} filas. Restaurar con: tsx scripts/exercise-muscles/restore.ts`);
  return { applied, refused: null, skippedNoop, notEditable: 0 };
}

async function main() {
  const apply = process.argv.includes('--apply');
  const proposal = readJson<ProposalFile>(PROPOSAL_PATH);
  const result = await runApply({
    proposal,
    db: restDb(),
    backupPath: BACKUP_PATH,
    apply,
    confirm: process.env[CONFIRM_ENV],
    writeFile: (path, data) => writeJson(path, data),
    log: (line) => console.log(line),
  });
  if (result.refused) process.exitCode = 1;
}

const invoked = process.argv[1] && /apply\.(ts|js)$/.test(process.argv[1].replace(/\\/g, '/'));
if (invoked) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
