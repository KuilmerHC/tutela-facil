import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { parseBody, ok, fail, texto, HttpError } from "../shared/http";
import { callTool, conRespaldo, esTexto, ERROR_MODELO } from "../shared/bedrock";
import { entrevistaGuiada } from "../guiado/guiado";
import { CATEGORIAS, type Caso, type Categoria, type RespuestaPrevia } from "../shared/types";
import { SYSTEM_ENTREVISTA, SCHEMA_ENTREVISTA, SCHEMA_CIERRE, CIERRE_FORZADO } from "./prompt";

const MAX_PREGUNTAS = 5;

export type SalidaEntrevista =
  | { estado: "pregunta"; pregunta: string; opciones?: string[] }
  | { estado: "completo"; caso: Caso }
  | { estado: "no_aplica"; mensaje: string };

export function esCaso(v: unknown): v is Caso {
  const c = v as Caso;
  return (
    !!c &&
    typeof c === "object" &&
    CATEGORIAS.includes(c.categoria) &&
    esTexto(c.servicio, 300) &&
    esTexto(c.eps_conducta, 500) &&
    esTexto(c.fecha_inicio_aprox, 200) &&
    typeof c.tiene_orden_medica === "boolean" &&
    typeof c.urgente === "boolean" &&
    esTexto(c.resumen_sencillo, 600) &&
    (c.diagnostico === undefined || typeof c.diagnostico === "string")
  );
}

function esSalida(v: unknown): v is SalidaEntrevista {
  const s = v as Record<string, unknown>;
  if (!s || typeof s !== "object") return false;
  if (s.estado === "pregunta") {
    return esTexto(s.pregunta, 300) && (s.opciones === undefined || Array.isArray(s.opciones));
  }
  if (s.estado === "completo") return esCaso(s.caso);
  if (s.estado === "no_aplica") return esTexto(s.mensaje, 1000);
  return false;
}

// Devuelve solo los campos del estado, sin basura extra del modelo.
function limpiar(s: SalidaEntrevista): SalidaEntrevista {
  if (s.estado === "pregunta") {
    const opciones = s.opciones?.filter((o) => typeof o === "string" && o.trim()).slice(0, 6);
    return opciones?.length ? { estado: "pregunta", pregunta: s.pregunta, opciones } : { estado: "pregunta", pregunta: s.pregunta };
  }
  if (s.estado === "completo") return { estado: "completo", caso: s.caso };
  return { estado: "no_aplica", mensaje: s.mensaje };
}

function leerEntrada(body: Record<string, unknown>) {
  const categoria = body.categoria as Categoria;
  if (!CATEGORIAS.includes(categoria)) throw new HttpError(400, "Categoría no válida");
  const relato = texto(body.relato, 2000)!;
  if (!Array.isArray(body.respuestas) || body.respuestas.length > MAX_PREGUNTAS) {
    throw new HttpError(400, "Respuestas no válidas");
  }
  const respuestas: RespuestaPrevia[] = body.respuestas.map((r: Record<string, unknown>) => ({
    pregunta: texto(r?.pregunta, 300)!,
    respuesta: texto(r?.respuesta, 500)!,
  }));
  return { categoria, relato, respuestas };
}

export const handler = async (event: APIGatewayProxyEventV2) => {
  try {
    const { categoria, relato, respuestas } = leerEntrada(parseBody(event));
    const forzarCierre = respuestas.length >= MAX_PREGUNTAS;

    const partes = [
      `Tipo de problema: ${categoria}`,
      `Lo que cuenta la persona: """${relato}"""`,
      ...respuestas.map((r, i) => `Pregunta ${i + 1}: ${r.pregunta}\nRespuesta: """${r.respuesta}"""`),
    ];
    if (forzarCierre) partes.push(CIERRE_FORZADO);

    const salida = await conRespaldo(
      () =>
        callTool({
          system: SYSTEM_ENTREVISTA,
          messages: [{ role: "user", content: [{ text: partes.join("\n\n") }] }],
          toolName: "responder_entrevista",
          description: "Devuelve la siguiente pregunta, el caso completo o que el caso no aplica.",
          schema: forzarCierre ? SCHEMA_CIERRE : SCHEMA_ENTREVISTA,
          validate: esSalida,
        }),
      () => entrevistaGuiada(categoria, respuestas),
    );

    if (forzarCierre && salida.estado === "pregunta") throw new HttpError(502, ERROR_MODELO);
    return ok(limpiar(salida));
  } catch (err) {
    return fail(err);
  }
};
