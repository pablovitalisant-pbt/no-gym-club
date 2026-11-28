'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/shadcn/button';
import { AuthField } from '@/components/auth/field';
import { validateLogin, type FormErrors } from '@/lib/auth/validate';
import { mapAuthError, type AuthErrorKey } from '@/lib/auth/errors';

export default function LoginPage() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<AuthErrorKey | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next = validateLogin(email, password);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setFormError(mapAuthError(error));
      setLoading(false);
      return;
    }
    router.push('/dashboard');
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-md" noValidate>
      <h2 className="font-headline-md text-headline-md text-on-surface">{t('login')}</h2>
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
        autoComplete="current-password"
        error={errors.password && t(`error.${errors.password}`)}
      />
      <Button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center h-14 min-h-[56px] w-full gap-2 bg-accent text-on-primary font-bold hover:opacity-90"
      >
        {loading ? t('loadingLogin') : t('loginButton')}
        <ArrowRight size={20} />
      </Button>
      <p className="text-center">
        <Link href="/signup" className="text-label-bold text-primary hover:underline">
          {t('signup')}
        </Link>
      </p>
    </form>
  );
}
