// c8a — validacion previa al envio, compartida por login y signup.
// Pura: las paginas solo pintan el resultado. [Guia 3.13]
export const MIN_PASSWORD_LENGTH = 6;

export type FieldError = 'required' | 'invalidEmail' | 'passwordShort' | 'passwordMismatch';

export type FormErrors = {
  email?: FieldError;
  password?: FieldError;
  confirmPassword?: FieldError;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailError(email: string): FieldError | undefined {
  if (!email.trim()) return 'required';
  if (!EMAIL.test(email.trim())) return 'invalidEmail';
  return undefined;
}

export function validateLogin(email: string, password: string): FormErrors {
  const errors: FormErrors = {};
  const e = emailError(email);
  if (e) errors.email = e;
  if (!password) errors.password = 'required';
  return errors;
}

export function validateSignup(email: string, password: string, confirmPassword: string): FormErrors {
  const errors: FormErrors = {};
  const e = emailError(email);
  if (e) errors.email = e;
  if (!password) errors.password = 'required';
  else if (password.length < MIN_PASSWORD_LENGTH) errors.password = 'passwordShort';
  if (confirmPassword !== password) errors.confirmPassword = 'passwordMismatch';
  return errors;
}
