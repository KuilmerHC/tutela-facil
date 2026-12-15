# TutelaFácil: explicación completa del proyecto

Este documento explica qué construimos, por qué, cómo funciona cada pieza, qué servicios de AWS usamos, qué problemas aparecieron y cómo los resolvimos. Al final hay preguntas que puede hacer el jurado, con sus respuestas.

---

## 1. La idea en una frase

Una página web que guía a cualquier persona, sobre todo a adultos mayores, a escribir una **acción de tutela** cuando su EPS le niega o le demora un servicio de salud, y que le entrega un PDF listo para firmar y radicar.

## 2. El problema que resolvemos

- En Colombia, la tutela es el mecanismo que mejor funciona para que una EPS entregue un medicamento, una cita o un procedimiento. Es gratuita, no requiere abogado y el juez debe decidir en 10 días.
- Hubo cerca de **312.500 tutelas en salud en 2025**, un 17,9 % más que en 2024. Además, Supersalud recibió **más de 2 millones de quejas**.
- Muchas personas no la usan por tres barreras:
  1. **Conocimiento:** no saben que existe ni que pueden presentarla sin abogado.
  2. **Redacción:** no saben qué escribir ni cómo, porque un documento legal intimida.
  3. **Barrera digital:** el portal oficial, *Tutela en Línea*, no redacta la tutela. Pide subir un archivo ya escrito. Además, en 2021 solo el 18 % de los mayores de 65 años usaba internet con regularidad.

**Nuestra respuesta:** un asistente con una pregunta por pantalla, botones grandes, lectura en voz alta, opción de hablar en vez de escribir y un PDF al final. La persona usa la app sola, sin intermediarios.

## 3. Lo que ve la persona: las 6 pantallas

| # | Pantalla | Qué hace |
|---|---|---|
| 1 | Bienvenida | Explica qué es una tutela en 3 frases y aclara que es gratis y no necesita abogado. Incluye el aviso: "Te orientamos; no reemplazamos a un abogado." |
| 2 | ¿Qué te pasó? | Primero pregunta qué le negaron (medicamento, cita, procedimiento u otro). Después pide que lo cuente con sus palabras, escribiendo o hablando. |
| 3 | Preguntas | Una pregunta a la vez, con botones cuando la respuesta es cerrada. Son 5 como máximo. |
| 4 | Tus datos | Nombre, cédula, ciudad y EPS. Hay un botón **"Usar datos de ejemplo"** para la demo. |
| 5 | Revisión | Resume en lenguaje sencillo lo que se le pedirá al juez y muestra la tutela completa. |
| 6 | Listo | Muestra el sello "Lista para radicar", la descarga del PDF, la lista de papeles que hay que adjuntar, cómo radicar por internet o en persona y qué pasa después. |

Todas las pantallas tienen un botón **🔊 Escuchar** que lee el contenido en voz alta.

## 4. Arquitectura: cómo encajan las piezas

```
Persona (celular o PC)
   │
   ├──► AWS Amplify Hosting ........ entrega la página web (HTML, CSS, JavaScript)
   │
   └──► Amazon API Gateway ......... recibe las peticiones de la página
            │   (límite: 5 por segundo, para evitar abuso y costos)
            ├── POST /entrevista ──► Lambda "entrevista" ──► Amazon Bedrock (IA)
            │                                              └─ si falla: modo guiado
            ├── POST /tutela ─────► Lambda "tutela" ──► Bedrock (o plantilla)
            │                                       └─► genera PDF ──► Amazon S3
            ├── POST /voz ────────► Lambda "voz" ──► Amazon Polly (texto → audio)
            └── POST /transcribir ► Lambda "transcribir" ──► Amazon Transcribe (apagado)

Todo el backend se crea con AWS SAM, que por debajo usa AWS CloudFormation.
Los registros (logs) van a Amazon CloudWatch Logs.
```

### Qué es cada servicio y por qué lo usamos

