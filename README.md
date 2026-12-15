# TutelaFácil

**Tu tutela de salud, paso a paso.** Un asistente web que guía a cualquier persona, sobre todo a adultos mayores, para escribir una acción de tutela cuando su EPS le niega o le demora un medicamento, una cita o un procedimiento. La persona puede hablar o escribir, y escuchar cada pantalla.

Proyecto para el **Hackathon AWS desde Cero** de Código Facilito, reto 3: Impacto Social.

- **Demo:** https://main.dp3jrjzr1d4j2.amplifyapp.com
- **Video:** `<pendiente>`

## El problema

En Colombia la tutela es el camino que funciona para que una EPS entregue lo que la persona necesita: es gratuita, no requiere abogado y el juez debe decidir en 10 días. Aun así, muchas personas no la usan porque no saben que existe, no saben redactarla o no pueden con el canal digital. Tutela en Línea pide subir un documento ya escrito que cumpla los requisitos legales.

- Hubo cerca de **312.500 tutelas en salud en 2025**, un 17,9 % más que en 2024. Son alrededor del 34 % de todas las tutelas del país ([El Espectador](https://www.elespectador.com/salud/tutelas-en-salud-aumentaron-en-un-1792-en-2025-defensoria/), [Consultorsalud](https://consultorsalud.com/defensoria-alerta-por-aumento-de-tutelas-salud/)).
- Supersalud recibió **2.048.435 quejas en salud en 2025**. Los motivos principales fueron la negación de servicios ya autorizados (374.393) y la negación de citas (331.511) ([El Colombiano](https://www.elcolombiano.com/colombia/supersalud-2026-cerro-514000-quejas-usuarios-OH34884578)).
- En 2021 solo el **18,1 % de los mayores de 65 años** usaba internet con regularidad, según el DANE ([Alcaldía de Bogotá](https://bogota.gov.co/en/node/209419)).

## Cómo funciona

1. **Bienvenida.** Explica qué es una tutela en tres frases.
2. **¿Qué te pasó?** La persona elige el tipo de problema y lo cuenta con sus palabras, por voz o por escrito.
3. **Preguntas.** La IA pregunta solo lo que falta, una cosa a la vez y con botones grandes. Hace como máximo 5 preguntas.
4. **Tus datos.** Nombre, cédula, ciudad y EPS. Hay un botón para usar datos de ejemplo.
5. **Revisión.** Muestra en lenguaje sencillo lo que se le pedirá al juez, junto con la tutela completa.
6. **Listo.** Permite descargar el PDF, muestra la lista de papeles que hay que adjuntar y explica cómo radicar la tutela por internet o en persona, y qué pasa después.

Todas las pantallas tienen un botón **🔊 Escuchar**.

## Arquitectura

```mermaid
flowchart LR
  U[Persona<br/>celular o PC] -->|HTTPS| AMP[AWS Amplify Hosting<br/>React + Vite]
  U -->|POST JSON| APIGW[Amazon API Gateway<br/>HTTP API + límite de solicitudes]
  APIGW --> L1[Lambda<br/>entrevista]
  APIGW --> L2[Lambda<br/>tutela]
  APIGW --> L3[Lambda<br/>voz]
  APIGW --> L4[Lambda<br/>transcribir]
  L1 --> BR[Amazon Bedrock<br/>Converse + tool use]
  L2 --> BR
  L2 --> S3[(Amazon S3<br/>privado, borra a las 24 h)]
  L3 --> POL[Amazon Polly<br/>voz neural Lupe]
  L4 --> TR[Amazon Transcribe<br/>es-US]
  U -.->|sube audio, POST firmado| S3
  TR --> S3
```

| Servicio AWS | Para qué lo usamos |
|---|---|
| **Amplify Hosting** | Publica el frontend con URL pública y despliegue automático desde GitHub. |
| **API Gateway (HTTP API)** | Expone 4 rutas `POST`, con CORS y límite de 5 solicitudes por segundo (ráfaga de 10) para controlar el costo. |
| **Lambda (Node.js 22, arm64)** | Cuatro funciones pequeñas sin servidor que mantener. Se definen con **AWS SAM**. |
| **Bedrock** | Entiende el relato libre, hace las preguntas que faltan y redacta los hechos y las peticiones de la tutela. Usa *tool use* para obtener JSON validado. |
| **Polly** | Lee en voz alta cada pantalla y el resumen de la tutela. |
| **Transcribe** (opcional) | Convierte en texto lo que la persona dice por el micrófono. No está incluido en el plan gratuito de AWS, así que la demo usa el dictado del navegador. Se activa con `VITE_USAR_TRANSCRIBE=true`. |
| **S3** | Guarda el PDF y el audio de forma temporal. El bucket es privado, el enlace del PDF dura 1 hora y los objetos se borran a las 24 horas. |
| **CloudWatch Logs** | Registros con retención de 7 días y sin datos personales. |

### Decisiones de diseño

- **La IA no inventa la estructura legal.** Bedrock redacta solo los *hechos* y las *pretensiones*. El resto del documento es una plantilla fija basada en el Decreto 2591 de 1991: derechos vulnerados (art. 49 de la Constitución y Ley 1751 de 2015), juramento (art. 37) y medida provisional (art. 7) cuando el caso es urgente.
- **Los datos personales no van a la IA.** El nombre y la cédula se agregan después, en la plantilla.
- **No hay base de datos.** El caso vive solo en el navegador.
- **El modelo se puede cambiar.** `ModelId` es un parámetro, así que se puede usar Amazon Nova o Claude en Bedrock sin tocar código.
- **Respaldo automático sin IA.** Si Amazon Bedrock no está disponible (como pasa hoy en la cuenta de la demo: AWS Support confirmó que aún no habilita modelos para cuentas nuevas), las Lambdas pasan solas a un **modo guiado**: 5 preguntas fijas por tipo de caso y una redacción de plantilla. La persona recibe la misma tutela. Cuando Bedrock se habilita, la IA vuelve a funcionar sin cambiar código.
- **Hay respaldos.** Si Polly falla, se usa la voz del navegador. Si Transcribe falla, se usa el dictado del navegador o se puede escribir.

## Estructura

```
backend/   Lambdas en TypeScript, pruebas con Vitest y plantilla SAM (template.yaml)
frontend/  React + Vite con pruebas de Vitest y Testing Library
docs/      Diseño, plan y guion del video
```

## Correr las pruebas

```bash
cd backend && npm ci && npm test     # 65 pruebas
cd frontend && npm ci && npm test    # 30 pruebas
```

## Desplegar

Requisitos: cuenta de AWS, AWS CLI configurada (`aws login`) y SAM CLI. Usa la región de tu cuenta, por ejemplo `us-east-2`.

```bash
# 1. Backend
cd backend
npm ci
npm run build
sam deploy --region us-east-2 --parameter-overrides ModelId=us.amazon.nova-pro-v1:0
# copia el valor de ApiUrl que aparece en Outputs

# 2. Frontend (Amplify Hosting)
aws amplify create-app --region us-east-2 --name tutela-facil --platform WEB
aws amplify create-branch --region us-east-2 --app-id <APP_ID> --branch-name main
scripts/desplegar-frontend.sh <APP_ID> <ApiUrl> us-east-2
# Alternativa: conectar este repositorio desde la consola de Amplify (monorepo "frontend", variable VITE_API_URL)
```

Para borrar todo: `sam delete --stack-name tutela-facil` y eliminar la app en Amplify.

## Costo estimado

Para desarrollo y demo, entre **USD 3 y 8**. Lambda, API Gateway y S3 quedan prácticamente dentro de la capa gratuita, y el gasto principal es Bedrock (de centavos a pocos dólares). El límite de solicitudes de API Gateway y una alarma de AWS Budgets evitan sorpresas.

## Aviso

TutelaFácil ofrece orientación general y **no reemplaza la asesoría de un abogado**. La demo usa solo datos ficticios.
