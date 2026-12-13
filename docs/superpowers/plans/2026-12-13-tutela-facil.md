# TutelaFácil Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web app pública en AWS que guía a una persona, paso a paso y con voz, a generar una tutela de salud en PDF lista para radicar.

**Architecture:** Frontend React estático en Amplify Hosting. Backend serverless definido con AWS SAM: HTTP API de API Gateway → 4 Lambdas Node.js (entrevista, tutela, voz, transcribir) que usan Bedrock (Converse + tool use), Polly, Transcribe y un bucket S3 privado con borrado a 24 h. Sin base de datos; el estado del caso vive en el navegador.

**Tech Stack:** TypeScript, Node.js 22, AWS SDK v3, pdf-lib, Vitest, aws-sdk-client-mock, AWS SAM (esbuild), React 19 + Vite, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-13-tutela-facil-design.md`

## Global Constraints

- Región `us-east-1`. Todo el texto visible en español de Colombia, tuteo respetuoso, sin jerga.
- No persistir ni registrar datos personales: ningún `console.log` del body; S3 privado, lifecycle 1 día; URLs firmadas de 600 s.
- Modelo de Bedrock por variable de entorno `MODEL_ID` (parámetro SAM `ModelId`, default `us.amazon.nova-pro-v1:0`); cambiar a Claude no requiere tocar código.
- Límites de entrada: `relato` ≤ 2000 caracteres; cada respuesta ≤ 500; `/voz` texto ≤ 1500; body ≤ 20 KB → `400` con `{ error: string }` legible.
- Máximo 5 preguntas de seguimiento; con 5 respuestas la entrevista debe cerrar (`completo` o `no_aplica`).
- API Gateway throttling: rate 5, burst 10. CORS abierto a `*` (no hay cookies ni auth).
- Polly: `VoiceId: "Lupe"`, `Engine: "neural"`, MP3. Transcribe: `LanguageCode: "es-US"`, `MediaFormat: "webm"`.
- Accesibilidad: texto base ≥ 20 px, contraste AA, botones ≥ 48 px, foco visible, `aria-live="polite"` en mensajes, una decisión por pantalla, botón 🔊 en cada pantalla.
- Pie del PDF exacto: "Documento generado con orientación automatizada; revísalo antes de firmar."
- Aviso en bienvenida exacto: "Te orientamos; no reemplazamos a un abogado."

## Review Focus

- Bedrock responde sin `toolUse` o con JSON que no cumple el esquema → `502 { error: "No pudimos entender la respuesta. Intenta de nuevo." }`, y el frontend muestra botón Reintentar (tests en Task 3 y Task 4).
- La persona responde "no sé" a todo → tras 5 respuestas se fuerza el cierre (test en Task 3).
- Tildes y eñes (`José Muñoz`, `Bogotá`) deben salir en el PDF sin lanzar error de codificación de pdf-lib (test en Task 2).
- Micrófono denegado o Transcribe tarda > 20 s → el frontend cae al dictado del navegador o a escribir, sin bloquear el flujo (test en Task 8).
- Caso que no es de salud/EPS (p. ej. "me despidieron del trabajo") → `no_aplica` con orientación (test en Task 3).

## File Structure

```
backend/
  package.json, tsconfig.json, vitest.config.ts, template.yaml, samconfig.toml
  src/shared/http.ts        # parseBody, ok, fail, HttpError, CORS headers
  src/shared/bedrock.ts     # callTool(): Converse con un tool forzado → objeto validado
  src/shared/types.ts       # Caso, DatosPersona, Redaccion, TutelaDoc
  src/entrevista/prompt.ts  # system prompt + tool schema de la entrevista
  src/entrevista/handler.ts
  src/tutela/plantilla.ts   # buildTutelaDoc() puro
  src/tutela/pdf.ts         # renderPdf() puro
  src/tutela/handler.ts
  src/voz/handler.ts
  src/transcribir/handler.ts
  tests/*.test.ts
frontend/
  (Vite React TS) src/api.ts, src/flujo.ts (reducer), src/demo.ts,
  src/components/{Escuchar,EntradaVoz,BotonGrande,Paso}.tsx,
  src/pantallas/{Bienvenida,QuePaso,Preguntas,Datos,Revision,Listo,NoAplica}.tsx,
  src/App.tsx, src/index.css, tests/*.test.ts(x)
amplify.yml, README.md, docs/arquitectura.png
```

---

### Task 1: Repo y utilidades HTTP del backend

**Files:**
- Create: `.gitignore`, `backend/package.json`, `backend/tsconfig.json`, `backend/vitest.config.ts`, `backend/src/shared/http.ts`, `backend/src/shared/types.ts`
- Test: `backend/tests/http.test.ts`

**Interfaces:**
- Produces:
  - `class HttpError extends Error { status: number }`
  - `parseBody<T>(event: APIGatewayProxyEventV2): T` — lanza `HttpError(400, "Solicitud inválida")` si no hay body, no es JSON o supera 20 KB.
  - `ok(body: unknown): APIGatewayProxyResultV2` (200, JSON, CORS) · `fail(err: unknown): APIGatewayProxyResultV2` (usa `status` de HttpError, si no 500 con "Algo salió mal. Intenta de nuevo.")
  - `types.ts`: `Categoria = "medicamento"|"cita"|"procedimiento"|"otro"`; `Caso { categoria; servicio: string; eps_conducta: string; fecha_inicio_aprox: string; tiene_orden_medica: boolean; diagnostico?: string; urgente: boolean; resumen_sencillo: string }`; `DatosPersona { nombre; cedula; ciudad; eps; direccion?; correo? }`; `Redaccion { hechos: string[]; pretensiones: string[] }`; `TutelaDoc { titulo: string; secciones: { titulo: string; parrafos: string[] }[]; pie: string }`.

- [ ] **Step 1:** `git init`, `.gitignore` con `node_modules`, `.aws-sam`, `dist`, `.env*`, `samconfig.local.toml`. `npm init` en `backend/`, deps: `@aws-sdk/client-bedrock-runtime @aws-sdk/client-polly @aws-sdk/client-transcribe @aws-sdk/client-s3 @aws-sdk/s3-request-presigner pdf-lib`; devDeps: `typescript vitest aws-sdk-client-mock @types/aws-lambda @types/node esbuild`. Script `"test": "vitest run"`.
- [ ] **Step 2: Tests que fallan** en `http.test.ts`: `parseBody` con body JSON válido devuelve el objeto; con `"{malo"` lanza status 400; con body de 21 000 chars lanza 400; con `isBase64Encoded: true` decodifica; `ok({a:1})` tiene `statusCode 200` y header `access-control-allow-origin: *`; `fail(new HttpError(400,"x"))` → 400 `{"error":"x"}`; `fail(new Error("secreto"))` → 500 y el body NO contiene "secreto".
- [ ] **Step 3:** `npm test` → FAIL (módulo no existe).
- [ ] **Step 4:** Implementar `http.ts` y `types.ts`.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `feat(backend): utilidades HTTP y tipos`.

### Task 2: Plantilla y PDF de la tutela

**Files:**
- Create: `backend/src/tutela/plantilla.ts`, `backend/src/tutela/pdf.ts`
- Test: `backend/tests/plantilla.test.ts`, `backend/tests/pdf.test.ts`

**Interfaces:**
- Consumes: `Caso`, `DatosPersona`, `Redaccion`, `TutelaDoc` (Task 1)
- Produces: `buildTutelaDoc(caso: Caso, datos: DatosPersona, red: Redaccion, fecha: Date): TutelaDoc`; `anexosPara(caso: Caso): string[]`; `renderPdf(doc: TutelaDoc): Promise<Uint8Array>`; `docATexto(doc: TutelaDoc): string`

Secciones en orden (títulos exactos): "Señor(a) Juez de la República (Reparto)", "Accionante", "Entidad accionada", "Hechos", "Derechos vulnerados", "Pretensiones", "Medida provisional" (solo si `caso.urgente`), "Juramento", "Pruebas y anexos", "Notificaciones", "Firma". Derechos vulnerados fijos: salud (art. 49 de la Constitución Política y Ley Estatutaria 1751 de 2015), vida digna (art. 11) y seguridad social (art. 48). Juramento: "Bajo la gravedad de juramento manifiesto que no he presentado otra acción de tutela por los mismos hechos y derechos (art. 37, Decreto 2591 de 1991)." Hechos y pretensiones numerados ("1. ...").
`anexosPara`: siempre "Copia de la cédula de ciudadanía"; si `tiene_orden_medica` "Orden o fórmula médica"; siempre "Historia clínica o resumen de atención (si la tienes)" y "Respuesta o negación de la EPS, por escrito o pantallazo (si la tienes)".

- [ ] **Step 1: Tests que fallan:** documento con `urgente:false` no tiene sección "Medida provisional"; con `urgente:true` sí, y va antes de "Juramento"; "Hechos" contiene `"1. "` + primer hecho; "Accionante" contiene nombre y cédula; ningún párrafo contiene `"undefined"` aunque `direccion`/`correo`/`diagnostico` falten; pie igual al texto exacto de Global Constraints; `anexosPara` con `tiene_orden_medica:false` no incluye "Orden o fórmula médica". PDF: `renderPdf` de un doc con nombre `"José Muñoz Peña"` y ciudad `"Bogotá"` resuelve sin error y los 4 primeros bytes son `%PDF`; un doc con 40 hechos produce más de 1 página (`PDFDocument.load(bytes).getPageCount() > 1`).
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar. `renderPdf` con `StandardFonts.TimesRoman`/`TimesRomanBold`, carta (612×792), márgenes 72, 12 pt, ajuste de línea por ancho medido con `widthOfTextAtSize`, salto de página automático; eliminar caracteres fuera de WinAnsi (emojis) antes de dibujar.
- [ ] **Step 4:** Correr → PASS.
- [ ] **Step 5:** Commit `feat(backend): plantilla y PDF de tutela`.

### Task 3: Bedrock y Lambda de entrevista

**Files:**
- Create: `backend/src/shared/bedrock.ts`, `backend/src/entrevista/prompt.ts`, `backend/src/entrevista/handler.ts`
- Test: `backend/tests/entrevista.test.ts`

**Interfaces:**
- Consumes: `parseBody`, `ok`, `fail`, `HttpError`, `Caso`
- Produces:
  - `callTool<T>(opts: { system: string; messages: Message[]; toolName: string; schema: object; validate: (x: unknown) => x is T }): Promise<T>` — `ConverseCommand` con `modelId: process.env.MODEL_ID`, `toolChoice: { tool: { name } }`, `inferenceConfig: { maxTokens: 1500, temperature: 0.2 }`; si no hay `toolUse` o `validate` falla → `HttpError(502, "No pudimos entender la respuesta. Intenta de nuevo.")`.
  - `POST /entrevista` body `{ categoria: Categoria; relato: string; respuestas: { pregunta: string; respuesta: string }[] }` → `{ estado: "pregunta"; pregunta: string; opciones?: string[] } | { estado: "completo"; caso: Caso } | { estado: "no_aplica"; mensaje: string }`.

Prompt de sistema (en `prompt.ts`): reglas de la sección 6 del spec ("Reglas para la IA") + objetivo: reunir servicio negado, qué hizo la EPS, desde cuándo, si hay orden médica, diagnóstico (opcional), si hay riesgo grave para la vida o la salud (→ `urgente`). Debe ofrecer `opciones` cuando la respuesta es cerrada. Tool `responder_entrevista` con `oneOf` sobre los tres estados. Cuando `respuestas.length >= 5`, el handler agrega al último mensaje de usuario: "Ya no puedes hacer más preguntas: responde con estado completo o no_aplica." y si aun así llega `pregunta`, responde `502`.

- [ ] **Step 1: Tests que fallan** (mock de `BedrockRuntimeClient` con `aws-sdk-client-mock`, `MODEL_ID="test-model"`): toolUse `{estado:"pregunta",pregunta:"¿Tienes la orden del médico?",opciones:["Sí","No"]}` → 200 con ese cuerpo; toolUse `completo` con `caso` válido → 200; toolUse `no_aplica` → 200; respuesta del modelo solo con texto (sin toolUse) → 502 con el mensaje exacto; `relato` de 2001 chars → 400; `categoria:"x"` → 400; con 5 respuestas el input enviado al mock contiene "Ya no puedes hacer más preguntas"; con 5 respuestas y el modelo devolviendo `pregunta` → 502; el comando enviado usa `modelId "test-model"`.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar `bedrock.ts`, `prompt.ts`, `handler.ts` (`export const handler`). Validadores escritos a mano (sin librería).
- [ ] **Step 4:** Correr → PASS.
- [ ] **Step 5:** Commit `feat(backend): entrevista con Bedrock`.

### Task 4: Lambda de tutela (redacción + PDF + S3)

**Files:**
- Create: `backend/src/tutela/handler.ts`
- Test: `backend/tests/tutela.test.ts`

**Interfaces:**
- Consumes: `callTool`, `buildTutelaDoc`, `renderPdf`, `docATexto`, `anexosPara`
- Produces: `POST /tutela` body `{ caso: Caso; datos: DatosPersona }` → `{ url_pdf: string; texto_tutela: string; anexos: string[] }`. Env: `BUCKET`, `MODEL_ID`.

Tool `redactar_tutela` → `Redaccion` (1–8 hechos, 1–5 pretensiones, cada uno ≤ 600 chars). Prompt: redactar en primera persona, tono formal y claro, solo con los datos de `caso`, sin inventar fechas ni normas; pretensión principal: ordenar a la EPS entregar/autorizar `servicio` en 48 horas; si `urgente`, incluir tratamiento integral. **Los datos personales no se envían a Bedrock** (solo `caso`). PDF a `s3://BUCKET/tutelas/<uuid>.pdf`, `ContentType application/pdf`, URL firmada `GetObject` 600 s con `ResponseContentDisposition: attachment; filename="tutela.pdf"`.

- [ ] **Step 1: Tests que fallan** (mocks Bedrock y S3; `getSignedUrl` mockeado con `vi.mock`): éxito → 200, un `PutObjectCommand` con `Key` que empieza por `tutelas/` y termina en `.pdf`; `texto_tutela` contiene el nombre de `datos`; el input enviado a Bedrock NO contiene `datos.cedula` ni `datos.nombre`; `datos.nombre` vacío → 400; redacción con 0 hechos → 502; S3 falla → 500 sin filtrar el error.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Correr → PASS.
- [ ] **Step 5:** Commit `feat(backend): generación de tutela en PDF`.

### Task 5: Lambdas de voz (Polly) y transcripción (Transcribe)

**Files:**
- Create: `backend/src/voz/handler.ts`, `backend/src/transcribir/handler.ts`
- Test: `backend/tests/voz.test.ts`, `backend/tests/transcribir.test.ts`

**Interfaces:**
- Produces:
  - `POST /voz` `{ texto: string }` → `{ audio_base64: string }` (Polly `SynthesizeSpeech`, ver Global Constraints).
  - `POST /transcribir` con `accion`:
    - `{ accion: "subir" }` → `{ key: string; url_subida: string }` (PUT firmado 300 s, `audios/<uuid>.webm`, `ContentType audio/webm`)
    - `{ accion: "iniciar", key }` → `{ trabajo: string }` (`StartTranscriptionJob`, nombre `tf-<uuid>`, `OutputBucketName: BUCKET`, `OutputKey: "transcripciones/<trabajo>.json"`)
    - `{ accion: "estado", trabajo }` → `{ estado: "en_proceso" } | { estado: "listo"; texto: string } | { estado: "error" }` (lee el JSON de S3 y devuelve `results.transcripts[0].transcript`)
  - `key` debe cumplir `/^audios\/[0-9a-f-]{36}\.webm$/` y `trabajo` `/^tf-[0-9a-f-]{36}$/`, si no → 400.

- [ ] **Step 1: Tests que fallan:** voz devuelve base64 decodificable igual a los bytes del mock; texto vacío o de 1501 chars → 400; el comando usa `VoiceId "Lupe"` y `Engine "neural"`. Transcribir: `subir` devuelve key con el patrón; `iniciar` con `key:"../x"` → 400; `iniciar` envía `LanguageCode "es-US"`; `estado` con job `IN_PROGRESS` → `en_proceso`; `COMPLETED` + JSON en S3 `{"results":{"transcripts":[{"transcript":"me negaron la insulina"}]}}` → `{estado:"listo",texto:"me negaron la insulina"}`; `FAILED` → `error`.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Correr → PASS.
- [ ] **Step 5:** Commit `feat(backend): voz con Polly y transcripción con Transcribe`.

### Task 6: Infraestructura SAM y despliegue del backend

**Files:**
- Create: `backend/template.yaml`, `backend/samconfig.toml`

**Interfaces:**
- Produces: output de stack `ApiUrl` (base URL del HTTP API) usada por el frontend como `VITE_API_URL`.

Contenido: `Parameters.ModelId` (default `us.amazon.nova-pro-v1:0`); `Globals.Function`: `Runtime nodejs22.x`, `Architectures [arm64]`, `MemorySize 512`, `Timeout 29`, `Environment BUCKET, MODEL_ID`, `Metadata BuildMethod esbuild` (target es2022, Minify true) por función. `AWS::Serverless::HttpApi` con `CorsConfiguration` (`AllowOrigins ["*"]`, `AllowMethods [POST, OPTIONS]`, `AllowHeaders [content-type]`) y `DefaultRouteSettings` `ThrottlingRateLimit 5`, `ThrottlingBurstLimit 10`. Bucket con `PublicAccessBlockConfiguration` total, `LifecycleConfiguration` expiración 1 día, y CORS de bucket que permita `PUT` desde `*` con `content-type` (para la subida de audio). Políticas: entrevista `bedrock:InvokeModel` sobre `*`; tutela `bedrock:InvokeModel` + `S3CrudPolicy`; voz `polly:SynthesizeSpeech`; transcribir `transcribe:StartTranscriptionJob`, `transcribe:GetTranscriptionJob` + `S3CrudPolicy`. Log groups con retención 7 días.

- [ ] **Step 1:** `sam validate --lint` → "is a valid SAM Template".
- [ ] **Step 2:** `sam build` → "Build Succeeded".
- [ ] **Step 3 (requiere cuenta AWS):** `aws sts get-caller-identity` muestra la cuenta; `sam deploy --guided` (stack `tutela-facil`, región `us-east-1`, `ModelId` según la prueba del Playground) → "Successfully created/updated stack".
- [ ] **Step 4: Smoke test:** `curl -s -X POST $ApiUrl/entrevista -H 'content-type: application/json' -d '{"categoria":"medicamento","relato":"Tengo 72 años, la EPS no me entrega la insulina desde hace dos meses","respuestas":[]}'` → JSON con `"estado":"pregunta"`; `curl … /voz -d '{"texto":"Hola"}'` → `audio_base64` no vacío.
- [ ] **Step 5:** Commit `feat(infra): plantilla SAM`.

### Task 7: Frontend — cliente de API y flujo

**Files:**
- Create: proyecto Vite React TS en `frontend/`, `frontend/src/api.ts`, `frontend/src/flujo.ts`, `frontend/src/demo.ts`
- Test: `frontend/tests/flujo.test.ts`, `frontend/tests/api.test.ts`

**Interfaces:**
- Consumes: contratos de API de Tasks 3–5; `VITE_API_URL`.
- Produces:
  - `api.ts`: `entrevistar(req)`, `generarTutela(req)`, `sintetizar(texto): Promise<string /*objectURL mp3*/>`, `transcribirAudio(blob: Blob, opts?: { timeoutMs?: number }): Promise<string>` (subir → PUT → iniciar → sondeo cada 2 s; rechaza con `Error("timeout")` a los 20 000 ms). Errores HTTP → `Error(body.error ?? "Algo salió mal. Intenta de nuevo.")`.
  - `flujo.ts`: `type Pantalla = "bienvenida"|"que_paso"|"preguntas"|"datos"|"revision"|"listo"|"no_aplica"`; `Estado { pantalla; categoria?; relato; respuestas: {pregunta;respuesta}[]; preguntaActual?: {pregunta; opciones?: string[]}; caso?: Caso; datos?: DatosPersona; resultado?: {url_pdf; texto_tutela; anexos}; mensaje?: string; cargando: boolean; error?: string }`; `reducir(e: Estado, a: Accion): Estado`; `pasoActual(e): { n: number; total: 6 }`.
  - `demo.ts`: `DATOS_DEMO: DatosPersona` (ficticio: "María Rodríguez Pérez", cédula "1000000001", ciudad "Bogotá", eps "EPS Ejemplo S.A.S.", correo "maria.demo@example.com") y `RELATO_DEMO` (insulina negada a mujer de 72 años con diabetes, 2 meses).

- [ ] **Step 1:** `npm create vite@latest frontend -- --template react-ts`; devDeps `vitest jsdom @testing-library/react @testing-library/user-event`.
- [ ] **Step 2: Tests que fallan:** `reducir` con respuesta de entrevista `pregunta` → pantalla `preguntas` con `preguntaActual`; con `completo` → `datos` con `caso`; con `no_aplica` → `no_aplica` con `mensaje`; `RESPONDER` agrega a `respuestas`; acción `ERROR` guarda `error` y `cargando:false` sin cambiar pantalla; `pasoActual` en `datos` = `{n:4,total:6}`. API (fetch mockeado): 502 con `{error:"X"}` rechaza con mensaje "X"; `transcribirAudio` con estado siempre `en_proceso` rechaza "timeout" (timers falsos).
- [ ] **Step 3:** Correr → FAIL. **Step 4:** Implementar. **Step 5:** Correr → PASS.
- [ ] **Step 6:** Commit `feat(frontend): cliente de API y flujo`.

### Task 8: Frontend — pantallas accesibles, voz y despliegue en Amplify

**Files:**
- Create: `frontend/src/components/{Escuchar,EntradaVoz,BotonGrande,Paso}.tsx`, `frontend/src/pantallas/*.tsx`, `frontend/src/App.tsx`, `frontend/src/index.css`, `amplify.yml`
- Test: `frontend/tests/pantallas.test.tsx`

**Interfaces:**
- Consumes: `api.ts`, `flujo.ts`, `demo.ts`.
- Produces: app desplegada; URL pública de Amplify.

Contenido por pantalla: spec sección 5. `Escuchar` recibe `texto` y reproduce `sintetizar(texto)` (cachea por texto). `EntradaVoz`: graba con `MediaRecorder` (`audio/webm`) → `transcribirAudio`; si falla, no hay permiso o hay timeout → usa `webkitSpeechRecognition`/`SpeechRecognition` (`lang "es-CO"`) si existe; si tampoco existe, muestra el textarea con el mensaje "No pudimos usar el micrófono. Puedes escribirlo aquí." `Datos` tiene botón "Usar datos de ejemplo". `Listo` muestra descarga del PDF, lista de anexos y dos bloques: "Radicarla por internet" (pasos para Tutela en Línea de la Rama Judicial, enlace `https://procesojudicial.ramajudicial.gov.co/TutelaEnLinea`) y "Radicarla en persona" (imprimir, firmar, llevar con anexos a la oficina de reparto o centro de servicios judiciales de tu ciudad), más "Qué pasa después" (10 días hábiles para el fallo; si no cumplen, puedes pedir incidente de desacato). Errores con `role="alert"` y botón "Intentar de nuevo".

- [ ] **Step 1: Tests que fallan:** Bienvenida muestra el aviso exacto de Global Constraints; cada pantalla renderiza un botón con nombre accesible "Escuchar"; en `Datos`, clic en "Usar datos de ejemplo" llena el campo "Nombre completo" con "María Rodríguez Pérez"; `EntradaVoz` con `transcribirAudio` rechazando y sin `SpeechRecognition` muestra "No pudimos usar el micrófono. Puedes escribirlo aquí."; con error en el estado aparece `role="alert"` con botón "Intentar de nuevo".
- [ ] **Step 2:** Correr → FAIL. **Step 3:** Implementar. **Step 4:** Correr → PASS; `npm run build` → sin errores.
- [ ] **Step 5:** `amplify.yml` con `applications: [{ appRoot: frontend, frontend: { phases: { preBuild: [npm ci], build: [npm run build] }, artifacts: { baseDirectory: dist, files: ['**/*'] } } }]`.
- [ ] **Step 6:** Commit; crear repo público en GitHub (`gh repo create tutela-facil --public --source . --push`).
- [ ] **Step 7 (consola, con el usuario):** Amplify → Create app → GitHub → repo → monorepo `frontend` → variable de entorno `VITE_API_URL` = `ApiUrl` → Deploy. Verificar: la URL de Amplify abre la bienvenida; recorrido completo con `RELATO_DEMO` descarga un PDF que abre; 🔊 suena en celular.
- [ ] **Step 8:** Commit `feat(frontend): pantallas accesibles y despliegue`.

### Task 9: README, diagrama y guion del video

**Files:**
- Create: `README.md`, `docs/arquitectura.png` (+ fuente `.mmd`), `docs/guion-video.md`

- [ ] **Step 1:** Diagrama de arquitectura (skill `diagram`) con los servicios de la sección 6 del spec.
- [ ] **Step 2:** README: problema y datos (con fuentes), demo URL, cómo funciona (6 pantallas), arquitectura + tabla "Servicio AWS → para qué", privacidad, cómo desplegar (`sam build && sam deploy`, Amplify), costos estimados, aviso legal, cómo borrar (`sam delete`).
- [ ] **Step 3:** Guion de video ≤ 4:30 min: problema con 3 cifras (0:00–0:40), demo en vivo del recorrido de María (0:40–3:00), arquitectura y uso de AWS con fragmento de `callTool` (3:00–4:10), cierre e impacto (4:10–4:30).
- [ ] **Step 4:** Verificar enlaces del README (demo y repo responden 200). Commit `docs: README, arquitectura y guion`.