| Servicio | Qué es, en simple | Para qué lo usamos |
|---|---|---|
| **AWS Amplify Hosting** | Un servicio que publica sitios web y les da una URL pública con HTTPS. | Publicar el frontend: https://main.dp3jrjzr1d4j2.amplifyapp.com |
| **Amazon API Gateway** | La "puerta de entrada" del backend: recibe peticiones HTTP y las envía a la función que corresponde. | Exponer 4 rutas (`/entrevista`, `/tutela`, `/voz`, `/transcribir`), con CORS y límite de peticiones. |
| **AWS Lambda** | Funciones que se ejecutan solo cuando alguien las llama. No hay servidor que mantener y se paga por uso. | Las 4 funciones del backend, escritas en TypeScript para Node.js 22. |
| **Amazon Bedrock** | El servicio de AWS para usar modelos de IA como Claude o Amazon Nova. | Entender el relato libre, hacer las preguntas que faltan y redactar los hechos de la tutela. **Está integrado, pero AWS aún no lo habilita en nuestra cuenta** (ver sección 7). |
| **Amazon Polly** | Convierte texto en voz. | El botón 🔊 Escuchar, con la voz "Lupe" en español. |
| **Amazon S3** | Almacenamiento de archivos. | Guardar el PDF de la tutela de forma temporal. Se borra a las 24 horas y el enlace de descarga dura 1 hora. |
| **Amazon Transcribe** | Convierte voz en texto. | El botón "Hablar en vez de escribir": graba el audio, lo sube a S3 y Transcribe devuelve el texto en unos 15 segundos. Se activó al pasar la cuenta a plan de pago. |
| **AWS SAM y CloudFormation** | "Infraestructura como código": un archivo describe todos los recursos y AWS los crea solos. | `backend/template.yaml` crea la API, las 4 Lambdas, el bucket de S3, los permisos y los logs con un solo comando. |
| **Amazon CloudWatch Logs** | Donde quedan los registros de las Lambdas. | Diagnosticar errores. Los registros se guardan 7 días y **nunca incluyen datos personales**. |

## 5. El viaje de una petición, paso a paso

Así funciona cuando María toca "Crear mi tutela":

1. **El navegador** envía a API Gateway un `POST /tutela` con dos partes: el *caso* (qué servicio, qué hizo la EPS, desde cuándo, si es urgente) y los *datos* (nombre, cédula, ciudad, EPS).
2. **API Gateway** revisa el límite de peticiones y llama a la Lambda `tutela`.
3. **La Lambda** valida todo: campos obligatorios y largos máximos. Si algo está mal, responde con un error claro (código 400).
4. **La Lambda intenta Bedrock** y le envía **solo el caso, nunca el nombre ni la cédula**. Si Bedrock responde, la IA redacta los *hechos* y las *pretensiones*. Si Bedrock está bloqueado, como hoy, la función `conRespaldo` cambia sola al **modo guiado**, que redacta con frases de plantilla.
5. **La plantilla legal fija** arma el documento completo:
   - encabezado al juez de reparto;
   - accionante y entidad accionada;
   - hechos;
   - derechos vulnerados (art. 49 de la Constitución y Ley 1751 de 2015);
   - pretensiones;
   - medida provisional (solo si es urgente);
   - juramento (art. 37 del Decreto 2591 de 1991);
   - anexos, notificaciones y firma.
6. **Se genera el PDF** con la librería `pdf-lib` y se sube a S3.
7. **S3 entrega un enlace firmado**, una URL temporal que vence en 1 hora. Solo quien tenga ese enlace puede descargar el PDF.
8. **La página** recibe el enlace, el texto de la tutela y la lista de anexos, y muestra la pantalla de revisión.

## 6. Decisiones de diseño importantes y su razón

