# DESIGN.md — No Gym Club

Documento de diseño del proyecto. Manda sobre cualquier decisión visual. Protocolo: `~/.claude/PBRAVOT-DISENO.md`. Guía: `~/.claude/diseno/INDICE.md` (guía principal: `guia-de-diseno-ui-ux.md`).
Estado: dirección C aprobada por Pablo el 2026-11-27. Los tokens de abajo son el DESTINO; el código actual todavía tiene los valores anteriores hasta que se aplique el slice D2.

## Dirección visual (aprobada por Pablo)

- **Nombre:** C · Marcador. Oscuro por defecto, redondeado, sin bordes pesados, números grandes como jerarquía, el acento naranja solo en la acción principal y en el estado activo.
- **Por qué:** el problema declarado de la app es exceso de elementos por pantalla y flujo poco claro. Se baja el ruido (menos bordes, sin mayúsculas, un solo CTA) conservando la identidad oscura + naranja del manifiesto ("disciplina por sobre motivación, progreso brutal y silencioso").
- **Referencias:** Pablo no nombró productos de referencia. La referencia es el mockup de la pantalla "Hoy" mostrado y aprobado en el chat del 2026-11-27, y el patrón [Guía 4.13 Personalización según comportamiento: plan del día para el usuario recurrente].
- **Plataforma principal:** móvil (ancho de referencia 390 px). Escritorio es secundario: columna principal de dos tercios, ancho máximo 1020 px [Guía 2.2].
- **Temas:** oscuro (por defecto) y claro, ambos soportados por `[data-theme]` en `app/globals.css`; el selector de tema de Configuración se mantiene.

## Tokens (única fuente de color, tipografía, espaciado, radio)

Archivo: `app/globals.css` (variables `--c-*` como triple RGB) + `tailwind.config.ts` (mapeo a clases). Prohibido cualquier color fuera de ese archivo.

### Color (valores destino)

| Rol (variable) | Oscuro | Claro |
|---|---|---|
| `--c-background` | 16 17 19 | 244 243 240 |
| `--c-surface-900` (hundido) | 16 17 19 | 236 234 229 |
| `--c-surface` / `--c-surface-800` (tarjeta) | 27 28 31 | 255 255 255 |
| `--c-surface-700` (elevado / relleno de control) | 38 39 43 | 236 234 229 |
| `--c-border` y `--c-outline` (divisor suave) | 38 39 43 | 226 224 217 |
| `--c-outline-variant` | 52 53 58 | 214 211 203 |
| `--c-input` (borde de controles, ≥3:1) | 112 114 120 | 128 125 118 |
| `--c-text-primary`, `--c-on-surface`, `--c-on-background` | 242 242 242 | 26 26 26 |
| `--c-text-muted`, `--c-on-surface-variant` | 142 144 150 | 94 91 85 |
| `--c-accent`, `--c-primary`, `--c-primary-container`, `--c-ring` | 242 106 27 | 194 65 12 |
| `--c-on-primary` (texto sobre el acento) | 16 17 19 | 255 255 255 |
| `--c-error` / `--c-destructive` | 255 99 99 | 185 28 28 |
| `--c-on-error` (texto sobre error/destructive) | 16 17 19 | 255 255 255 |
| `--c-success` | 74 222 128 | 22 128 61 |

Los tokens del reproductor (`--c-rest-*`, `--c-control-*`) no cambian hasta el ciclo del motor de sesión.

**Contraste verificado (calculado, WCAG):** texto principal sobre fondo 16,9:1 oscuro / 15,7:1 claro; texto atenuado sobre fondo 5,9 / 6,1 y sobre tarjeta 5,3 / 6,8; acento sobre fondo 6,2 / 4,7; texto sobre botón de acento 6,2 / 5,2; texto sobre error (on-error) 6,5 / 6,5; error sobre fondo 6,5 / 5,8; éxito 10,8 / 4,5; borde de controles sobre fondo 3,9 / 3,7. El divisor suave (1,5:1) es solo decorativo: nunca delimita un control [Guía 2.5, 2.11].
Un solo color de acción (naranja). El color nunca es la única señal [Guía 2.5].

### Tipografía

- Una familia: Inter. Roles con tamaños `text-*` ya definidos en `tailwind.config.ts`; destino de la escala:
  - número protagonista: 56 px / 1 / 700, `tabular-nums`
  - headline-lg 28 (24 en móvil estrecho) / 1,2 / 700; headline-md 22 / 1,25 / 600
  - title 18 / 1,3 / 600; body 16 / 1,5 / 400; label 14 / 1,2 / 500 (mínimo en etiquetas de componentes)
- **Mayúscula de oración** en botones, títulos, etiquetas y chips; no MAYÚSCULAS ni `uppercase` salvo el wordmark "NO GYM CLUB" [Guía 2.4].
- El valor pesa más que su etiqueta: valor grande, etiqueta pequeña y secundaria [Guía 2.1].
- Números que cambian (cronómetros, contadores): `tabular-nums` [Guía 2.4].

### Espaciado, radio, elevación

