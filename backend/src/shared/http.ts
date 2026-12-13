import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";

const MAX_BODY = 20 * 1024;
const MENSAJE_INTERNO = "Algo salió mal. Intenta de nuevo.";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
};

export function parseBody<T>(event: APIGatewayProxyEventV2): T {
  if (!event.body) throw new HttpError(400, "Solicitud inválida");
  const texto = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;
  if (texto.length > MAX_BODY) throw new HttpError(400, "Solicitud inválida");
  try {
    return JSON.parse(texto) as T;
  } catch {
    throw new HttpError(400, "Solicitud inválida");
  }
}

export function ok(body: unknown): APIGatewayProxyStructuredResultV2 {
  return { statusCode: 200, headers: HEADERS, body: JSON.stringify(body) };
}

export function fail(err: unknown): APIGatewayProxyStructuredResultV2 {
  if (err instanceof HttpError) {
    return { statusCode: err.status, headers: HEADERS, body: JSON.stringify({ error: err.message }) };
  }
  // Solo el nombre del error, nunca el contenido de la solicitud.
  console.error("Error interno:", (err as Error)?.name ?? "desconocido");
  return { statusCode: 500, headers: HEADERS, body: JSON.stringify({ error: MENSAJE_INTERNO }) };
}

export function texto(valor: unknown, max: number, opcional = false): string | undefined {
  if (valor === undefined || valor === null || valor === "") {
    if (opcional) return undefined;
    throw new HttpError(400, "Faltan datos en la solicitud");
  }
  if (typeof valor !== "string" || valor.length > max) {
    throw new HttpError(400, "Algún dato es demasiado largo o no es válido");
  }
  return valor.trim();
}
