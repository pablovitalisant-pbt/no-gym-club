import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

const DICT: Record<string, string> = {
  'assessment.stepOf': 'Paso {current} de {total}',
  'assessment.profile.days': 'Elige cuántos días a la semana puedes entrenar',
  'assessment.about.title': 'Sobre ti',
};

vi.mock('next-intl', () => ({
  useTranslations: (ns: string) => (key: string, vals?: Record<string, unknown>) =>
    (DICT[`${ns}.${key}`] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/app/[locale]/(app)/assessment/actions', () => ({
  saveProfile: vi.fn(),
}));

import { AssessmentForm } from '../app/[locale]/(app)/assessment/assessment-form';
import { ExperienceStep } from '../components/assessment/ExperienceStep';
import { Button } from '../components/ui/Button';

const noop = () => {};

function experienceMarkup() {
  return renderToStaticMarkup(
    <ExperienceStep
      experience="beginner" setExperience={noop}
      days="3" setDays={noop} trainingHistory={null} setTrainingHistory={noop}
      onBack={noop} onNext={noop}
    />,
  );
}

describe('Slice v2-14 — indicador, días y botones', () => {
  it('el indicador muestra "Paso 1 de 8" y no los 8 títulos apilados', () => {
    const html = renderToStaticMarkup(<AssessmentForm />);
    expect(html).toContain('Paso 1 de 8');
    expect(html).toContain('Sobre ti');
    expect(html.match(/1\. /g)).toBeNull();
  });

  it('días: 7 botones con aria-pressed y el texto de la pregunta', () => {
    const html = experienceMarkup();
    expect(html).toContain('Elige cuántos días a la semana puedes entrenar');
    // 7 botones-grandes de días (los pills de focus no llevan min-w-12)
    expect((html.match(/min-w-12/g) ?? []).length).toBe(7);
    expect(html).toContain('aria-pressed="true"');
    expect(html).not.toContain('type="range"');
  });

  it('Button primario: fondo acento, texto oscuro y alto mínimo 56 px', () => {
    const html = renderToStaticMarkup(<Button>Hola</Button>);
    expect(html).toContain('bg-accent');
    expect(html).toContain('text-on-primary');
    expect(html).toContain('min-h-[56px]');
  });

  it('Button secundario: relleno de superficie, sin borde grueso', () => {
    const html = renderToStaticMarkup(<Button variant="secondary">Atrás</Button>);
    expect(html).toContain('bg-surface-700');
    expect(html).not.toContain('border-2');
  });
});
