# Guion del video (máximo 4:30)

El límite es 5:00 y pasarse descalifica, así que el guion apunta a 4:30. Graba la pantalla del celular o usa el modo responsive de Chrome con la demo pública.

## 0:00–0:40 · El problema
- (Pantalla: título "TutelaFácil" sobre la bienvenida)
- "En Colombia, cuando la EPS te niega un medicamento, la tutela es lo que funciona: es gratis, no necesitas abogado y el juez responde en 10 días."
- "En 2025 hubo más de 312 mil tutelas en salud y 2 millones de quejas contra las EPS. Pero muchos, sobre todo adultos mayores, no la usan: no saben que existe, no saben redactarla y el portal oficial exige subir un documento ya escrito. Solo el 18 % de los mayores de 65 usa internet con regularidad."

## 0:40–3:00 · Demo en vivo: el caso de María (datos ficticios)
1. Bienvenida: pulsa **🔊 Escuchar** y deja que suene unos segundos.
2. Elige **💊 Un medicamento** y luego **🎤 Hablar en vez de escribir**. Di: "Tengo 72 años, tengo diabetes y la EPS no me entrega la insulina desde hace dos meses."
3. Muestra que el texto aparece y pulsa Continuar.
4. Responde las preguntas con los botones grandes (qué hizo la EPS, desde cuándo, orden médica: Sí, riesgo grave: Sí).
5. Datos: **Usar datos de ejemplo** y luego **Crear mi tutela**.
6. Revisión: lee el resumen en lenguaje sencillo y haz scroll por la hoja de la tutela. Menciona: "pidió medida provisional porque es urgente".
7. Listo: aparece el sello, **Descargar** abre el PDF; muestra la lista de papeles y las dos formas de radicar.

## 3:00–4:10 · Cómo usamos AWS
- (Pantalla: diagrama del README)
- Amplify publica el sitio. API Gateway recibe las solicitudes y limita el abuso. Hay cuatro Lambdas definidas con SAM.
- **Bedrock**: entrevista y redacción. Muestra unas 10 líneas de `backend/src/shared/bedrock.ts` (`toolChoice` fuerza la respuesta en JSON validado).
- **Respaldo automático** (`conRespaldo` en el mismo archivo): "AWS todavía no habilita modelos de Bedrock en cuentas nuevas como la nuestra (lo confirmó AWS Support). Por eso diseñamos un modo guiado: si Bedrock no responde, la Lambda hace preguntas fijas y redacta con plantilla. La persona nunca se queda sin su tutela, y cuando AWS habilite Bedrock la IA se activa sin cambiar código." (Esto es un punto fuerte: resiliencia.)
- "La IA solo redacta hechos y pretensiones; la estructura legal es una plantilla fija. El nombre y la cédula nunca se envían al modelo."
- **Polly** lee cada pantalla (voz Lupe). La voz del usuario se dicta con el navegador; **Transcribe** queda integrado y se activa con una variable cuando la cuenta lo permita. **S3** guarda el PDF por 24 horas y lo entrega con un enlace que vence en 1 hora.
- Pruebas: 95 pruebas automáticas (muestra `npm test` en verde).

## 4:10–4:30 · Cierre
- "TutelaFácil convierte 'la EPS no me da la insulina' en una tutela lista para radicar, en 10 minutos, sin abogado y sin saber de leyes."
- "Es para cualquier persona, pero pensada primero para quien más se queda por fuera."
