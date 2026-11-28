// c8a — errores de auth mapeados a claves i18n propias.
// Nunca se muestra el mensaje crudo de Supabase (viene en ingles): [Guia 3.13].
export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'userExists'
  | 'weakPassword'
  | 'rateLimit'
  | 'invalidEmail'
  | 'network'
  | 'generic';

type AuthErrorLike = { code?: string; status?: number; message?: string } | null | undefined;

const BY_CODE: Record<string, AuthErrorKey> = {
  invalid_credentials: 'invalidCredentials',
  email_not_confirmed: 'emailNotConfirmed',
  user_already_exists: 'userExists',
  email_exists: 'userExists',
  weak_password: 'weakPassword',
  over_email_send_rate_limit: 'rateLimit',
  over_request_rate_limit: 'rateLimit',
  email_address_invalid: 'invalidEmail',
};

export function mapAuthError(error: AuthErrorLike): AuthErrorKey {
  if (!error) return 'network';
  if (error.code && BY_CODE[error.code]) return BY_CODE[error.code];
  if (error.status === 429) return 'rateLimit';
  // status 0 / sin status = fallo de transporte; cualquier otro = error del servidor.
  if (error.status === undefined || error.status === 0) return 'network';
  return 'generic';
}
