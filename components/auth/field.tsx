'use client';

import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  error?: string;
};

export function AuthField({ id, label, value, onChange, type = 'text', placeholder, autoComplete, error }: Props) {
  return (
    <div className="space-y-xs">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        required
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && (
        <p id={`${id}-error`} className="text-label-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
