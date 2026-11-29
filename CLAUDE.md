# CLAUDE.md — No Gym Club

Documento operativo para Claude Code. Leer junto con `~/.claude/CLAUDE.md` (semilla global) y `PRD.md`.

---

## Stack decidido

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Estilos:** Tailwind CSS
- **Auth + DB + Storage:** Supabase (PostgreSQL con Row Level Security)
- **LLM:** DeepSeek Flash (`deepseek-flash`) vía SDK `openai` (endpoint compatible OpenAI)
- **RAG:** pgvector (extensión Supabase, vector(1024)) — tabla `sport_science_corpus` + función `search_corpus()`. Embeddings via NVIDIA NIM `nvidia/nemotron-3.5-embed-1b` con `dimensions: 1024` (endpoint `https://integrate.api.nvidia.com/v1`). Modelo y dimensión en `lib/nvidia/client.ts` (`EMBEDDING_MODEL`, `EMBEDDING_DIMENSIONS`).
- **i18n:** next-intl (ES default, EN secundario)
- **Deploy:** Vercel

> Usar `deepseek-flash` explícito. NO usar `deepseek-v4-flash`, `deepseek-chat` ni `deepseek-reasoner` (el legacy se depreca; los alias viejos, 2026-07-24).

---

## Comandos de desarrollo

```
npm run dev        # servidor de desarrollo
npm run build      # build de produccion
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run test       # vitest (unit)
npm run test:e2e   # playwright (e2e)
```

---

## Estructura de carpetas

```
no-gym-club/
├── app/
│   ├── [locale]/
│   │   ├── (auth)/          # login, signup
│   │   ├── (app)/           # rutas protegidas: dashboard, assessment, session, exercises, progress
│   │   └── page.tsx         # landing (manifiesto)
│   └── api/                 # route handlers (generar sesion, etc.)
├── components/
│   ├── ui/                  # primitivos (Button, Card, Badge, Input, Modal)
│   ├── exercise/
│   ├── session/             # SessionTimer, ExerciseLogger
│   ├── assessment/
│   └── layout/
├── lib/
│   ├── supabase/            # client.ts, server.ts, middleware.ts
│   ├── deepseek/            # client.ts (SDK openai apuntando a DeepSeek)
│   ├── nvidia/              # cliente de embeddings NVIDIA NIM
│   ├── prompts/             # construccion de prompts para generar sesiones
│   └── utils.ts
├── messages/                # es.json, en.json
├── supabase/                # schema.sql, seed.sql, migraciones
├── config/                  # feature-flags.json
├── data/                    # import del catalogo (free-exercise-db filtrado)
├── tests/
└── docs/
```

---

## Naming conventions

- Componentes: PascalCase (`SessionTimer.tsx`)
- Hooks: camelCase con prefijo `use` (`useRestTimer.ts`)
- Utilidades / libs: camelCase (`buildSessionPrompt.ts`)
- Rutas API: kebab-case (`/api/generate-session`)
- Tablas DB: snake_case plural (`workout_sessions`)
- Columnas DB: snake_case
- Campos bilingues: sufijo `_es` / `_en` (`name_es`, `name_en`)
- Feature flags: snake_case en `config/feature-flags.json`, default `false`

---

## Variables de entorno

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DEEPSEEK_API_KEY=
DEEPSEEK_BASE_URL=https://api.deepseek.com
NVIDIA_API_KEY=
```

- `FEATURE_FLAGS_PATH`: override opcional de la ruta del JSON de flags (tests); sin definir usa `config/feature-flags.json`.
- `FEATURE_<KEY>`: override de un flag por env (`true`/`false`); requiere redeploy para tomar efecto (no es hot-reload).

---

## Reglas del proyecto (PBT-IA)

- Contratos primero (Fase A), tests que rompen antes de implementar (Fase B), implementacion minima (Fase C), feature flag en false (Fase D).
- Cada slice: maximo 200 lineas. Si excede, proponer sub-slices.
- Cambios entregados como DIFF unificado por archivo.
- No tocar archivos fuera del alcance sin autorizacion.
- No hacer commits sin aprobacion explicita de Pablo.
- RLS obligatorio en todas las tablas con datos de usuario. Catalogo de ejercicios: lectura publica.
- Toda sesion generada pasa el screening PAR-Q antes de prescribir intensidad.

---

## Referencia al PRD

Toda decision de producto, alcance del MVP, fuentes de datos y zonas de riesgo viven en `PRD.md`. El backlog de slices se deriva del MVP definido ahi.

---

## Diseno de UI

Toda UI se disena y corrige segun `DESIGN.md` (direccion C aprobada 2026-11-27: tokens, mapa de pantallas, reglas anti-slop). Protocolo: `~/.claude/PBRAVOT-DISENO.md`; guias: `~/.claude/diseno/INDICE.md`. Cero colores en duro (solo clases de token), sin `uppercase`, un solo radio, un CTA por pantalla. Todo Contrato de UI cita reglas de la guia.

## Debugging

Protocolo en `~/.claude/skills/pbt-ia-debugging.md`

Se activa con: "hay un bug", "se rompio", "dejo de funcionar", "sigue pasando"

Registro: `BUGS.md` en la raiz del proyecto

## Entorno QA

- URL: `http://localhost:3123`
- Levantar: `npm run dev -- -p 3123`
- Preparar datos: `PBRAVOT_QA_DIR=..\\_dt\\qa node .pbravot/qa-preparar.mjs`
- Cuentas sintéticas: `qa.extremo@nogym.test` (52 años, limitaciones knees/lower_back, plan activo fase 0 desde `.pbravot/fixtures/fase0-extremo.json`), `qa.intermedio@nogym.test` (30 años, focus chest/shoulders, plan activo fase 0 desde `.pbravot/fixtures/fase0-intermedio.json`) y `qa.nuevo@nogym.test` (sin perfil ni plan). Las contraseñas se regeneran y escriben en `cuentas.json`, nunca se imprimen.
- Reiniciar datos: ejecutar el preparador; borra únicamente filas de esas cuentas filtradas por `user_id` y recrea sus perfiles/resultados/planes. Cada plan queda en `current_day_index 0`, sin días completados y con `start_level` fijo (`untrained_extreme` / `intermediate`); el fixture se valida (7 días, al menos 1 rest) antes de insertarlo.
- Excepción aprobada por Pablo el 2026-11-21: no existe base de pruebas; Fase E usa la base Supabase compartida con cuentas sintéticas. `guardas: []` y `QA_EXCEPCION_PRODUCCION=pablo-2026-11-21`.

---

## Rollback y flags

- Los flags de config/feature-flags.json se leen del bundle desplegado; cambiarlos (o FEATURE_<KEY> en Vercel) exige redeploy. No hay kill switch en caliente.
- Rollback = redeploy del commit anterior en Vercel (o git revert del slice y push a main).

## Correos de autenticacion

- El registro y el reset dependen del SMTP de Supabase Auth. El SMTP por defecto solo envia a miembros del equipo y esta limitado a 2 correos por hora; produccion requiere SMTP propio (Resend) con dominio verificado.