1. **La IA no inventa la estructura legal.** Solo redacta hechos y pretensiones. Lo legal (artículos, juramento, estructura) es una plantilla fija revisable. Así se evita que la IA "alucine" normas.
2. **Los datos personales no salen hacia la IA.** El nombre y la cédula se agregan después, en la plantilla.
3. **No hay base de datos.** El caso vive solo en el navegador. Si la persona cierra la página, todo se borra. Así cumplimos la regla del hackathon de no exponer datos personales.
4. **Respaldo automático (modo guiado).** Si Bedrock no responde, la app sigue funcionando con 5 preguntas fijas y una redacción de plantilla. Cuando AWS habilite Bedrock, la IA se activa sola, sin cambiar código.
5. **Accesibilidad para adultos mayores:**
   - texto base de 22 px y la tipografía *Atkinson Hyperlegible*, diseñada para baja visión;
   - botones de al menos 48 px de alto y una sola decisión por pantalla;
   - contraste alto y foco visible al navegar con teclado;
   - lectura en voz alta y dictado por voz;
   - lenguaje cotidiano, sin jerga jurídica.
6. **Control de costos:** límite de 5 peticiones por segundo en API Gateway, los archivos se borran a las 24 horas y los audios tienen un máximo de 5 MB.
7. **No radicamos por la persona.** No existe una API pública para radicar, y hacerlo en nombre de alguien implica responsabilidad legal. Le entregamos el documento y le explicamos los dos caminos para radicarlo.

## 7. Lo que pasó en el camino (problemas y soluciones)

| Problema | Qué hicimos |
|---|---|
| La cuenta de AWS apareció "cerrada", porque se cerró el "proyecto" por error. | Pedimos a AWS Support reabrirla y la reabrieron. En la nueva experiencia de AWS, cada cuenta vive dentro de un "proyecto". |
| El plan gratuito no permite "características avanzadas" (usuarios IAM, varias regiones) sin pasar a plan de pago, y ese cambio es irreversible. | No lo activamos. Usamos `aws login`, que conecta la terminal con la sesión de la consola, y trabajamos en la región asignada: **us-east-2 (Ohio)**. |
| **Bedrock bloqueado**: todos los modelos respondían "Operation not allowed" y AWS Support dijo que por ahora no lo habilita para cuentas nuevas. | Construimos el **modo guiado** como respaldo automático. La app funciona completa y la IA queda lista para activarse. |
| Amazon Transcribe no está en el plan gratuito. | Pasamos la cuenta a plan de pago, con límite de gasto de USD 20 (los créditos se conservan), y lo activamos (`VITE_USAR_TRANSCRIBE=true`). Subimos el tiempo de espera a 45 s porque tarda unos 15 s. |
| La voz neural de Polly no existe en us-east-2. | Usamos la voz Lupe con el motor estándar. Se puede cambiar con la variable `POLLY_ENGINE`. |
| **Ninguna Lambda arrancaba en AWS**: el empaquetado en formato de módulo ES rompía el SDK de AWS. Lo detectó la revisión final de código. | Agregamos un "banner" de `createRequire` en `template.yaml` y un script (`npm run verify`) que carga cada función empaquetada como lo haría Lambda. |
| La revisión de seguridad encontró que se podían subir audios gigantes. | Ahora S3 rechaza audios de más de 5 MB desde la subida (POST firmado con límite de tamaño) y además se verifica el tamaño antes de transcribir. |
| La revisión encontró errores de flujo que podían dejar atascada a una persona: reintento sin indicador de carga, respuestas duplicadas, datos borrados al corregir. | Cada uno se corrigió con una prueba automática que primero fallaba y después pasaba. |

## 8. Recorrido por el código