- Espaciado: escala de 8 px (4, 8, 12, 16, 24, 32, 40, 48); los tokens `xs/sm/md/lg/xl/base/gutter` ya existen. Solo valores de la escala [Guía 2.3]. Entre elementos del mismo grupo 8; entre grupos 24.
- Radio: uno solo, **16 px** (`--radius: 1rem`) para botones, inputs y tarjetas; chips y segmentados en píldora; avatares en círculo; nada más [Guía 2.7].
- Elevación: sin sombras. La jerarquía se logra con el escalón de superficie (fondo → tarjeta → elevado) y el espacio, no con bordes ni sombras [Guía 2.1, 2.6].
- Objetivos táctiles ≥ 48 px, separación ≥ 8 px [Guía 2.11]. Margen lateral móvil 16 px (token `margin-mobile`).

## Estructura y flujo (decisión de producto)

Problema declarado por Pablo: pantallas saturadas y flujo poco claro. Principios, ya aprobados con la dirección: una acción principal por pantalla [Guía 3.2]; lo secundario se ve secundario o se oculta tras divulgación progresiva [Guía 5.16]; la evaluación es un flujo enfocado sin barra inferior.

**Navegación (confirmada por Pablo el 2026-11-27):** 4 pestañas — Hoy (`/dashboard`), Programa (`/program`, activa también en `/exercises`), Progreso (`/progress`, activa también en `/weekly-report`) y Comunidad (`/community`). Ejercicios es la biblioteca dentro de Programa; el Reporte se abre desde Progreso; Ajustes en la cabecera [Guía 3.1: 3–5 destinos]. Implementada en C1a; Hoy en C1b.

## Mapa de pantallas (rutas actuales; orden = orden de corrección por impacto)

| # | Pantalla (ruta) | Rol | Requisitos PRD | Patrón de la guía | Base de componentes |
|---|---|---|---|---|---|
| 1 | Hoy (`/dashboard`) | Usuario | R3, R4, R7 | [4.13 plan del día], [3.2 un CTA], [5.16] | shadcn Card/Button, tira de semana a mano |
| 2 | Motor de sesión (`/session/[id]`) | Usuario | R8 | [3.9 zona del pulgar], [3.9b progreso] | a mano (cronómetro); shadcn Button |
| 3 | Evaluación (`/assessment`, `/assessment/test`) | Usuario | R2 | [4.9 onboarding con progreso], [4.18 selección], [3.3 formularios] | shadcn Form/Input/RadioGroup |
| 4 | Ejercicios (`/exercises`, `/exercises/[slug]`) | Usuario | R1 | [3.6 filtros y chips], [3.8 tarjetas] | shadcn Sheet (filtros), Card |
| 5 | Comunidad (`/community/*`) | Usuario | C1–C5 | [3.16 listas], [3.11 estados vacíos] | shadcn List/Avatar/Sheet |
| 6 | Progreso y Reporte (`/progress`, `/weekly-report`) | Usuario | — | [2.1 valor sobre etiqueta], [3.11] | métricas a mano |
| 7 | Configuración (`/settings`) | Usuario | — | [3.3 formularios] | shadcn Form/Switch/Avatar |
| 8 | Landing y acceso (`/`, `/login`, `/signup`) | Visitante | R1 (auth) | [3.3 formularios], [3.13 errores] | shadcn Input/Button |

## Fuentes de componentes (en orden)

1. shadcn/ui (ya instalado en `components/shadcn`, `components.json`) — base de todo.
2. ReUI / Origin UI / Kibo UI — solo si falta una pieza (tablas, filtros); sin bloques pagos.
3. Magic UI — solo landing; nunca dentro de la app.
4. 21st.dev — inspiración. Todo componente instalado se adapta a los tokens; nunca se dejan colores propios del ejemplo.

## Reglas anti-slop del proyecto

Las de `PBRAVOT-DISENO.md` sección 5, más:
1. Cero colores en duro: ni hex/rgb/hsl, ni `bg-[#...]`, ni la paleta por defecto de Tailwind (`bg-green-500`, `text-white`, `bg-red-500`…). Solo clases de token.
2. Sin emojis (tampoco como placeholder de imagen). Íconos: lucide-react, mismo tamaño y grosor.
3. Sin `uppercase` en títulos, botones, chips ni etiquetas.
4. Una acción principal por pantalla; el resto, secundaria (ghost) o dentro de un menú/sheet.
5. Cada tema de una pantalla de varios pasos va en su propio paso; una pantalla no pasa de ~1,5 alturas de scroll en móvil salvo listas.
6. Todo texto visible sale de `messages/*.json` (es/en); nada de texto en inglés en la interfaz en español (p. ej. BEGINNER, PUSH, errores crudos).
7. Estados vacío / cargando / error / sin permiso diseñados; un estado vacío ofrece una acción [Guía 3.11].

## Plan de aplicación

- **D1 (sin cambio visual):** mover a tokens los colores en duro: 57 usos de la paleta por defecto de Tailwind en 19 archivos de UI y 6 literales hex de metadatos (centralizados en `lib/theme.ts`, único lugar permitido). Se parte en D1a (tokens, metadatos y test) y D1b (los 19 archivos). Los 8 tokens nuevos (`positive`, `negative`, `negative-soft`, `caution`, `info`, `cardio`, `finisher`, `scrim`) son transitorios: equivalen al color actual y se consolidan con `success`/`error`/`primary` al corregir cada pantalla. Criterio: `verificar.ps1` con `diseno=OK`.
- **D2 (visible, global):** poner los valores destino de la tabla en `globals.css`, radio único y escala tipográfica. Revisión visual del Director en móvil y escritorio, ambos temas.
- **Luego:** una pantalla por ciclo pBravoT (Fase A con Contrato de UI) en el orden del mapa.
