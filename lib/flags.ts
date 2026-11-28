import { readFileSync } from 'fs';
import { resolve } from 'path';

// ponytail: sync read, archivo de config chico (~bytes), no necesita cache ni async
export function getFlag(key: string): boolean {
  // Env var override: FEATURE_<KEY>=true sobrescribe el JSON (requiere redeploy en Vercel)
  const envKey = `FEATURE_${key.toUpperCase()}`;
  if (process.env[envKey] !== undefined) {
    return process.env[envKey] === 'true';
  }
  // FEATURE_FLAGS_PATH: override para tests (archivo temporal, nunca el real)
  const flagsPath = process.env.FEATURE_FLAGS_PATH
    ? resolve(process.env.FEATURE_FLAGS_PATH)
    : resolve(process.cwd(), 'config/feature-flags.json');
  try {
    const raw = readFileSync(flagsPath, 'utf-8');
    const flags: Record<string, boolean> = JSON.parse(raw);
    return flags[key] ?? false;
  } catch {
    // Default seguro: si el JSON no esta en el bundle o esta corrupto, no romper la pagina.
    return false;
  }
}
