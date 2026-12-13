# TutelaFácil — Diseño

Fecha: 2026-12-13 · Hackathon AWS desde Cero (Código Facilito) · Reto 3: Impacto Social
Entrega: **14 de diciembre de 2026, 23:59 (UTC-6)**. Equipo: una persona + Claude Code.
Nombre de trabajo "TutelaFácil" (decisión de Claude, se puede cambiar).

## 1. Intención y por qué

En Colombia la tutela es el camino que funciona para obtener un medicamento, cita o procedimiento que la EPS niega o retrasa: es gratuita, no requiere abogado y el juez debe fallar en 10 días. Aun así, muchas personas no la usan porque no la conocen, no saben redactarla o no pueden con el canal digital (Tutela en Línea exige subir un documento ya redactado que cumpla los requisitos legales).

Datos de contexto (prensa citando a Defensoría / Supersalud / DANE; verificar antes del video):
- ~312.500 tutelas en salud en 2025 (+17,9% vs. 2024); ~34% de todas las tutelas.
- 2.048.435 PQRD en salud en 2025; principales motivos: negación de servicios autorizados (374.393), negación de citas (331.511), inoportunidad de citas (312.894).
- Solo 18,1% de mayores de 65 usaba internet regularmente (DANE 2021).

**Usuario:** la propia persona afectada, sin intermediarios. Prioridad: adultos mayores; también cualquiera que no conozca este camino.

**Éxito:** la persona entra a la URL, cuenta su problema con sus palabras (voz o texto), y en pocos minutos sale con (1) su tutela en PDF lista para firmar, (2) la lista de documentos a adjuntar y (3) instrucciones simples para radicarla en línea o en persona.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
- Flujo totalmente guiado: una pregunta por pantalla, lenguaje cotidiano, botones grandes.
- Entender un relato libre con IA y convertirlo en hechos y pretensiones jurídicamente correctos.
- Escuchar cada pantalla en voz alta; responder por voz.
- PDF descargable + checklist de anexos + guía de radicación + qué pasa después.
- Demo pública en AWS con arquitectura que muestre con claridad cada servicio (35% de la nota).

**No-objetivos**
- Radicar la tutela por el usuario (no hay API pública; implica responsabilidad legal).
- Cuentas, login, historial o seguimiento de casos.
- Otros trámites (derecho de petición, incidente de desacato, queja Supersalud) más allá de mencionarlos como orientación.
- Cubrir todos los casos de salud: el recorrido pulido es "medicamento negado o demorado"; citas y procedimientos funcionan por el mismo flujo, sin pulido extra.

**Anti-objetivos** (fallaría aunque funcione técnicamente)
- La IA inventa hechos, fechas, normas o promete un resultado.
- Pantallas con jerga jurídica o más de una decisión a la vez.
- Se guardan o registran datos personales.
- La demo en vivo se cae o el video no muestra un flujo completo.

## 3. Restricciones

- ~36 horas de trabajo hasta la entrega, incluido video (≤ 5 min, excluyente) y README.
- Solo datos ficticios en la demo (botón "Usar datos de ejemplo").
- Sin persistencia de datos personales: estado del caso vive solo en el navegador.
- URL pública que invoca Bedrock → limitar abuso y costo (throttling + alarma de presupuesto).
- El desarrollador está aprendiendo AWS: preferir piezas explicables y documentadas.

## 4. Enfoques considerados

| Enfoque | Qué es | Trade-off |
|---|---|---|
| **A. Serverless con IA (elegido)** | Amplify Hosting + API Gateway + Lambda + Bedrock + Polly + Transcribe + S3 | Más piezas, pero 6 servicios con rol claro e innovación real (relato libre → documento legal). |
| B. A sin Transcribe | Dictado del navegador (Web Speech API) | Menos riesgo, un servicio AWS menos. **Queda como respaldo de A.** |
| C. Sin IA | Formulario fijo + plantilla en S3/CloudFront | Seguro pero sacrifica innovación y uso de AWS (~60% de la nota). |

El usuario eligió **A con B como respaldo**. Orden de construcción: texto + Bedrock + PDF primero; Polly después; Transcribe al final.