```
hackaton-F-AWS/
├── README.md                 Presentación del proyecto (lo que lee el jurado)
├── amplify.yml               Configuración de compilación para Amplify
├── scripts/
│   └── desplegar-frontend.sh Publica el frontend en Amplify con un comando
├── docs/
│   ├── superpowers/specs/    Documento de diseño (qué y por qué)
│   ├── superpowers/plans/    Plan de implementación por tareas
│   ├── guion-video.md        Guion del video de 5 minutos
│   └── explicacion-proyecto.md  Este documento
├── backend/
│   ├── template.yaml         Infraestructura: API, Lambdas, S3, permisos, logs
│   ├── samconfig.toml        Configuración de despliegue de SAM
│   ├── scripts-verificar.mjs Comprueba que las Lambdas empaquetadas cargan
│   ├── src/
│   │   ├── shared/http.ts      Leer peticiones, responder y manejar errores sin filtrar detalles
│   │   ├── shared/types.ts     Tipos: Caso, DatosPersona, Redaccion…
│   │   ├── shared/bedrock.ts   Llamada a Bedrock (callTool) y respaldo (conRespaldo)
│   │   ├── entrevista/         Lambda de preguntas: prompt de la IA y validaciones
│   │   ├── guiado/guiado.ts    Modo guiado: 5 preguntas fijas y redacción de plantilla
│   │   ├── tutela/plantilla.ts Estructura legal fija de la tutela
│   │   ├── tutela/pdf.ts       Dibuja el PDF (tildes, saltos de página)
│   │   ├── tutela/handler.ts   Lambda que redacta, genera el PDF y lo sube a S3
│   │   ├── voz/handler.ts      Lambda de Polly
│   │   └── transcribir/        Lambda de Transcribe (apagada en la demo)
│   └── tests/                65 pruebas automáticas
└── frontend/
    ├── index.html            Página base y tipografías
    ├── src/
    │   ├── App.tsx             Orquesta las pantallas y las llamadas a la API
    │   ├── flujo.ts            "Máquina de estados": en qué pantalla está y qué pasa con cada acción
    │   ├── api.ts              Funciones para llamar al backend
    │   ├── demo.ts             Datos ficticios de ejemplo
    │   ├── components/         Escuchar, EntradaVoz, Paso, botones, avisos
    │   ├── pantallas/          Las 6 pantallas (y la de "no aplica")
    │   └── index.css           Estilos: colores, tamaños, la hoja y el sello
    └── tests/                30 pruebas automáticas
```

### Conceptos técnicos clave

- **TypeScript:** JavaScript con tipos. Ayuda a detectar errores antes de ejecutar.
- **React y Vite:** React construye la interfaz por componentes y Vite la compila en archivos estáticos para publicar.
- **Converse API y "tool use":** le pedimos a Bedrock que responda llenando un formulario JSON con un esquema definido, en vez de texto libre. Así podemos validar la respuesta en el código.
- **Máquina de estados (`flujo.ts`):** una función recibe el estado actual y una acción, por ejemplo "llegó una pregunta", y devuelve el nuevo estado. Esto hace el flujo predecible y fácil de probar.
- **URL firmada (presigned URL):** un enlace temporal que da permiso de descargar o subir un archivo concreto en S3, sin hacer público el bucket.
- **CORS:** la regla que permite que la página (en el dominio de Amplify) llame a la API (en el dominio de API Gateway).
- **TDD (desarrollo guiado por pruebas):** primero se escribe una prueba que falla, luego el código que la hace pasar. Hay 95 pruebas en total.

## 9. Cómo desplegar y mantener

### Requisitos en tu equipo
- AWS CLI y SAM CLI, ya instalados en `~/.local/bin`.
- Node.js 22.
- Sesión iniciada con `aws login --region us-east-2`. La sesión vence; si un comando dice "credentials", vuelve a correrlo.

### Backend (Lambdas, API y S3)
```bash
cd backend
npm ci
npm test                 # pruebas
npm run build            # empaqueta con SAM
npm run verify           # comprueba que cada Lambda carga
sam deploy --region us-east-2
```
Al final, SAM muestra `ApiUrl`. La actual es `https://6kb0b7rc4a.execute-api.us-east-2.amazonaws.com`.

### Frontend (Amplify)
```bash
VITE_USAR_TRANSCRIBE=true scripts/desplegar-frontend.sh dp3jrjzr1d4j2 https://6kb0b7rc4a.execute-api.us-east-2.amazonaws.com us-east-2
```

