import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

const DICT: Record<string, string> = {
  'assessment.stepOf': 'Paso {current} de {total}',
  'assessment.progressLabel': 'Progreso de la evaluación',
  'assessment.next': 'Siguiente',
  'assessment.back': 'Atrás',
  'assessment.errorTitle': 'Revisa estos campos',
  'assessment.about.title': 'Sobre ti',
  'assessment.about.hint': 'Cuatro datos para empezar.',
  'assessment.experience.title': 'Tu experiencia',
  'assessment.experience.hint': 'Así ajustamos la intensidad.',
  'assessment.goal.title': 'Tu objetivo',
  'assessment.goal.hint': 'Elige uno.',
  'assessment.focus.title': '¿Tienes alguna meta particular?',
  'assessment.focus.hint': 'Elige hasta 3 zonas o habilidades.',
  'assessment.profile.displayName': 'Nombre',
  'assessment.profile.displayNameHint': 'Opcional',
  'assessment.profile.age': 'Edad',
  'assessment.profile.weight': 'Peso (kg)',
  'assessment.profile.height': 'Altura (cm)',
  'assessment.profile.experience': 'Experiencia',
  'assessment.profile.beginner': 'Principiante',
  'assessment.profile.intermediate': 'Intermedio',
  'assessment.profile.advanced': 'Avanzado',
  'assessment.profile.goal': 'Objetivo',
  'assessment.profile.lose_weight': 'Perder peso',
  'assessment.profile.build_muscle': 'Ganar músculo',
  'assessment.profile.improve_endurance': 'Mejorar fondo',
  'assessment.profile.master_skills': 'Dominar habilidades',
  'assessment.profile.general_fitness': 'Forma general',
  'assessment.profile.days': 'Días por semana',
  'assessment.profile.history': 'Historial',
  'assessment.profile.never': 'Nunca',
  'assessment.profile.past': 'En el pasado',
  'assessment.profile.active': 'Ahora',
  'assessment.profile.outOfRange': 'Valor entre {min} y {max}',
  'assessment.profile.focusNotes': 'Notas',
  'assessment.profile.focusNotesPlaceholder': 'Opcional',
  'assessment.profile.charCount': '{count}/300',
};

