// c15: restaura muscle_groups/secondary_muscles desde el backup.
import { readJson, restDb, type BackupFile } from './shared';

const BACKUP_PATH = 'data/exercise-muscles.backup.json';

async function main() {
  const backup = readJson<BackupFile>(BACKUP_PATH);
  if (!process.argv.includes('--apply')) {
    console.log(`Backup: ${BACKUP_PATH} (${Object.keys(backup.rows).length} filas, ${backup.createdAt}).`);
    console.log('DRY-RUN: no se escribio nada. Para restaurar: --apply');
    return;
  }
  const db = restDb();
  let restored = 0;
  for (const [slug, patch] of Object.entries(backup.rows)) {
    await db.update(slug, patch);
    restored += 1;
  }
  console.log(`Restauradas ${restored} filas desde ${BACKUP_PATH}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
