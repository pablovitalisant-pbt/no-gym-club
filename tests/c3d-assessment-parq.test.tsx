import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const DICT: Record<string, string> = {
  'assessment.next': 'Siguiente',
  'assessment.back': 'Atrás',
  'assessment.submit': 'Guardar',
  'assessment.saving': 'Guardando…',
  'assessment.parq.title': 'Cuestionario de seguridad (PAR-Q)',
  'assessment.parq.description': 'Responde con sinceridad.',
  'assessment.parq.questionOf': 'Pregunta {current} de {total}',
  'assessment.parq.yes': 'Sí',
  'assessment.parq.no': 'No',
  'assessment.parq.q1': '¿Alguna vez te diagnosticaron un problema cardíaco?',
  'assessment.parq.q2': '¿Sientes dolor en el pecho al hacer ejercicio?',
  'assessment.parq.q3': '¿Has tenido mareos o pérdida de conocimiento en el último mes?',
  'assessment.parq.q4': '¿Tienes alguna lesión articular o muscular?',
  'assessment.parq.q5': '¿Tienes hipertensión arterial no controlada?',
  'assessment.parq.q6': '¿Algún médico te ha indicado que evites el ejercicio físico?',
  'assessment.parq.q7': '¿Hay algún otro motivo por el cual deberías consultar con un médico?',
  'assessment.parq.blockedTitle': 'PAR-Q no superado',
  'assessment.parq.blockedBody': 'Consulta con un médico antes de continuar.',
  'assessment.parq.blockedCta': 'Volver a Hoy',
};

