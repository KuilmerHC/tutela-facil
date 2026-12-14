import { randomUUID } from "node:crypto";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { parseBody, ok, fail, texto, HttpError } from "../shared/http";
import { callTool, conRespaldo, esListaTextos } from "../shared/bedrock";
import { redaccionGuiada } from "../guiado/guiado";
import { esCaso } from "../entrevista/handler";
import type { Caso, DatosPersona, Redaccion } from "../shared/types";
import { buildTutelaDoc, docATexto, anexosPara } from "./plantilla";
import { renderPdf } from "./pdf";

const s3 = new S3Client({});

const SYSTEM_REDACCION = `Eres un asistente que redacta la parte de HECHOS y PRETENSIONES de una acción de tutela en Colombia por vulneración del derecho a la salud, a partir de un caso ya resumido.

Reglas:
- Escribe en primera persona (la persona que presenta la tutela), con tono formal pero claro y fácil de leer.
- Usa SOLO la información del caso. No inventes fechas, nombres, cifras, diagnósticos, ni normas. Si un dato dice "no indicado", no lo menciones.
- No incluyas nombres ni números de identificación (se agregan después).
- Hechos: entre 3 y 6 párrafos cortos, en orden cronológico, sin numerarlos.
- Pretensiones: la principal es ordenar a la EPS que autorice y entregue o preste el servicio dentro de las 48 horas siguientes al fallo. Si el caso es urgente, agrega una pretensión de tratamiento integral para la enfermedad. Máximo 4 pretensiones, sin numerarlas.
- Responde usando la herramienta redactar_tutela.`;

const SCHEMA_REDACCION = {
  type: "object",
  properties: {
    hechos: { type: "array", items: { type: "string" } },
    pretensiones: { type: "array", items: { type: "string" } },
  },
  required: ["hechos", "pretensiones"],
};

const esRedaccion = (v: unknown): v is Redaccion => {
  const r = v as Redaccion;
  return !!r && esListaTextos(r.hechos, 1, 8, 600) && esListaTextos(r.pretensiones, 1, 5, 600);
};

function leerDatos(d: Record<string, unknown> | undefined): DatosPersona {
  if (!d || typeof d !== "object") throw new HttpError(400, "Faltan tus datos");
  return {
    nombre: texto(d.nombre, 120)!,
    cedula: texto(d.cedula, 20)!,
    ciudad: texto(d.ciudad, 80)!,
    eps: texto(d.eps, 120)!,
    direccion: texto(d.direccion, 200, true),
    correo: texto(d.correo, 120, true),
  };
}

export const handler = async (event: APIGatewayProxyEventV2) => {
  try {
    const body = parseBody<{ caso: unknown; datos: Record<string, unknown> }>(event);
    if (!esCaso(body.caso)) throw new HttpError(400, "El caso no es válido");
    const caso: Caso = body.caso;
    const datos = leerDatos(body.datos);

    // Solo el caso (sin datos personales) va al modelo.
    const red = await conRespaldo(
      () =>
        callTool({
          system: SYSTEM_REDACCION,
          messages: [{ role: "user", content: [{ text: `Caso:\n${JSON.stringify(caso, null, 2)}` }] }],
          toolName: "redactar_tutela",
          description: "Devuelve los hechos y las pretensiones de la tutela.",
          schema: SCHEMA_REDACCION,
          validate: esRedaccion,
        }),
      () => redaccionGuiada(caso),
    );

    const doc = buildTutelaDoc(caso, datos, red, new Date());
    const pdf = await renderPdf(doc);

    const Key = `tutelas/${randomUUID()}.pdf`;
    const Bucket = process.env.BUCKET;
    await s3.send(new PutObjectCommand({ Bucket, Key, Body: pdf, ContentType: "application/pdf" }));
    const url_pdf = await getSignedUrl(
      s3,
      new GetObjectCommand({ Bucket, Key, ResponseContentDisposition: 'attachment; filename="tutela.pdf"' }),
      { expiresIn: 3600 },
    );

    return ok({ url_pdf, texto_tutela: docATexto(doc), anexos: anexosPara(caso) });
  } catch (err) {
    return fail(err);
  }
};
