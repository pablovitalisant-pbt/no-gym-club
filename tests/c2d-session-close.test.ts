import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import es from '../messages/es.json';
import en from '../messages/en.json';

const root = resolve(__dirname, '..');
const src = (p: string) => readFileSync(resolve(root, p), 'utf-8');

const summary = src('components/session/ContinuousSummary.tsx');
const form = src('components/session/LogForm.tsx');
const done = src('components/session/SessionDoneScreen.tsx');
const page = src('app/[locale]/(session)/session/[id]/page.tsx');

const NEW_KEYS = [
  'setNumber',
  'unauthorized',
  'notFound',
  'summaryEmpty',
  'logSaveError',
] as const;

const HARD_PALETTE =
  /(bg|text|border|from|to|via)-(red|green|blue|gray|grey|slate|zinc|neutral|stone|amber|yellow|orange|teal|cyan|indigo|violet|purple|pink|rose)-\d{2,3}/;

describe('c2d · i18n del cierre de sesión', () => {
  it('ES/EN simétricos: todas las claves de session', () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === 'object' ? [`${k}.${keys(v as object)}`] : [k],
      );
    expect(keys(en.session).sort()).toEqual(keys(es.session).sort());
  });

  it('stop dice "Detener" en ES y "Stop" en EN', () => {
    expect(es.session.stop).toBe('Detener');
    expect(en.session.stop).toBe('Stop');
  });

  it('claves nuevas presentes y traducidas (sin inglés en ES)', () => {
    for (const key of NEW_KEYS) {
      expect(typeof (es.session as Record<string, unknown>)[key], `es.session.${key}`).toBe('string');
      expect(typeof (en.session as Record<string, unknown>)[key], `en.session.${key}`).toBe('string');
      expect((es.session as Record<string, string>)[key]).not.toBe(
        (en.session as Record<string, string>)[key],
      );
    }
  });

  it('LogForm tiene textos propios en session (ya no usa dashboard)', () => {
    for (const key of ['logTitle', 'rpeLabel', 'notesLabel', 'save', 'rpeVeryEasy', 'rpeMaximal']) {
      expect(typeof (es.session as Record<string, unknown>)[key], `es.session.${key}`).toBe('string');
      expect(typeof (en.session as Record<string, unknown>)[key], `en.session.${key}`).toBe('string');
    }
  });
});

describe('c2d · resumen de series (ContinuousSummary)', () => {
  it('la serie viene de i18n: usa t(setNumber), no "S{" a mano', () => {
    expect(summary).toContain("t('setNumber'");
    expect(summary).not.toContain('S{');
  });

  it('textos largos y valores 0/99+ no rompen el layout', () => {
    expect(summary).toContain('break-words');
    expect(summary).toContain('tabular-nums');
    expect(summary).toContain('placeholder="0"');
    expect(summary).not.toContain('maxLength');
    expect(summary).toContain('min-w-[64px]');
    expect(summary).toContain('min-h-[56px]');
    expect(summary).not.toContain('truncate');
  });

  it('estado vacío con mensaje y una acción para continuar', () => {
    expect(summary).toContain("t('summaryEmpty')");
    expect(summary).toContain('onClick={onDone}');
  });

  it('un solo CTA por estado y sin uppercase ni paleta en duro', () => {
    expect(summary).not.toContain('uppercase');
    expect(summary).not.toContain('border-2');
    expect(summary).not.toContain('rounded-xl');
    expect(summary).toMatch(/\brounded\b/);
    expect(summary).not.toMatch(HARD_PALETTE);
    expect(summary).not.toMatch(/#[0-9a-fA-F]{3,6}/);
  });

  it('conserva la lógica de guardado verificable', () => {
    expect(summary).toContain('await saveExerciseReps(');
    expect(summary).toContain('if (!res.success)');
    expect(summary).toContain("t('summarySaveError')");
    expect(summary).toContain('role="alert"');
    expect(summary).toContain('setTimeout');
  });
});

describe('c2d · registrar resultados (LogForm)', () => {
  it('usa el namespace session y muestra el error traducido con acción', () => {
    expect(form).toContain("useTranslations('session')");
    expect(form).toContain("t('logSaveError')");
    expect(form).not.toContain('Unknown error');
    expect(form).toContain('role="alert"');
  });

  it('RPE y errores legibles: sin text-xl, border-2 ni uppercase', () => {
    expect(form).not.toMatch(/\btext-xl\b/);
    expect(form).not.toContain('border-2');
    expect(form).not.toContain('uppercase');
    expect(form).toContain('rounded');
    expect(form).toContain('min-h-[56px]');
    expect(form).toContain('grid-cols-5');
    expect(form).toContain('aria-pressed');
    expect(form).not.toMatch(HARD_PALETTE);
  });

  it('conserva onSaved(rpe) y la acción de guardar', () => {
    expect(form).toContain('onSaved(rpe)');
    expect(form).toContain("t('save')");
  });
});

describe('c2d · pantalla de sesión terminada', () => {
  it('un solo CTA primario y sin enlace secundario al calendario', () => {
    expect(done.match(/<Link/g) ?? []).toHaveLength(1);
    expect(done).not.toContain('viewCalendar');
    expect(done).not.toContain('uppercase');
    expect(done).not.toContain('border-2');
    expect(done).toContain('min-h-[64px]');
    expect(done).toContain('bg-control-bg');
    expect(done).toContain('text-control-fg');
    expect(done).not.toMatch(HARD_PALETTE);
  });

  it('texto largo con break-words y jerarquía por tokens', () => {
    expect(done).toContain('break-words');
    expect(done).toContain('font-headline-lg');
    expect(done).toContain('text-body-lg');
    expect(done).not.toContain('text-lg');
  });
});

describe('c2d · carga de sesión traducida con acción (page)', () => {
  it('usa el locale de la ruta y claves unauthorized/notFound', () => {
    expect(page).toContain('getTranslations({ locale');
    expect(page).toContain("t('unauthorized')");
    expect(page).toContain("t('notFound')");
    expect(page).not.toContain('Unauthorized');
    expect(page).not.toContain('Session not found');
  });

  it('los errores ofrecen una acción visible de vuelta al panel', () => {
    expect(page).toContain("t('backToPanel')");
    expect(page).toMatch(/<Link[^>]*href="\/dashboard"/);
  });

  it('no toca la consulta ni los flags del runner', () => {
    expect(page).toContain('completed_at');
    expect(page).toContain('plan_day_index');
    expect(page).toContain("getFlag('session_done_screen')");
    expect(page).toContain('SessionRunner');
  });
});
