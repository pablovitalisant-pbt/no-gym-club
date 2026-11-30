// c15: lee el catalogo activo (SOLO SELECT) y escribe la propuesta de musculos.
import { classify, isVocabularyTerm } from './rules';
import { restDb, writeJson, type ProposalEntry, type ProposalFile } from './shared';

const PROPOSAL_PATH = 'data/exercise-muscles.proposal.json';

async function main() {
  const rows = await restDb().selectAll();
  const vocabulary = new Set<string>();
  for (const r of rows) {
    for (const m of [...(r.muscle_groups ?? []), ...(r.secondary_muscles ?? [])]) {
      vocabulary.add(m);
    }
  }

  const exercises: Record<string, ProposalEntry> = {};
  const counts = { alta: 0, media: 0, baja: 0 };
  const invented = new Set<string>();
  const baja: { slug: string; name: string; reason: string }[] = [];

  for (const row of rows) {
    const result = classify({
      slug: row.slug,
      name_en: row.name_en,
      category: row.category ?? '',
      instructions_en: row.instructions_en ?? [],
    });
    counts[result.confidence] += 1;
    exercises[row.slug] = {
      current: {
        primary: row.muscle_groups ?? [],
        secondary: row.secondary_muscles ?? [],
      },
      proposed: result.proposed,
      confidence: result.confidence,
      reason: result.reason,
    };
    for (const m of [...result.proposed.primary, ...result.proposed.secondary]) {
      if (!vocabulary.has(m) || !isVocabularyTerm(m)) invented.add(m);
    }
    if (result.confidence === 'baja') {
      baja.push({ slug: row.slug, name: row.name_en, reason: result.reason });
    }
  }

  const proposal: ProposalFile = {
    generatedAt: new Date().toISOString(),
    counts,
    exercises,
  };
  writeJson(PROPOSAL_PATH, proposal);

  console.log(`Catalogo: ${rows.length} ejercicios activos.`);
  console.log(`Vocabulario observado: ${vocabulary.size} terminos.`);
  console.log(`alta: ${counts.alta} | media: ${counts.media} | baja: ${counts.baja}`);
  console.log(`Propuesta escrita: ${PROPOSAL_PATH}`);
  if (invented.size > 0) {
    console.log(`TERMINOS FUERA DEL VOCABULARIO (${invented.size}): ${[...invented].join(', ')}`);
  } else {
    console.log('Todos los terminos propuestos existen en el vocabulario del catalogo.');
  }
  console.log('');
  console.log(`Lista completa de baja (${baja.length}):`);
  for (const b of baja) console.log(`  ${b.slug} | ${b.name} | ${b.reason}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
