# Guion del video: presentación + demo (objetivo 4:30, límite 5:00)

El texto está pensado para leerse en voz alta a ritmo tranquilo (unas 145 palabras por minuto). El personaje es ficticio y todos los datos de la demo son de prueba.

**Personaje:** doña María Rodríguez, 72 años, vive en Bogotá, tiene diabetes y su EPS lleva dos meses sin entregarle la insulina. Coincide con el botón "Usar datos de ejemplo" de la app.

**Cómo leer este guion:**
- **🖥️ Diapositiva N:** lo que se ve en pantalla. Avanzas a esa diapositiva y lees el texto que sigue.
- **📱 App** y **💻 GitHub:** los únicos dos momentos en que sales de la presentación.
- **🎙️ Doña María:** lo dices en el micrófono de la app, con voz pausada, como ella. Eso es lo que Transcribe convierte en texto.
- Lo que va entre corchetes es una acción: no se lee.

**Antes de grabar:** deja abiertas dos pestañas además de la presentación: la app (https://main.dp3jrjzr1d4j2.amplifyapp.com, recargada con Ctrl+Shift+R) y el repositorio (https://github.com/KuilmerHC/tutela-facil). Así cambias de pestaña sin buscar nada.

---

## Parte 1: El problema (0:00 – 1:45)

### 🖥️ Diapositiva 1: Portada (0:00 – 0:08)

Hola. Este es TutelaFácil, nuestro proyecto para el Reto de Impacto Social.

### 🖥️ Diapositiva 2: Doña María (0:08 – 0:30)

Esta es doña María. Tiene 72 años, es diabética y necesita insulina todos los días, pero hace dos meses su EPS dejó de entregársela. Ya terminó en urgencias. No tiene abogado ni sabe por dónde empezar.

### 🖥️ Diapositiva 3: Colombia (0:30 – 0:45)

Su historia es la de miles de colombianos. En 2025 se presentaron más de 312 mil tutelas por salud, casi una de cada tres tutelas del país, y las EPS recibieron más de 2 millones de quejas.

### 🖥️ Diapositiva 4: ¿Qué es una tutela? (0:45 – 1:10)

¿Y qué es una tutela? Es la acción del artículo 86 de la Constitución para que cualquier persona le pida a un juez proteger un derecho fundamental, y desde la Ley 1751 de 2015 la salud lo es. Es gratis, no necesita abogado, el juez decide en máximo diez días y, si hay urgencia, puede ordenar una medida provisional de inmediato.

### 🖥️ Diapositiva 5: El problema (1:10 – 1:25)

El problema es que hay que escribirla, con hechos, normas y pretensiones. Y quienes más la necesitan tienen menos herramientas: solo el 18 % de los mayores de 65 años usa internet con regularidad.

### 🖥️ Diapositiva 6: Latinoamérica (1:25 – 1:45)

Y pasa en toda Latinoamérica. En México, más de 20 mil pacientes se han amparado para conseguir medicamentos. En Brasil, las demandas por salud superaron las 660 mil en 2024. En Costa Rica llegan dos amparos por hora contra la Caja del Seguro Social. Y en Chile hubo 376 mil recursos contra las aseguradoras en 2019.

## Parte 2: La solución y la demo (1:45 – 3:25)

### 🖥️ Diapositiva 7: La solución (1:45 – 1:58)

Por eso creamos TutelaFácil: un asistente que acompaña a la persona paso a paso. Escucha, habla, responde y radica.

### 🖥️ Diapositiva 8: Demo en vivo (1:58 – 2:02)

Veámoslo con doña María.

### 📱 App: Momento 1, Escuchar (2:02 – 2:15)

[Cambiar a la pestaña de la app, en la bienvenida]

Doña María no ve bien la letra pequeña, así que cada pantalla se puede escuchar.

[Pulsar "Escuchar". Quedarse callado unos 5 segundos mientras suena la voz de Polly. Pulsar "Escuchar (detener)" y luego "Empezar"]

### 📱 App: Momento 2, Hablar (2:15 – 2:45)

[Elegir "Un medicamento". En "¿Qué pasó?", pulsar "Hablar en vez de escribir" y aceptar el micrófono]

Y tampoco tiene que escribir: lo cuenta con su voz.

🎙️ **Doña María** (al micrófono, despacio):
> "Buenos días. Yo tengo setenta y dos años y soy diabética. La EPS no me entrega la insulina desde hace dos meses. Me dicen que no hay autorización. Ya me tocó ir a urgencias porque se me subió el azúcar."

[Pulsar "Terminar de hablar". Mientras dice "Entendiendo lo que dijiste…", leer la frase de abajo. Cortar el resto de la espera al editar]

Amazon Transcribe convierte su voz en texto.

[Cuando aparezca el relato escrito, pulsar "Continuar"]

### 📱 App: Momento 3, Preguntas, revisión y PDF (2:45 – 3:25)

[Responder con los botones grandes: qué hizo la EPS, desde cuándo, orden médica "Sí", riesgo grave "Sí, es grave"]

Luego responde preguntas sencillas con botones grandes. La más importante: si la demora pone en riesgo su vida. Ella responde que sí, es grave.

[Datos: "Usar datos de ejemplo" y "Crear mi tutela"]

Escribe sus datos y la app redacta la tutela.

[Revisión: bajar despacio por la hoja]

Como el caso es grave, la tutela pide una medida provisional para que el juez ordene la entrega de la insulina sin esperar el fallo.

[Listo: aparece el sello. Pulsar "Descargar" y mostrar la lista de papeles]

Al final descarga su PDF, ve qué papeles adjuntar y cómo radicarla: en línea o en cualquier juzgado.

## Parte 3: Cómo usamos AWS (3:25 – 4:20)

### 🖥️ Diapositiva 9: Arquitectura (3:25 – 3:45)

[Volver a la pestaña de la presentación]

Todo corre en AWS, sin servidores. Amplify publica el sitio, API Gateway recibe las solicitudes y cuatro funciones Lambda, definidas con SAM y CloudFormation, hacen el trabajo. Transcribe convierte la voz en texto, Polly lee cada pantalla, S3 guarda el PDF solo 24 horas y CloudWatch registra errores sin datos personales.

### 🖥️ Diapositiva 10: Resiliencia (3:45 – 4:07)

La entrevista y la redacción están integradas con Amazon Bedrock. AWS todavía no lo habilita en cuentas nuevas como la nuestra, así que diseñamos un respaldo: la Lambda sigue con una entrevista guiada y una plantilla legal. Doña María nunca se queda sin su tutela, y cuando AWS lo habilite, la IA se activa sin cambiar código. Su nombre y su cédula nunca se envían al modelo, y el proyecto tiene 95 pruebas automáticas.

### 🖥️ Diapositiva 11: GitHub (4:07 – 4:20)

Todo el código está abierto en GitHub.

### 💻 GitHub (unos 8 segundos, sin hablar o con una frase)

[Cambiar a la pestaña del repositorio. Bajar por el README hasta el diagrama de arquitectura y abrir backend/template.yaml un segundo]

Con la infraestructura como código y un README que explica cómo desplegarlo.

## Parte 4: Cierre (4:20 – 4:35)

### 🖥️ Diapositiva 12: Cierre

[Volver a la presentación]

TutelaFácil convierte "la EPS no me da la insulina" en una tutela lista para radicar, en diez minutos, sin abogado y sin saber de leyes. Es para cualquier persona, pero pensada primero para quienes, como doña María, siempre se quedan por fuera. Gracias.

---

## Fuentes de las cifras

- Colombia, tutelas en salud 2025 (unas 312.500, +17,9 %) y PQRD contra EPS (2.048.435): informe de la Defensoría del Pueblo, ya citado en el README.
- Colombia, uso de internet de mayores de 65 (18,1 %): DANE, 2021.
- Brasil, casos nuevos de salud: de 344.220 (2020) a 663.864 (2024), CNJ: [Diagnóstico del CNJ](https://www.cnj.jus.br/diagnostico-do-cnj-aponta-alto-indice-de-procedencia-e-baixa-conciliacao-em-acoes-de-saude/), [Correio da Manhã](https://www.correiodamanha.com.br/economia/justica/2026/03/263340-judicializacao-da-saude-cai-mas-estoque-segue-alto.html).
- Costa Rica, unos dos amparos por hora contra la CCSS (2025) y 16.109 amparos de salud resueltos en 2024: [Teletica](https://www.teletica.com/nacional/casi-ocho-mil-recursos-de-amparo-contra-ccss-han-llegado-a-sala-iv-en-2025_388738), [Delfino](https://delfino.cr/2025/01/sala-iv-rompio-record-de-casos-ingresados-y-resueltos-durante-2024).
- Chile, 376.732 recursos de protección contra Isapres en 2019 (Poder Judicial): [La Tercera](https://www.latercera.com/la-tercera-pm/noticia/recursos-contra-isapres-marcan-record-y-llegan-a-376-mil-durante-2019/1005083/).
- México, más de 20.000 pacientes amparados para obtener medicamentos (Colectivo Cero Desabasto): [Expansión, 2025](https://politica.expansion.mx/mexico/2025/10/16/pacientes-temen-que-ley-de-amparo-sea-un-obstaculo). 16,9 millones de recetas no surtidas en 2022: [Expansión, 2023](https://politica.expansion.mx/mexico/2023/05/31/sector-salud-no-surtio-16-9-millones-de-recetas-en-2022-reporta-cero-desabasto).

## Consejos de grabación

- Ensaya una vez completo con cronómetro, cambiando de pestaña como en el guion.
- Corta en la edición la espera de Transcribe (unos 15 segundos): así ganas tiempo sin perder nada.
- Si el ensayo pasa de 4:45, recorta primero la diapositiva 6 (Latinoamérica) y luego el paso por GitHub.
- Presenta las diapositivas en pantalla completa: las cifras y tarjetas aparecen con una animación corta.
- Para la app, usa el modo responsive del navegador (por ejemplo, 390 × 844) para que se vea como un celular.
- Cada diapositiva tiene este mismo texto en sus notas del orador.
