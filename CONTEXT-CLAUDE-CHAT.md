# CONTEXT-CLAUDE-CHAT.md — No Gym Club

Contexto para el Director Técnico. Versión compacta (2026-11-21). El historial de slices v1 (Slice 1a … UI-8, Bugs #1–#8) está en git (`git show ab2ba60:CONTEXT-CLAUDE-CHAT.md`) y en BUGS.md.

## Proyecto

App de calistenia ("La calle es mi gimnasio"), bilingüe ES/EN, multi-tenant. **Pivote v2 (2026-11-21):** de "sesión diaria generada por IA" a **programa de 12 semanas en 3 fases de 4**, generado fase por fase y personalizado con los logs. Detalle y backlog: PRD.md §10. Referencia funcional: repo `pablovitalisant-pbt/calistenia` (app que Pablo usa). Fuente bibliográfica: *Overcoming Gravity* (Steven Low) — se usa parafraseado en el corpus, nunca texto literal.

## Stack

Next.js 14 App Router + TS + Tailwind · Supabase (Auth, Postgres+RLS, Storage, pgvector) · DeepSeek `deepseek-flash` (thinking activo, maxTokens 8192, ver Bug #4) · Embeddings NVIDIA NIM `nv-embedqa-e5-v5` (1024d) · next-intl · Vercel.

Diseño: dirección C "Marcador" aprobada por Pablo 2026-11-27; tokens, mapa de pantallas y reglas en DESIGN.md (manda). D2 aplicado (fondo 16 17 19, acento 242 106 27 oscuro / 194 65 12 claro, radio 1rem). Inter, lucide-react.

## Operación (Modo PowerShell)

- Prompts y logs en `..\_dt\` (fuera del repo). Base del Programador: `_dt\prompts\_base.md`.
- Lanzar Programador: `& C:\Users\pablo\Documents\no-gym-club\_dt\prog.ps1 -Name <n> [-Fase A|BCD|DEBUG] -Detach`.
  - `auto`: **claude-deep** en horario económico de DeepSeek; **Codex** (`gpt-reserve`, low) en horario caro (01:00–04:00 y 06:00–10:00 UTC, lun–vie; fines de semana y feriados chinos son económicos). Regla de Pablo 2026-11-21.
  - Se pueden usar en paralelo: deep programa el slice N mientras Codex hace QA/verificación del N-1.
- **Ahorro de tokens (regla de Pablo):** prompts cortos que apuntan a archivos, contratos acotados, reportes ≤8 líneas, verificación con salida resumida; el DT lee `git diff --stat` antes de abrir diffs.
- Consultas/actualizaciones de datos: scripts Node en `_dt\scripts\` con la service role key de `.env.local` (ejecutar con cwd = repo). No hay Supabase CLI ni psql instalados; DDL pendiente de definir vía conexión Postgres (`supabase_pass`).
- **No hay base de datos de prueba:** local y producción usan el mismo proyecto Supabase. Todo cambio de datos con respaldo previo en `_dt\backups\`.
- Commits: solo el DT, desde PowerShell de Windows (en el shell Linux de la sesión git no puede borrar locks).

## Estado (2026-11-22 01:45)

- **v2 en producción (https://no-gym-club.vercel.app, deploy f126321, 2026-11-22)** (último commit: ver `git log`). Backlog PRD §10.6 ítems 1–10 hechos; 11 (videos) pendiente.
- Migraciones 0010–0012 aplicadas en Supabase (proyecto `jvfwnddijgwgokmjagpi`, vía conector Supabase). Corpus: 50 + 38 (Overcoming Gravity). Embeddings: `nvidia/nemotron-3.5-embed-1b` 1024d (Bug #9).
- QA Fase E (Codex) con excepción de base compartida (Opción A): assessment, plan (crear/navegar/completar/calendario/sesión) y modo de corrido en PASA tras fixes. QA-REGISTRO sin pendientes abiertos.
- Ponytail audit 2026-11-22: contador 0. Diferidos: borrar pipeline v1 (generate-session, build-session-prompt, flag ai_session_generation) DESPUÉS del release; refactor session-runner (780 L) y assessment-form; casts `as unknown as`; timezone del usuario (#16); trigger de integridad plan_id (#18); advisors Supabase (search_* SECURITY DEFINER ejecutables por anon, extensión vector en public, leaked password protection) — preexistentes.
- Release hecho con aprobación de Pablo (02:07, sin UAT local: app sin usuarios reales). Pendiente: configurar humoProd en qa-entorno.json para qa-prod.ps1. Flags a encender en `config/feature-flags.json` para el release: `training_plan_v2`, `plan_session_runner`, `continuous_session_mode`, `phase_generation_evidence_adjustment`. Sin variables de entorno nuevas. Luego push a main (Vercel despliega) y humo de producción.
- Cuentas QA: `qa.extremo@nogym.test`, `qa.intermedio@nogym.test`, `qa.nuevo@nogym.test` (contraseñas en `_dt\qa\cuentas.json`, se regeneran con `qa-preparar`).


## Estado 2026-11-22 11:30

- En producción (último deploy `d61c12b`+docs): v2 completo + legibilidad (v2-14), tests físicos v2 (v2-13), dashboard claro (v2-15), sin "(male)" (v2-16), nivel por indicadores y "Rehacer mi programa" (v2-18), mensajes de espera (v2-19), tema claro/oscuro (v2-20), configuración con foto/nombre (v2-21), comunidad etapa 1 (v2-22) y etapa 2 solicitudes + chat realtime (v2-23a/b/c). Migraciones aplicadas hasta 0015.
- GIFs: 21 restaurados tras revisión visual (plan de Pablo); el resto del catálogo con placeholder (`_dt/gifs/revision-2026-11-22.md`). Videos propios/IA: backlog.
- **Etapa 3 de comunidad (entrenar juntos) postergada por Pablo** hasta que pruebe lo construido.
- Cuentas QA extremo/intermedio tienen perfil público en Santiago (Ñuñoa/Providencia) para pruebas de comunidad.
- Costo DeepSeek de la sesión ≈ USD 95.
- Pendientes técnicos: borrar pipeline v1 de generación diaria; refactor session-runner (~800 L) y assessment-form; timezone del usuario; trigger de integridad plan_id; advisors Supabase (search_* ejecutables por anon, vector en public, leaked password protection); humoProd en qa-entorno.json; umbrales de nivel (qa.intermedio queda beginner).

## Estado 2026-11-24 10:15

- En produccion (deploy 93b7113): v2-24 (hero movil, CLUB legible, boton Entrar/registro, placeholder i18n), v2-25 (base shadcn/ui en components/shadcn, lib/utils cn con extendTailwindMerge), v2-26 (Bug #12: Button une clases con cn; botones del dashboard ya con estilo). Flags landing_hero_mobile_bar y shadcn_ui en true.
- deep.ps1 (semilla): Fase A ahora bloquea Edit/Write/MultiEdit/NotebookEdit/Bash (respaldo deep.ps1.bak-2026-11-24).
- Pendientes: ponytail audit (contador +3); humoProd en qa-entorno.json; BUGS.md #13 (error de login en ingles, peso de letra de botones, cabecera que tapa el paso en assessment, padding 320 px, pie de auth); componentes de 21st.dev (heatmap, temporizador, stepper) sobre la base shadcn; imagen de las tarjetas del bento.

## Estado 2026-11-25 00:xx UTC (21:xx Chile)
- Release v3 del motor de sesion publicado (push a main): pantalla de descanso propia, reps serie a serie, modo Auto/Manual, controles legibles, resumen con tarjetas de reps, RPE grande, pantalla final "Sesion guardada" y reanudacion (flag session_done_screen=true). Audit v3 corregido. Contador ponytail: 0.
- Pendientes: refactor session-runner.tsx (914 L); BUGS.md #13; humoProd en qa-entorno.json; Fase E sin simulacion de red (QA-02 offline); 4 archivos untracked ajenos (scripts/import-exercisedb-bodyweight.ts, scripts/seed-corpus-json.ts, supabase/corpus.json, supabase/seed-corpus-embeddings-clean.sql). Programador en horario caro de DeepSeek: sonnet (deep.ps1 -Programador sonnet).

## Estado 2026-11-27 20:50 Chile (etapa de diseño, PBRAVOT-DISENO.md sección 7)
- Diagnóstico de UI hecho (pantallas saturadas, flujo poco claro, 5 pestañas sin jerarquía). Pablo eligió la dirección C. DESIGN.md escrito.
- Pendiente de Pablo: confirmar la reorganización a 4 pestañas (Hoy, Programa, Progreso, Comunidad; Ejercicios dentro de Programa; Reporte dentro de Progreso). Hasta entonces ningún ciclo cambia la navegación.
- Plan: D1 (colores en duro a tokens, sin cambio visual) → D2 (aplicar valores C a globals.css) → pantallas en orden: Hoy, motor de sesión, evaluación, ejercicios, comunidad, progreso+reporte, configuración, landing y acceso.


## Estado 2026-11-28 (rediseno C completo)
- Navegacion de 4 pestanas (Hoy, Programa, Progreso, Comunidad) y las 8 pantallas rediseñadas (ciclos D2, C1-C10), commits locales hasta c10, sin push ni deploy.
- Sin feature flags nuevas ni ramas legacy; rollback = revertir el slice.
- Verificacion: 1360 tests, build y diseno OK.
- Pendiente: revisar EN y escritorio oscuro; para publicar, Senal 3 (ponytail audit, humo, diff de env, UAT de Pablo).

## Estado 2026-11-29 (en produccion)
- Rediseno C, Senal 3 y c9-c14 desplegados en main (8c010c5). Migracion 0016 aplicada. maxDuration 300 (generate-phase medido 59 s). Cabeceras de seguridad activas. EN y escritorio oscuro revisados.
- Registro: Confirm email APAGADO en Supabase (temporal) porque el SMTP por defecto solo envia a miembros del equipo (2/hora). Reabrir cuando Pablo defina dominio: Resend + SMTP en Supabase + encender Confirm email + probar registro. Pablo lo vera en el futuro (no hoy ni manana).

## Pendientes abiertos
- Zona horaria del usuario (requiere migracion y captura del dato; atribucion de dia mal en Chile).
- Content-Security-Policy (necesita QA visual completo).
- Recuperacion de contrasena (depende de dominio/SMTP).
- Comparar variables de entorno de Vercel (la CLI no accede al proyecto).
- Clave NVIDIA caduca 2027-01-01 (Pablo decidio dejarla).
- 23 flags en true sin kill switch en caliente (rollback = redeploy).
- Medios sin tocar: ver _dt\logs\senal3-audit.md.
- Videos de ejercicios con IA: ver "Traspaso" abajo.

## Traspaso a otra cuenta de Claude (2026-11-29 06:45 Chile)

**Rol:** el Director Tecnico opera al Programador en Modo PowerShell (deep.ps1 / verificar.ps1; prompts en ..\_dt\prompts, logs en ..\_dt\logs). No escribe codigo de producto. Commits solo del Director, tras verificacion propia en verde. DeepSeek NO en 01-04 y 06-10 UTC lun-vie (fin de semana ok).

**Produccion:** main = 8c010c5 + 2 commits de docs locales sin subir (7b1db8a, 81786d6). Prod: https://no-gym-club.vercel.app. Vercel despliega main a produccion por la integracion con GitHub: NO empujar a main sin decision de Pablo (docs-only tambien redeploya). Para previews: subir una rama distinta (el preview queda tras el login de Vercel de pablos-projects; la CLI de Vercel de este PC esta con otra cuenta, mbatarce-4667, sin acceso al proyecto).

**Base de datos:** Supabase jvfwnddijgwgokmjagpi (compartida; el conector MCP de Supabase solo ve el proyecto santo-tiago: NO usar). Para tocar la DB: service role en .env.local via scripts node. Migracion 0016 aplicada (verificada). Cuentas de prueba qa.*@nogym.test: se crean con .pbravot/qa-preparar.mjs (exige PBRAVOT_QA_DIR y QA_EXCEPCION_PRODUCCION=pablo-2026-11-21) y se BORRAN al terminar (hoy no existe ninguna). Hoy hay 5 usuarios reales.

**Registro de usuarios:** "Confirm email" esta APAGADO en Supabase (parche temporal; el SMTP por defecto solo envia a miembros del equipo, 2/hora). Pablo decidira el dominio mas adelante ("no hoy ni manana"): entonces Resend como SMTP + encender Confirm email + probar registro. No insistir antes.

**Hecho (c9-c14 y release):** rediseno C completo, Senal 3 hecha (ponytail-audit en _dt\logs\senal3-audit.md), maxDuration 300 (generate-phase medido 59 s), CAS en generate-phase, cabeceras de seguridad, errores genericos al cliente, i18n anidada, lint con cero warnings, EN y escritorio oscuro revisados.

**Pendientes abiertos:** zona horaria del usuario (migracion + captura; decision de Pablo; SQL lo aplica Pablo en el SQL Editor), CSP (necesita QA visual), recuperacion de contrasena (depende del dominio), comparar variables de entorno de Vercel (sin acceso), clave NVIDIA caduca 2027-01-01 (Pablo la deja asi), 23 flags en true sin kill switch (rollback = redeploy), datos flojos del catalogo (muscle_groups de push-up=triceps, inverted-row=biceps).

**En curso: videos de ejercicios con IA (Flow + Vibes).** Material en docs\videos-ejercicios\ (README, piloto\flow-tanda-01.txt, prompts-animacion.txt, revision.md). Tecnica: icm-contenido CALIBRACION hallazgos 25/29/30 (una instruccion en Flow, primera imagen como referencia; plan B Personaje de Flow). Catalogo: 319 ejercicios activos, solo 21 con gif. Piloto de 5: push-up, squat-to-overhead-reach, inchworm, inverted-row, front-plank-with-twist (10 imagenes A/B). SIGUIENTE: Pablo pega flow-tanda-01.txt en un proyecto nuevo de Flow (9:16, x1, Nano Banana Pro) y deja el ZIP en Documents\no-gym-club\_dt\videos-ejercicios\flow\; luego revisar consistencia (cuadros E1A..E5B), preparar la tanda de Vibes (5 imagenes A, modo Marco a Video, 720p, 4 variantes en _dt\videos-ejercicios\vibes\), revisar clips con revision.md y recien despues un slice pBravoT para subir gifs a Storage y exercises.gif_url (con aprobacion de Pablo). Ningun clip entra a la app sin visto bueno de Pablo.

**Comunicacion con Pablo:** espanol, directo, sin verborrea; cuando pide pasos, solo los pasos exactos; no usar el widget ask_user_input.