### Si algún día AWS habilita Bedrock
No hay que cambiar código. Para usar otro modelo:
```bash
sam deploy --region us-east-2 --parameter-overrides ModelId=us.anthropic.claude-haiku-4-5-20251001-v1:0
```

### Ver errores en producción
En la consola de AWS, entra a **CloudWatch → Log groups → `/aws/lambda/tutela-facil-...`**. Si ves "Bedrock no disponible, modo guiado: ValidationException", significa que se usó el respaldo.

### Borrar todo después del hackathon
```bash
cd backend && sam delete --stack-name tutela-facil --region us-east-2
aws amplify delete-app --app-id dp3jrjzr1d4j2 --region us-east-2
```

## 10. Costos

La cuenta está en plan de pago con un **límite de gasto de USD 20**: si se alcanza, AWS pausa el proyecto en vez de seguir cobrando. Mientras haya créditos, el gasto sale de ellos. El uso real del hackathon es de centavos:
- **Lambda, API Gateway y S3:** dentro de la capa gratuita.
- **Polly:** unos USD 4 por cada millón de caracteres con el motor estándar. La demo usa muy pocos.
- **Amplify Hosting:** centavos por el tráfico de la demo.

## 11. Preguntas probables del jurado (y cómo responderlas)

**¿Dónde está la IA si Bedrock no funciona?**
"Bedrock está integrado en el código y en la arquitectura, con *tool use* y validación de JSON. AWS aún no habilita modelos en cuentas nuevas como la nuestra; lo confirmó Support. Por eso diseñamos un respaldo automático: la persona nunca se queda sin su tutela. Cuando AWS habilite el acceso, la IA se activa sin cambiar una línea."

**¿Por qué serverless y no un servidor (EC2)?**
"No hay servidor que mantener, escala solo y solo se paga cuando alguien lo usa. Para un servicio social con tráfico irregular es lo más eficiente."

**¿Cómo protegen los datos personales?**
"No hay base de datos y el caso vive en el navegador. El nombre y la cédula nunca se envían a la IA. El PDF se borra de S3 a las 24 horas y el enlace vence en 1 hora. Los logs no guardan el contenido de las peticiones."

**¿Qué pasa si la IA se inventa algo?**
"La IA solo redacta hechos y pretensiones a partir de lo que la persona dijo, con instrucciones de no inventar fechas ni normas. La estructura legal es una plantilla fija, y la persona revisa todo antes de descargar."

**¿Es legalmente válida la tutela?**
"Sigue la estructura del Decreto 2591 de 1991: hechos, derechos, pretensiones, juramento y anexos. La tutela no requiere abogado. Aun así, aclaramos que la app orienta y no reemplaza la asesoría jurídica."

**¿Por qué no radican la tutela automáticamente?**
"El canal oficial no tiene una API pública, y radicar en nombre de alguien implica responsabilidad legal. Le damos a la persona el documento y la guía para hacerlo por internet o en persona."

**¿Qué harían con más tiempo?**
- Activar Bedrock y Transcribe.
- Agregar otros trámites: derecho de petición, queja ante Supersalud e incidente de desacato.
- Revisión de la plantilla por abogados.
- Pruebas con adultos mayores reales.
- Integración con WhatsApp.

## 12. Glosario rápido

- **Tutela:** acción judicial para proteger derechos fundamentales. El juez decide en 10 días.
- **Accionante / accionada:** quien presenta la tutela / la entidad contra la que se presenta (la EPS).
- **Pretensiones:** lo que se le pide al juez.
- **Medida provisional:** orden inmediata del juez mientras decide, para casos urgentes.
- **Reparto:** la oficina que asigna la tutela a un juzgado.
- **Incidente de desacato:** lo que se pide si la EPS no cumple el fallo.
- **Región de AWS:** ubicación física de los centros de datos. Nuestra cuenta usa us-east-2, en Ohio.
- **Stack:** el conjunto de recursos que CloudFormation creó a partir de `template.yaml` (se llama `tutela-facil`).
