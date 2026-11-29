// c14 — higiene de errores: el detalle de Supabase/DeepSeek solo va al log del
// servidor. El cliente recibe un codigo generico (ya mapeado a i18n).
export const GENERIC_ERROR = 'server_error';

/** Texto para el cliente: los codigos internos se muestran como mensaje localizado. */
export function errorText(code: string | undefined, fallback: string): string {
  return code && code !== GENERIC_ERROR ? code : fallback;
}

export function logServerError(context: string, error: unknown): void {
  const detail = (error ?? {}) as { code?: unknown; message?: unknown };
  console.error(`[${context}]`, {
    code: typeof detail.code === 'string' ? detail.code : undefined,
    message: typeof detail.message === 'string' ? detail.message : String(error),
  });
}