## 5. Experiencia de usuario

Pantallas (una decisión por pantalla, botón 🔊 Escuchar en todas, indicador "Paso N de M"):

1. **Bienvenida** — qué es una tutela en 3 frases, "es gratis y no necesitas abogado", aviso: "Te orientamos; no reemplazamos a un abogado". Botón Empezar.
2. **¿Qué te pasó?** — botones (Medicamento · Cita · Cirugía/procedimiento · Otro) y opción "Contarlo con mi voz / escribirlo".
3. **Preguntas de la IA** — Bedrock pide solo lo que falta (máx. ~4 preguntas), una por pantalla, con botones cuando la respuesta es cerrada (Sí/No, rangos de tiempo). Ej.: "¿Tienes la orden del médico?", "¿Desde cuándo esperas?", "¿Esto pone en riesgo tu vida o tu salud de forma grave?".
4. **Tus datos para el documento** — nombre, cédula, ciudad, EPS, dirección/correo para notificaciones. Botón "Usar datos de ejemplo".
5. **Revisa lo que le vamos a pedir al juez** — resumen en lenguaje sencillo + "Así quedó tu tutela" (texto) con 🔊. Opción "Corregir algo".
6. **Listo** — Descargar PDF · lista de anexos (cédula, orden médica, historia clínica, respuesta/negación de la EPS si existe) · Cómo radicar: (a) en línea en Tutela en Línea de la Rama Judicial, paso a paso; (b) impreso en la oficina de reparto / centro de servicios judiciales de su ciudad · Qué pasa después (10 días hábiles; si no cumplen, incidente de desacato).

Clasificación (triage) que hace la IA:
- **Riesgo vital / urgente** → incluir solicitud de **medida provisional** y mensaje "radícala hoy".
- **No es un problema de salud con EPS** → explicar que este asistente no aplica y orientar (Supersalud, Defensoría).

Accesibilidad (WCAG 2.1 AA): texto base ≥ 20 px, contraste AA, objetivos táctiles ≥ 48 px, navegación por teclado, foco visible, `aria-live` para mensajes, funciona en celular.

```
┌──────────────────────────────────┐
│  Paso 2 de 6          🔊 Escuchar│
│  ¿Qué te negó o demoró la EPS?   │
│  [ 💊 Un medicamento ]           │
│  [ 📅 Una cita médica ]          │
│  [ 🏥 Cirugía o procedimiento ]  │
│  [ 🎤 Decirlo con mi voz ]       │
└──────────────────────────────────┘
```

## 6. Arquitectura

```
Navegador (React + Vite, estado solo en memoria)
   │  HTTPS
   ▼
AWS Amplify Hosting ── sirve el frontend (URL pública, CI desde GitHub)
   │
   ▼
Amazon API Gateway (HTTP API, CORS, throttling)
   ├── POST /entrevista ─► Lambda entrevista ─► Amazon Bedrock (Claude, Converse API)
   ├── POST /tutela     ─► Lambda tutela     ─► Bedrock (redacción) → pdf-lib → S3 (URL firmada 10 min)
   ├── POST /voz        ─► Lambda voz        ─► Amazon Polly (voz neural es-US) → MP3
   └── POST /transcribir─► Lambda transcribir─► S3 (audio) → Amazon Transcribe (es-US) → texto
Amazon S3: bucket privado, regla de ciclo de vida que borra PDFs y audios a las 24 h
AWS Budgets: alarma de costo · CloudWatch: logs sin datos personales
```

Decisiones (de Claude, corregibles):
- **Lenguaje:** TypeScript en frontend y Node.js 22 en Lambdas.
- **Infraestructura como código:** AWS SAM para backend (API, Lambdas, bucket, permisos). Frontend en Amplify Hosting conectado al repo de GitHub.
- **Región:** `us-east-1` (disponibilidad de Bedrock, Polly y Transcribe en español).
- **Modelo:** Claude en Bedrock vía Converse API; el builder elige el modelo Claude más reciente disponible en la cuenta/región (Sonnet para redacción; Haiku aceptable para la entrevista si la latencia lo exige).
- **Riesgo de cuenta:** la cuenta es "Free plan" (USD 100 en créditos, sin método de pago). Hay reportes de cuentas gratuitas sin acceso a modelos de Anthropic en Bedrock. El ID del modelo va en una variable de entorno; si Claude no está disponible, se usa **Amazon Nova** (modelo propio de AWS, sin Marketplace), sin cambiar código.

