'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/shadcn/button';
import { AuthField } from '@/components/auth/field';
import { validateSignup, type FormErrors } from '@/lib/auth/validate';
import { mapAuthError, type AuthErrorKey } from '@/lib/auth/errors';

export default function SignupPage() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<AuthErrorKey | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next = validateSignup(email, password, confirmPassword);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    if (error) {
      setFormError(mapAuthError(error));
      setLoading(false);
      return;
    }
    if (!data.session) {
      setSent(true);
      setLoading(false);
      return;
    }
    router.push('/dashboard');
  }

  if (sent) {
    return (
      <div role="status" className="space-y-md">
        <h2 className="font-headline-md text-headline-md text-on-surface">{t('checkEmail')}</h2>
        <p className="text-body-md text-on-surface-variant">{t('checkEmailHint')}</p>
        <Link href="/login" className="inline-flex min-h-[48px] items-center text-label-bold text-primary hover:underline">
          {t('login')}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-md" noValidate>
      <h2 className="font-headline-md text-headline-md text-on-surface">{t('signup')}</h2>
      {formError && (
        <p role="alert" className="text-label-sm text-error">
          {t(`error.${formError}`)}
        </p>
      )}
      <AuthField
        id="email"
        label={t('email')}
        type="email"
        value={email}
        onChange={setEmail}
        placeholder={t('emailPlaceholder')}
        autoComplete="email"
        error={errors.email && t(`error.${errors.email}`)}
      />
      <AuthField
        id="password"
        label={t('password')}
        type="password"
        value={password}
        onChange={setPassword}
        placeholder="********"
        autoComplete="new-password"
        error={errors.password && t(`error.${errors.password}`)}
      />
      <AuthField
        id="confirmPassword"
        label={t('confirmPassword')}
        type="password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        placeholder="********"
        autoComplete="new-password"
        error={errors.confirmPassword && t(`error.${errors.confirmPassword}`)}
      />
      <Button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center h-14 min-h-[56px] w-full gap-2 bg-accent text-on-primary font-bold hover:opacity-90"
      >
        {loading ? t('loadingSignup') : t('signupButton')}
        <ArrowRight size={20} />
      </Button>
      <p className="text-center">
        <Link href="/login" className="text-label-bold text-primary hover:underline">
          {t('login')}
        </Link>
      </p>
    </form>
  );
}