vi.mock('next-intl', () => ({
  useTranslations: (ns: string) => (key: string, vals?: Record<string, unknown>) =>
    (DICT[`${ns}.${key}`] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));

import { ParqStep } from '../components/assessment/ParqStep';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(p, 'utf-8');
const parqPath = resolve(root, 'components/assessment/ParqStep.tsx');
const blockedPath = resolve(root, 'components/assessment/ParqBlocked.tsx');
const formPath = resolve(root, 'app/[locale]/(app)/assessment/assessment-form.tsx');
const dashboardPath = resolve(root, 'app/[locale]/(app)/dashboard/page.tsx');
const noop = () => {};

function render(parq: Record<string, boolean> = {}) {
  return renderToStaticMarkup(
    <ParqStep parq={parq} setParq={noop} loading={false} onBack={noop} onSubmit={noop} />,
  );
}

function buttonWithLabelDisabled(html: string, label: string): boolean {
  const i = html.indexOf(label);
  if (i < 0) return false;
  const tag = html.slice(html.lastIndexOf('<button', i), html.indexOf('</button>', i)).split('>')[0];
  return /\sdisabled(=|\s|$)/.test(tag);
}

describe('c3d — PAR-Q de una pregunta por pantalla', () => {
  it('muestra solo la primera pregunta y el sub-indicador "Pregunta 1 de 7"', () => {
    const html = render();
    expect(html).toContain('Pregunta 1 de 7');
    expect(html).toContain(DICT['assessment.parq.q1']);
    for (let k = 2; k <= 7; k += 1) {
      expect(html, `q${k} no debe verse todavía`).not.toContain(DICT[`assessment.parq.q${k}`]);
    }
  });

  it('usa dos radios nativos (sí/no) y tarjetas de 56 px', () => {
    const html = render();
    expect((html.match(/<input type="radio"/g) ?? []).length).toBe(2);
    expect(
      (html.match(/flex items-center justify-center rounded border p-4 min-h-\[56px\]/g) ?? [])
        .length,
    ).toBe(2);
  });

  it('sin responder la pregunta actual no se avanza', () => {
    expect(buttonWithLabelDisabled(render(), 'Siguiente')).toBe(true);
  });

  it('con la respuesta elegida se habilita y el estado no depende solo del color', () => {
    const html = render({ q1: false });
    expect(buttonWithLabelDisabled(html, 'Siguiente')).toBe(false);
    expect(html).toContain('border-2');
    expect(html).toContain('checked');
  });

  it('en la última pregunta el CTA guarda en vez de avanzar', () => {
    const src = read(parqPath);
    expect(src).toMatch(/index\s*===\s*PARQ_QUESTIONS\.length\s*-\s*1/);
    expect(src).toMatch(/if \(isLast\) onSubmit\(\)/);
    expect(src).toMatch(/isLast\s*\?\s*t\('submit'\)\s*:\s*t\('next'\)/);
    expect(src).toMatch(/setIndex\(\(i\)\s*=>\s*i\s*\+\s*1\)/);
  });
});

describe('c3d — diseño de la pantalla PAR-Q', () => {
  it('un solo CTA primario y el secundario vuelve', () => {
    const src = read(parqPath);
    expect((src.match(/variant="primary"/g) ?? []).length).toBe(1);
    expect((src.match(/variant="secondary"/g) ?? []).length).toBe(1);
    expect(src).toContain("t('back')");
  });

  it('sin uppercase, sin brutalist-border y solo tokens', () => {
    const src = read(parqPath);
    expect(src).not.toContain('uppercase');
    expect(src).not.toContain('brutalist-border');
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(src).not.toMatch(
      /\b(?:text|bg|border|from|to)-(?:red|blue|green|gray|grey|slate|zinc|neutral|stone|orange|amber|yellow|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
    );
  });

  it('sin emoji en el JSX y un solo radio', () => {
    const src = read(parqPath);
    expect(src).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(src).not.toMatch(/rounded-(?:sm|md|lg|xl|full)\b/);
  });
});

describe('c3d — rutas y conservación de respuestas', () => {
  it('todas no → /assessment/test; algún sí → dashboard?parq=blocked', () => {
    const src = read(formPath);
    expect(src).toContain('par_q_cleared');
    expect(src).toContain("router.push('/assessment/test')");
    expect(src).toContain("router.push('/dashboard?parq=blocked')");
  });

  it('un error de guardado no borra las respuestas', () => {
    const src = read(formPath);
    const branch = src.slice(src.indexOf('!result.success'), src.indexOf('router.push'));
    expect(branch).toContain('setError');
    expect(branch).not.toContain('setParq');
  });
});

describe('c3d — bloqueo PAR-Q diseñado', () => {
  it('el componente existe, usa el título, el cuerpo y el CTA "Volver a Hoy"', async () => {
    expect(existsSync(blockedPath), 'falta ParqBlocked.tsx').toBe(true);
    if (!existsSync(blockedPath)) return;
    const { ParqBlocked } = await import('../components/assessment/ParqBlocked');
    const html = renderToStaticMarkup(<ParqBlocked locale="es" />);
    expect(html).toContain(DICT['assessment.parq.blockedTitle']);
    expect(html).toContain(DICT['assessment.parq.blockedBody']);
    expect(html).toContain('Volver a Hoy');
    expect(html).toContain('href="/es/dashboard"');
    expect((html.match(/min-h-\[56px\]/g) ?? []).length).toBe(1);
  });

  it('el dashboard muestra el bloqueo cuando llega parq=blocked', () => {
    const src = read(dashboardPath);
    expect(src).toMatch(/searchParams/);
    expect(src).toContain("parq === 'blocked'");
    expect(src).toContain('ParqBlocked');
  });
});

describe('c3d — i18n simétrico ES/EN', () => {
  const es = JSON.parse(read(resolve(root, 'messages/es.json')));
  const en = JSON.parse(read(resolve(root, 'messages/en.json')));

  it('las claves nuevas existen en ambos idiomas', () => {
    for (const key of ['questionOf', 'blockedTitle', 'blockedBody', 'blockedCta']) {
      expect(es.assessment.parq[key], `ES parq.${key}`).toBeTruthy();
      expect(en.assessment.parq[key], `EN parq.${key}`).toBeTruthy();
    }
    expect(Object.keys(es.assessment.parq).sort()).toEqual(Object.keys(en.assessment.parq).sort());
  });

  it('sentence case: el texto no va en mayúsculas ni con sí/yes gritado', () => {
    for (const value of [es.assessment.parq.description, en.assessment.parq.description, es.assessment.parq.blockedBody, en.assessment.parq.blockedBody]) {
      expect(value).not.toBe(value.toUpperCase());
      expect(value).not.toMatch(/\bSÍ\b|\bYES\b/);
      expect(value).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it('el CTA de vuelta existe y no está en inglés en ES', () => {
    expect(es.assessment.parq.blockedCta).toBe('Volver a Hoy');
    expect(en.assessment.parq.blockedCta).not.toBe(es.assessment.parq.blockedCta);
  });
});
