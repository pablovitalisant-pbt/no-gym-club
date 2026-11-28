import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const DICT: Record<string, string> = {
  'assessment.next': 'Siguiente',
  'assessment.back': 'Atrás',
  'assessment.errorTitle': 'Revisa estos datos',
  'assessment.profile.charCount': '{count}/300',
  'assessment.equipment.title': 'Equipamiento disponible',
  'assessment.equipment.hint': 'Selecciona todo el equipamiento al que tienes acceso.',
  'assessment.equipment.required': 'Elige al menos un equipo para continuar.',
  'assessment.equipment.bodyweight': 'Peso corporal',
  'assessment.equipment.bar': 'Barra de parque',
  'assessment.equipment.ground': 'Suelo',
  'assessment.equipment.wall': 'Muro / Pared',
  'assessment.health.title': 'Salud y limitaciones',
  'assessment.health.hint': 'Marca las zonas con molestias o lesiones.',
  'assessment.health.knees': 'Rodillas',
  'assessment.health.lower_back': 'Zona lumbar',
  'assessment.health.shoulders': 'Hombros',
  'assessment.health.wrists': 'Muñecas',
  'assessment.health.hips': 'Caderas',
  'assessment.health.other': 'Otra',
  'assessment.health.notes': 'Notas (opcional, máx. 300 caracteres)',
  'assessment.health.notesPlaceholder': 'Cuéntanos algo más.',
  'assessment.cardio.title': 'Cardio',
  'assessment.cardio.hint': '¿Quieres incluir cardio en tu programa?',
  'assessment.cardio.none': 'Ninguno',
  'assessment.cardio.noneDesc': 'Solo fuerza con peso corporal.',
  'assessment.cardio.light': 'Suave',
  'assessment.cardio.lightDesc': 'Caminatas o trote muy liviano.',
  'assessment.cardio.moderate': 'Moderado',
  'assessment.cardio.moderateDesc': 'Trote continuo o intervalos.',
  'assessment.cardio.intense': 'Intenso',
  'assessment.cardio.intenseDesc': 'HIIT o trabajo de alta intensidad.',
};

vi.mock('next-intl', () => ({
  useTranslations: (ns: string) => (key: string, vals?: Record<string, unknown>) =>
    (DICT[`${ns}.${key}`] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vals?.[k] ?? '')),
}));

import { EquipmentStep } from '../components/assessment/EquipmentStep';
import { HealthStep } from '../components/assessment/HealthStep';
import { CardioStep } from '../components/assessment/CardioStep';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(p, 'utf-8');
const stepPath = (name: string) => resolve(root, `components/assessment/${name}.tsx`);
const FILES = ['EquipmentStep', 'HealthStep', 'CardioStep'];
const noop = () => {};

function nextDisabled(html: string): boolean {
  const i = html.indexOf('Siguiente');
  if (i < 0) return false;
  const tag = html.slice(html.lastIndexOf('<button', i), html.indexOf('</button>', i)).split('>')[0];
  return /\sdisabled(=|\s|$)/.test(tag);
}

function equipment(value: string[] = []) {
  return renderToStaticMarkup(<EquipmentStep equipment={value} onToggle={noop} onBack={noop} onNext={noop} />);
}

function health(notes = '') {
  return renderToStaticMarkup(
    <HealthStep limitations={[]} onToggle={noop} notes={notes} onNotesChange={noop} onBack={noop} onNext={noop} />,
  );
}

function cardio() {
  return renderToStaticMarkup(<CardioStep value="none" onChange={noop} onBack={noop} onNext={noop} />);
}

describe('c3c — equipo/salud/cardio sin uppercase y con un solo radio', () => {
  it.each(FILES)('%s no usa uppercase ni radios mezclados', (name) => {
    const raw = read(stepPath(name));
    expect(raw).not.toContain('uppercase');
    expect(raw).not.toMatch(/rounded-(?:sm|md|lg|xl|full)\b/);
  });
});

