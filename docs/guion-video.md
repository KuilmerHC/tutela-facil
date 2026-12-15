# Guion del video: texto para leer (objetivo 4:30, límite 5:00)

El texto está pensado para leerse en voz alta a ritmo tranquilo (unas 145 palabras por minuto). Lo que va entre corchetes es lo que se ve en pantalla: no se lee. El personaje es ficticio y todos los datos de la demo son de prueba.

**Personaje:** doña María Rodríguez, 72 años, vive en Bogotá, tiene diabetes y su EPS lleva dos meses sin entregarle la insulina. Coincide con el botón "Usar datos de ejemplo" de la app.

Hay dos tipos de texto:
- **Narrador:** lo lees con tu voz normal.
- **🎙️ Doña María:** lo dices en el micrófono de la app, con voz pausada, como ella. Eso es lo que Transcribe convierte en texto.

---

## 1. La historia (0:00 – 0:30)

[Pantalla: bienvenida de TutelaFácil]

Esta es doña María. Tiene 72 años, es diabética y necesita insulina todos los días, pero hace dos meses su EPS dejó de entregársela. Ya terminó en urgencias. No tiene abogado ni sabe por dónde empezar.

## 2. El problema en Colombia y qué es una tutela (0:30 – 1:20)

[Pantalla: cifras sobre fondo simple, o el README]

Su historia es la de miles de colombianos. En 2025 se presentaron más de 312 mil tutelas por salud, casi una de cada tres tutelas del país, y las EPS recibieron más de 2 millones de quejas, sobre todo por servicios y citas negadas.

¿Y qué es una tutela? Es la acción del artículo 86 de la Constitución para que cualquier persona le pida a un juez proteger un derecho fundamental. Desde la Ley 1751 de 2015, la salud es un derecho fundamental. Es gratis, no necesita abogado, el juez decide en máximo diez días y, si hay urgencia, puede ordenar una medida provisional de inmediato.

El problema es que hay que escribirla, con hechos, normas y pretensiones. Y las personas que más la necesitan son las que menos herramientas tienen: en Colombia, solo el 18 % de los mayores de 65 años usa internet con regularidad.

## 3. No es solo Colombia (1:20 – 1:45)

[Pantalla: cuatro cifras, una por país]

Esto pasa en toda Latinoamérica. En México, más de 20 mil pacientes han tenido que ampararse para conseguir sus medicamentos. En Brasil, las demandas por salud casi se duplicaron en cuatro años y llegaron a más de 660 mil en 2024. En Costa Rica, llegan cerca de dos recursos de amparo por hora contra la Caja del Seguro Social. En Chile, en 2019 se presentaron más de 376 mil recursos contra las aseguradoras de salud.

## 4. La demo: TutelaFácil ayuda a doña María (1:45 – 3:20)

[Pantalla: la app en el celular o en modo responsive]

Por eso creamos TutelaFácil: un asistente que acompaña a la persona, paso a paso, hasta tener su tutela lista para radicar.

### Momento 1: Escuchar

Doña María no ve bien la letra pequeña. Por eso cada pantalla tiene un botón para escucharla.

[Pulsar "Escuchar" en la bienvenida. Quedarse callado unos 5 segundos para que se oiga la voz de Polly. Pulsar "Escuchar (detener)" y luego "Empezar"]

### Momento 2: Hablar

[Elegir "Un medicamento". En la pantalla "¿Qué pasó?", pulsar "Hablar en vez de escribir" y aceptar el permiso del micrófono]

Y tampoco tiene que escribir: lo cuenta con su voz.

🎙️ **Doña María** (al micrófono, despacio):
> "Buenos días. Yo tengo setenta y dos años y soy diabética. La EPS no me entrega la insulina desde hace dos meses. Me dicen que no hay autorización. Ya me tocó ir a urgencias porque se me subió el azúcar."

[Pulsar "Terminar de hablar". Aparece "Entendiendo lo que dijiste…" durante unos 15 segundos: cortar esa espera al editar o decir la frase de abajo mientras carga]

Mientras tanto, Amazon Transcribe convierte su voz en texto.

[El relato aparece escrito en el cuadro. Pulsar "Continuar"]

### Momento 3: Preguntas, revisión y PDF

[Responder las preguntas con los botones grandes] Luego responde preguntas sencillas con botones grandes. La más importante: si la demora pone en riesgo su vida. Ella responde que sí, es grave.

