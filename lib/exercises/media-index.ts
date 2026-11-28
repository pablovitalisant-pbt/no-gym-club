import { displayExerciseName } from './display-name';
import { normalizeExerciseName } from './resolve-media';

export interface MediaIndexEntry {
  slug: string;
  gif_url: string | null;
  image_url: string | null;
  name_es?: string | null;
  name_en?: string | null;
}

export type MediaIndex = Record<string, MediaIndexEntry>;

export function buildMediaIndex(
  rows: {
    slug: string;
    name_en: string;
    name_es?: string | null;
    gif_url?: string | null;
    image_url?: string | null;
  }[],
): MediaIndex {
  const index: MediaIndex = {};
  for (const row of rows) {
    index[normalizeExerciseName(row.name_en)] = {
      slug: row.slug,
      gif_url: row.gif_url ?? null,
      image_url: row.image_url ?? null,
      name_es: row.name_es ?? null,
      name_en: row.name_en,
    };
  }
  return index;
}

export function lookupMedia(name: string, index: MediaIndex): MediaIndexEntry | null {
  return index[normalizeExerciseName(name)] ?? null;
}

/** Nombre de un ejercicio del plan en el idioma pedido, limpiando marcas de genero. */
export function resolveDisplayName(name: string, locale: string, index: MediaIndex): string {
  const entry = lookupMedia(name, index);
  const localized = locale === 'en' ? entry?.name_en : entry?.name_es;
  return displayExerciseName(localized || name);
}