### Contratos de la API

`POST /entrevista`
- Entrada: `{ categoria, relato, respuestas: [{pregunta, respuesta}] }`
- Salida: `{ estado: "pregunta", pregunta, opciones?: string[] }` o `{ estado: "completo", caso }` o `{ estado: "no_aplica", mensaje }`
- `caso`: `{ categoria, servicio, eps_conducta, fecha_inicio_aprox, tiene_orden_medica, diagnostico?, urgente: boolean, resumen_sencillo }`
- La salida estructurada se fuerza con tool use (esquema JSON).

`POST /tutela`
- Entrada: `{ caso, datos: { nombre, cedula, ciudad, eps, direccion?, correo? } }`
- Bedrock redacta **solo** `hechos[]` y `pretensiones[]` a partir de `caso`. El resto del documento es plantilla fija.
- Salida: `{ url_pdf, texto_tutela, anexos[] }`.

`POST /voz`: `{ texto }` → `{ audio_base64 }` (MP3). Texto máx. ~1.500 caracteres.

`POST /transcribir`: dos pasos — obtener URL firmada de subida para el audio (webm), luego iniciar el trabajo y consultar hasta obtener el texto. Si falla o tarda > 20 s, el frontend usa el dictado del navegador (enfoque B).

### Plantilla de la tutela (fija, en el código)

Estructura según Decreto 2591 de 1991 (art. 14 y 37): encabezado "Señor Juez (Reparto)"; identificación del accionante; entidad accionada (EPS); hechos (IA); derechos vulnerados (salud — art. 49 Constitución y Ley Estatutaria 1751 de 2015 —, vida digna, seguridad social); pretensiones (IA); medida provisional (solo si `urgente`); juramento de no haber presentado otra tutela por los mismos hechos; pruebas y anexos; notificaciones; firma. Pie: "Documento generado con orientación automatizada; revísalo antes de firmar."

### Reglas para la IA (prompt de sistema)

- Usar solo hechos dados por el usuario; si falta algo, preguntar; nunca inventar fechas, normas ni números.
- Preguntas cortas (≤ 15 palabras), tuteo respetuoso, sin jerga.
- No prometer resultados. No dar consejo fuera de la tutela de salud.
- Responder siempre en español de Colombia.

### Seguridad, privacidad y costo

- Sin base de datos. Lambdas no registran el cuerpo de las solicitudes.
- Bucket S3 privado, sin acceso público, objetos borrados a las 24 h; URLs firmadas de 10 min.
- API Gateway con throttling (≈ 5 req/s, ráfaga 10) y límite de tamaño de entrada.
- Permisos IAM mínimos por Lambda.
- Alarma de AWS Budgets (p. ej. USD 10).

## 7. Plan de tiempo (orientativo)

| Bloque | Entregable |
|---|---|
| Hoy, 1 | Cuenta AWS lista: acceso a Bedrock, AWS CLI + SAM, alarma de presupuesto, repo GitHub |
| Hoy, 2 | `/entrevista` + `/tutela` con PDF funcionando desde la terminal |
| Hoy, 3 | Frontend con el flujo completo en texto, conectado al backend |
| Mañana, 1 | Despliegue en Amplify (URL pública) + Polly |
| Mañana, 2 | Transcribe (o respaldo del navegador) + pulido de accesibilidad |
| Mañana, 3 (antes de 20:00) | README con diagrama, video ≤ 5 min, entrega |

## 8. Lo que queda al builder

- Elección exacta del modelo Claude en Bedrock y voz de Polly (probar Lupe / Mia).
- Librería de UI y estilos, respetando la accesibilidad de la sección 5.
- Textos exactos de las pantallas y de la guía de radicación (verificar contra la página oficial de Tutela en Línea).
- Casos de ejemplo ficticios para la demo (mínimo: insulina negada a adulto mayor; cita con especialista demorada).