describe('c3c — tarjetas de selección con aria y objetivo táctil ≥48 px', () => {
  it('equipo: 4 casillas nativas dentro de su etiqueta y tarjeta de 56 px', () => {
    const html = equipment();
    expect((html.match(/<input type="checkbox"/g) ?? []).length).toBe(4);
    expect((html.match(/<label/g) ?? []).length).toBe(4);
    expect((html.match(/rounded border p-4 min-h-\[56px\]/g) ?? []).length).toBe(4);
  });

  it('salud: 6 casillas nativas dentro de su etiqueta y tarjeta de 56 px', () => {
    const html = health();
    expect((html.match(/<input type="checkbox"/g) ?? []).length).toBe(6);
    expect((html.match(/<label class="relative cursor-pointer">/g) ?? []).length).toBe(6);
    expect((html.match(/rounded border p-4 min-h-\[56px\]/g) ?? []).length).toBe(6);
  });

  it('cardio: 4 radios nativos y tarjetas de 56 px', () => {
    const html = cardio();
    expect((html.match(/<input type="radio"/g) ?? []).length).toBe(4);
    expect((html.match(/rounded border p-4 min-h-\[56px\]/g) ?? []).length).toBe(4);
  });

  it('el estado seleccionado no depende solo del color (borde 2)', () => {
    for (const name of FILES) expect(read(stepPath(name)), name).toContain('border-2');
  });
});

describe('c3c — sin equipamiento no avanza y lo explica', () => {
  it('con 0 equipos muestra el mensaje y bloquea Siguiente', () => {
    const html = equipment();
    expect(html).toContain('Elige al menos un equipo para continuar.');
    expect(nextDisabled(html)).toBe(true);
  });

  it('con equipamiento elegido no hay mensaje y Siguiente queda habilitado', () => {
    const html = equipment(['bar']);
    expect(html).not.toContain('Elige al menos un equipo para continuar.');
    expect(nextDisabled(html)).toBe(false);
  });
});

describe('c3c — notas de salud: 300 caracteres con contador', () => {
  it('limita a 300 y muestra el contador enlazado al campo', () => {
    const html = health('hola');
    expect(html).toContain('maxLength="300"');
    expect(html).toContain('4/300');
    expect(html).toContain('id="limitations-notes-count"');
    expect(html).toContain('aria-describedby="limitations-notes-count"');
  });
});

describe('c3c — diseño: tokens, sin paleta en duro, un CTA primario', () => {
  it.each(FILES)('%s usa solo tokens', (name) => {
    const raw = read(stepPath(name));
    expect(raw).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(raw).not.toContain('brutalist-border');
    expect(raw).not.toMatch(
      /\b(?:text|bg|border|from|to)-(?:red|blue|green|gray|grey|slate|zinc|neutral|stone|orange|amber|yellow|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
    );
  });

  it.each(FILES)('%s tiene exactamente un variant="primary"', (name) => {
    expect((read(stepPath(name)).match(/variant="primary"/g) ?? []).length).toBe(1);
  });
});

describe('c3c — i18n simétrico y sin inglés en ES', () => {
  const es = JSON.parse(read(resolve(root, 'messages/es.json')));
  const en = JSON.parse(read(resolve(root, 'messages/en.json')));

  it('el mensaje de equipo obligatorio existe en ambos idiomas', () => {
    expect(es.assessment.equipment.required).toBeTruthy();
    expect(en.assessment.equipment.required).toBeTruthy();
    expect(Object.keys(es.assessment.equipment).sort()).toEqual(Object.keys(en.assessment.equipment).sort());
  });

  it('sentence case, sin emoji y ES no copia el texto EN', () => {
    const value: string = es.assessment.equipment.required;
    expect(value).not.toBe(value.toUpperCase());
    expect(value).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(value).not.toBe(en.assessment.equipment.required);
  });
});