vi.mock('next-intl', () => ({
  useTranslations: (ns: string) => (key: string, vals?: Record<string, unknown>) =>
    (DICT[`${ns}.${key}`] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/app/[locale]/(app)/assessment/actions', () => ({ saveProfile: vi.fn() }));

import { AssessmentForm } from '../app/[locale]/(app)/assessment/assessment-form';
import { AboutStep } from '../components/assessment/AboutStep';
import { ExperienceStep } from '../components/assessment/ExperienceStep';
import { GoalStep } from '../components/assessment/GoalStep';
import { FocusStep } from '../components/assessment/FocusStep';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(p, 'utf-8');
const formPath = resolve(root, 'app/[locale]/(app)/assessment/assessment-form.tsx');
const stepPath = (name: string) => resolve(root, `components/assessment/${name}.tsx`);
const STEPS = ['AboutStep', 'ExperienceStep', 'GoalStep', 'FocusStep'];
const noop = () => {};

function nextDisabled(html: string): boolean {
  const i = html.indexOf('Siguiente');
  if (i < 0) return false;
  const tag = html.slice(html.lastIndexOf('<button', i), html.indexOf('</button>', i)).split('>')[0];
  return /\sdisabled(=|\s|$)/.test(tag);
}

function about(over: Partial<Parameters<typeof AboutStep>[0]> = {}) {
  return renderToStaticMarkup(
    <AboutStep
      displayName=""
      setDisplayName={noop}
      age="30"
      setAge={noop}
      weight="70"
      setWeight={noop}
      height="175"
      setHeight={noop}
      onNext={noop}
      {...over}
    />,
  );
}

function experience(over: Partial<Parameters<typeof ExperienceStep>[0]> = {}) {
  return renderToStaticMarkup(
    <ExperienceStep
      experience="beginner"
      setExperience={noop}
      trainingHistory={null}
      setTrainingHistory={noop}
      days="3"
      setDays={noop}
      onBack={noop}
      onNext={noop}
      {...over}
    />,
  );
}

describe('c3b — ProfileStep se parte en 4 pasos temáticos', () => {
  it('el form declara 8 pasos en el orden aprobado y ya no importa ProfileStep', () => {
    const src = read(formPath);
    expect(src).toMatch(
      /const steps: Step\[\] = \[\s*'about',\s*'experience',\s*'goal',\s*'focus',\s*'equipment',\s*'health',\s*'cardio',\s*'parq',?\s*\]/,
    );
    expect(src).not.toContain('ProfileStep');
    for (const name of STEPS) expect(src, name).toContain(name);
  });

  it('ProfileStep.tsx se elimina', () => {
    expect(existsSync(stepPath('ProfileStep'))).toBe(false);
  });

  it('el primer paso es About: "Paso 1 de 8" y progressbar 1..8', () => {
    const html = renderToStaticMarkup(<AssessmentForm />);
    expect(html).toContain('Paso 1 de 8');
    expect(html).toContain('Sobre ti');
    expect(html.match(/role="progressbar"/g)).toHaveLength(1);
    expect(html).toContain('aria-valuenow="1"');
    expect(html).toContain('aria-valuemax="8"');
  });

  it('cada paso tiene ≤4 controles temáticos y no mezcla campos de otro paso', () => {
    const aboutHtml = about();
    expect((aboutHtml.match(/<input/g) ?? []).length).toBe(4);
    for (const id of ['display-name', 'age', 'weight', 'height']) {
      expect(aboutHtml, id).toContain(`id="${id}"`);
    }
    expect(aboutHtml).not.toContain('type="radio"');
    expect(aboutHtml).not.toContain('<select');

    const expHtml = experience();
    expect((expHtml.match(/type="radio"/g) ?? []).length).toBe(6);
    expect((expHtml.match(/aria-pressed=/g) ?? []).length).toBe(7);
    expect(expHtml).not.toContain('<select');

    const goalHtml = renderToStaticMarkup(<GoalStep goal="general_fitness" setGoal={noop} onBack={noop} onNext={noop} />);
    expect((goalHtml.match(/<select/g) ?? []).length).toBe(1);
    expect(goalHtml).not.toContain('type="radio"');

    const focusHtml = renderToStaticMarkup(
      <FocusStep focusAreas={[]} setFocusAreas={noop} focusNotes="" setFocusNotes={noop} onBack={noop} onNext={noop} />,
    );
    expect((focusHtml.match(/aria-pressed=/g) ?? []).length).toBe(11);
    expect((focusHtml.match(/<input/g) ?? []).length).toBe(1);
  });
});

describe('c3b — el form es dueño del estado (al ir atrás se conservan los valores)', () => {
  it('el form conserva los setters de perfil y los pasos no duplican estado', () => {
    const src = read(formPath);
    for (const field of [
      'age', 'weight', 'height', 'experience', 'goal', 'days',
      'trainingHistory', 'focusAreas', 'focusNotes', 'displayName',
    ]) {
      expect(src, field).toMatch(new RegExp(`const \\[${field}, set`));
    }
    for (const name of ['ExperienceStep', 'GoalStep', 'FocusStep']) {
      const raw = read(stepPath(name));
      expect(raw, name).not.toMatch(/const \[[a-zA-Z]+, set[a-zA-Z]+\] = useState\(/);
      expect(raw, name).not.toContain('useState(');
    }
    expect(read(stepPath('AboutStep'))).not.toMatch(/const \[(age|weight|height|displayName), set/);
  });

  it('la navegación va y vuelve por los 8 pasos sin saltar', () => {
    const src = read(formPath);
    for (const pair of [
      ['about', 'experience'], ['experience', 'goal'], ['goal', 'focus'],
      ['focus', 'equipment'], ['equipment', 'health'], ['health', 'cardio'], ['cardio', 'parq'],
    ]) {
      const [from, to] = pair;
      expect(src, `${from} -> ${to}`).toContain(`setStep('${to}')`);
      expect(src, `${to} -> ${from}`).toContain(`setStep('${from}')`);
    }
  });
});

describe('c3b — payload de saveProfile íntegro', () => {
  it('sigue enviando focus_areas, focus_notes y display_name', () => {
    const src = read(formPath);
    expect(src).toContain('focus_areas: focusAreas');
    expect(src).toContain('focus_notes: focusNotes.trim() || null');
    expect(src).toContain('display_name: displayName.trim() || null');
    expect(src).toContain('training_history: trainingHistory');
    expect(src).toContain('available_days_per_week: Number(days)');
  });
});

describe('c3b — rangos siguen bloqueando con mensaje y resumen', () => {
  it('peso fuera de rango muestra mensaje, resumen role=alert y no avanza', () => {
    const html = about({ weight: '1000' });
    expect(html).toContain('Valor entre 30 y 250');
    expect(html).toContain('role="alert"');
    expect(html).toContain('Revisa estos campos');
    expect(html).toContain('id="weight-error"');
    expect(html).toContain('aria-invalid="true"');
    // c10: Siguiente ya no nace deshabilitado; al pulsarlo valida, muestra el
    // error por campo y no avanza (ver tests/c10-pulido2.test.tsx).
    expect(nextDisabled(html)).toBe(false);
  });

  it('con datos válidos no hay error y Siguiente queda habilitado', () => {
    const html = about();
    expect(html).not.toContain('Valor entre');
    expect(html).not.toContain('role="alert"');
    expect(nextDisabled(html)).toBe(false);
  });

  it('el resumen solo es enfocable (tabIndex -1) y recibe foco al salir del campo', () => {
    const src = read(stepPath('AboutStep'));
    expect(src).toContain('role="alert"');
    expect(src).toContain('tabIndex={-1}');
    expect(src).toMatch(/onBlur/);
    expect(src).toMatch(/summaryRef\.current\?\.focus\(\)/);
  });
});

describe('c3b — textos largos no rompen', () => {
  it('un displayName de 60 caracteres se renderiza completo sin truncar', () => {
    const name = 'a'.repeat(60);
    const html = about({ displayName: name });
    expect(html).toContain(name);
    expect(html).not.toContain('truncate');
    expect(html).not.toMatch(/w-\[\d+px\]/);
    expect(read(stepPath('AboutStep'))).toContain('maxLength={40}');
  });
});

describe('c3b — i18n simétrico, sentence case y sin inglés en ES', () => {
  const es = JSON.parse(read(resolve(root, 'messages/es.json')));
  const en = JSON.parse(read(resolve(root, 'messages/en.json')));
  const keys = ['about', 'experience', 'goal', 'focus'] as const;

  it('los 4 pasos existen en ambos idiomas con title y hint', () => {
    for (const key of keys) {
      for (const field of ['title', 'hint']) {
        expect(es.assessment[key]?.[field], `es ${key}.${field}`).toBeTruthy();
        expect(en.assessment[key]?.[field], `en ${key}.${field}`).toBeTruthy();
      }
      expect(Object.keys(es.assessment[key]).sort()).toEqual(Object.keys(en.assessment[key]).sort());
    }
  });

  it('sentence case, sin emoji y ES no copia el texto EN', () => {
    for (const key of keys) {
      for (const field of ['title', 'hint']) {
        const value: string = es.assessment[key][field];
        expect(value).not.toBe(value.toUpperCase());
        expect(value).not.toMatch(/\p{Extended_Pictographic}/u);
        expect(value, `${key}.${field}`).not.toBe(en.assessment[key][field]);
      }
    }
  });

  it('los pasos no traen texto en duro', () => {
    for (const name of STEPS) {
      const raw = read(stepPath(name));
      expect(raw, name).toContain("useTranslations('assessment')");
      expect(raw, name).not.toMatch(/(?<!=)>\s*[A-Za-zÁÉÍÓÚÑ][^<{]*\s*</);
    }
  });
});

describe('c3b — diseño: tokens, sin uppercase, un CTA primario, sin colores en duro', () => {
  it.each(STEPS)('%s usa solo tokens', (name) => {
    const raw = read(stepPath(name));
    expect(raw).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(raw).not.toMatch(
      /\b(?:text|bg|border|from|to)-(?:red|blue|green|gray|grey|slate|zinc|neutral|stone|orange|amber|yellow|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
    );
  });

  it('los 8 pasos tienen exactamente un CTA primario', () => {
    for (const name of ['AboutStep', 'ExperienceStep', 'GoalStep', 'FocusStep', 'EquipmentStep', 'HealthStep', 'CardioStep', 'ParqStep']) {
      const raw = read(stepPath(name));
      expect((raw.match(/variant="primary"/g) ?? []).length, name).toBe(1);
    }
  });

  it('sin uppercase ni radios mezclados; FocusAreas queda redondeado y sin uppercase', () => {
    for (const name of [...STEPS, 'FocusAreas']) {
      const raw = read(stepPath(name));
      expect(raw, name).not.toContain('uppercase');
      expect(raw, name).not.toMatch(/rounded-(?:sm|md|lg|xl|full)\b/);
    }
  });

  it('el estado seleccionado no depende solo del color (borde 2 en Experience/FocusAreas)', () => {
    expect(read(stepPath('ExperienceStep'))).toContain('border-2');
    expect(read(stepPath('FocusAreas'))).toContain('border-2');
  });
});
