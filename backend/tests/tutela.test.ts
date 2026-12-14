import { describe, it, expect, beforeEach, vi } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { caso, datos, redaccion } from "./fixtures";

vi.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: vi.fn(async () => "https://s3.example/tutela.pdf?firma"),
}));

const { handler } = await import("../src/tutela/handler");

const bedrock = mockClient(BedrockRuntimeClient);
const s3 = mockClient(S3Client);
process.env.MODEL_ID = "test-model";
process.env.BUCKET = "bucket-prueba";

const evento = (body: unknown) => ({ body: JSON.stringify(body) } as unknown as APIGatewayProxyEventV2);
const llamar = async (body: unknown) => {
  const r = (await handler(evento(body))) as { statusCode: number; body: string };
  return { status: r.statusCode, json: JSON.parse(r.body) };
};
const conRedaccion = (input: unknown) =>
  bedrock.on(ConverseCommand).resolves({
    output: { message: { role: "assistant", content: [{ toolUse: { toolUseId: "1", name: "redactar_tutela", input: input as never } }] } },
  });

beforeEach(() => {
  bedrock.reset();
  s3.reset();
  s3.on(PutObjectCommand).resolves({});
});

describe("POST /tutela", () => {
  it("genera el PDF, lo sube a S3 y devuelve la URL", async () => {
    conRedaccion(redaccion());
    const r = await llamar({ caso: caso(), datos: datos() });
    expect(r.status).toBe(200);
    expect(r.json.url_pdf).toBe("https://s3.example/tutela.pdf?firma");
    expect(r.json.anexos).toContain("Copia de la cédula de ciudadanía");
    const put = s3.commandCalls(PutObjectCommand)[0].args[0].input;
    expect(put.Bucket).toBe("bucket-prueba");
    expect(put.Key).toMatch(/^tutelas\/.+\.pdf$/);
    expect(put.ContentType).toBe("application/pdf");
  });

  it("el enlace del PDF dura una hora", async () => {
    const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
    conRedaccion(redaccion());
    await llamar({ caso: caso(), datos: datos() });
    expect(vi.mocked(getSignedUrl).mock.calls.at(-1)![2]).toEqual({ expiresIn: 3600 });
  });

  it("el texto de la tutela incluye el nombre de la persona", async () => {
    conRedaccion(redaccion());
    const r = await llamar({ caso: caso(), datos: datos() });
    expect(r.json.texto_tutela).toContain("José Muñoz Peña");
  });

  it("no envía datos personales a Bedrock", async () => {
    conRedaccion(redaccion());
    await llamar({ caso: caso(), datos: datos() });
    const enviado = JSON.stringify(bedrock.commandCalls(ConverseCommand)[0].args[0].input);
    expect(enviado).not.toContain("1000000001");
    expect(enviado).not.toContain("José Muñoz Peña");
  });

  it("si Bedrock rechaza la operación, redacta con la plantilla guiada", async () => {
    bedrock.on(ConverseCommand).rejects(Object.assign(new Error("Operation not allowed"), { name: "ValidationException" }));
    const r = await llamar({ caso: caso(), datos: datos() });
    expect(r.status).toBe(200);
    expect(r.json.texto_tutela).toContain("insulina glargina");
  });

  it("rechaza nombre vacío", async () => {
    expect((await llamar({ caso: caso(), datos: datos({ nombre: "" }) })).status).toBe(400);
  });

  it("rechaza un caso inválido", async () => {
    expect((await llamar({ caso: { servicio: "x" }, datos: datos() })).status).toBe(400);
  });

  it("responde 502 si la redacción no tiene hechos", async () => {
    conRedaccion(redaccion({ hechos: [] }));
    expect((await llamar({ caso: caso(), datos: datos() })).status).toBe(502);
  });

  it("responde 500 sin filtrar el error si S3 falla", async () => {
    conRedaccion(redaccion());
    s3.on(PutObjectCommand).rejects(new Error("AccessDenied bucket-prueba"));
    const r = await llamar({ caso: caso(), datos: datos() });
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.json)).not.toContain("AccessDenied");
  });
});