[Datos: "Usar datos de ejemplo" y "Crear mi tutela"] Escribe sus datos y la app redacta la tutela.

[Revisión: bajar por la hoja] La app le explica en palabras simples qué va a pedir. Como el caso es grave, la tutela pide una medida provisional para que el juez ordene la entrega de la insulina sin esperar el fallo.

[Listo: sello, "Descargar", lista de papeles] Al final, María descarga su PDF, ve la lista de papeles que debe adjuntar y las dos formas de radicarla: en línea o en cualquier juzgado.

## 5. Cómo usamos AWS (3:15 – 4:15)

[Pantalla: diagrama de arquitectura del README]

Todo corre en AWS, sin servidores. Amplify publica el sitio, API Gateway recibe las solicitudes y cuatro funciones Lambda, definidas con SAM y CloudFormation, hacen el trabajo. Amazon Transcribe convierte la voz de María en texto, y Amazon Polly lee cada pantalla en voz alta. Amazon S3 guarda el PDF solo 24 horas, y CloudWatch registra errores sin datos personales.

[Pantalla: backend/src/shared/bedrock.ts]

La entrevista y la redacción están integradas con Amazon Bedrock. AWS todavía no habilita Bedrock en cuentas nuevas como la nuestra, así que diseñamos un respaldo: si Bedrock no responde, la Lambda sigue con una entrevista guiada y una plantilla legal fija. María nunca se queda sin su tutela, y cuando AWS habilite el modelo, la IA se activa sin cambiar código. El nombre y la cédula nunca se envían al modelo.

[Pantalla: pruebas en verde] El proyecto tiene 95 pruebas automáticas.

## 6. Cierre (4:15 – 4:30)

[Pantalla: la tutela de María terminada]

TutelaFácil convierte "la EPS no me da la insulina" en una tutela lista para radicar, en diez minutos, sin abogado y sin saber de leyes. Es para cualquier persona, pero pensada primero para quienes, como María, siempre se quedan por fuera.

---

## Fuentes de las cifras

- Colombia, tutelas en salud 2025 (unas 312.500, +17,9 %) y PQRD contra EPS (2.048.435): informe de la Defensoría del Pueblo, ya citado en el README.
- Colombia, uso de internet de mayores de 65 (18,1 %): DANE, 2021.
- Brasil, casos nuevos de salud: de 344.220 (2020) a 663.864 (2024), CNJ: [Diagnóstico del CNJ](https://www.cnj.jus.br/diagnostico-do-cnj-aponta-alto-indice-de-procedencia-e-baixa-conciliacao-em-acoes-de-saude/), [Correio da Manhã](https://www.correiodamanha.com.br/economia/justica/2026/03/263340-judicializacao-da-saude-cai-mas-estoque-segue-alto.html).
- Costa Rica, unos dos amparos por hora contra la CCSS (2025) y 16.109 amparos de salud resueltos en 2024: [Teletica](https://www.teletica.com/nacional/casi-ocho-mil-recursos-de-amparo-contra-ccss-han-llegado-a-sala-iv-en-2025_388738), [Delfino](https://delfino.cr/2025/01/sala-iv-rompio-record-de-casos-ingresados-y-resueltos-durante-2024).
- Chile, 376.732 recursos de protección contra Isapres en 2019 (Poder Judicial): [La Tercera](https://www.latercera.com/la-tercera-pm/noticia/recursos-contra-isapres-marcan-record-y-llegan-a-376-mil-durante-2019/1005083/).
- México, más de 20.000 pacientes amparados para obtener medicamentos (Colectivo Cero Desabasto): [Expansión, 2025](https://politica.expansion.mx/mexico/2025/10/16/pacientes-temen-que-ley-de-amparo-sea-un-obstaculo). 16,9 millones de recetas no surtidas en 2022: [Expansión, 2023](https://politica.expansion.mx/mexico/2023/05/31/sector-salud-no-surtio-16-9-millones-de-recetas-en-2022-reporta-cero-desabasto).

## Consejos de grabación

- Ensaya la demo una vez antes de grabar: Transcribe tarda unos 15 segundos. Si quieres, corta esa espera al editar.
- Lee el texto con calma. Si el ensayo pasa de 4:45, recorta primero la sección 3.
- Corta en la edición la espera de Transcribe (unos 15 segundos): así ganas tiempo sin perder nada.
- Graba con la ventana del navegador en modo responsive (por ejemplo, 390 × 844) para que se vea como un celular.
