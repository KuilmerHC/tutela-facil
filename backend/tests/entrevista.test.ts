import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { handler } from "../src/entrevista/handler";
import { caso } from "./fixtures";

const bedrock = mockClient(BedrockRuntimeClient);
process.env.MODEL_ID = "test-model";

const evento = (body: unknown) => ({ body: JSON.stringify(body) } as unknown as APIGatewayProxyEventV2);
const base = { categoria: "medicamento", relato: "La EPS no me entrega la insulina", respuestas: [] as unknown[] };
const cinco = Array.from({ length: 5 }, () => ({ pregunta: "¿algo?", respuesta: "no sé" }));

const conTool = (input: unknown) =>
  bedrock.on(ConverseCommand).resolves({
    output: { message: { role: "assistant", content: [{ toolUse: { toolUseId: "1", name: "responder_entrevista", input: input as never } }] } },
  });

const llamar = async (body: unknown) => {
  const r = (await handler(evento(body))) as { statusCode: number; body: string };
  return { status: r.statusCode, json: JSON.parse(r.body) };
};

beforeEach(() => bedrock.reset());

describe("POST /entrevista", () => {
  it("devuelve una pregunta con opciones", async () => {
    const p = { estado: "pregunta", pregunta: "¿Tienes la orden del médico?", opciones: ["Sí", "No"] };
    conTool(p);
    expect(await llamar(base)).toEqual({ status: 200, json: p });
  });

  it("devuelve el caso completo", async () => {
    conTool({ estado: "completo", caso: caso() });
    const r = await llamar(base);
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ estado: "completo", caso: caso() });
  });

  it("devuelve no_aplica con orientación", async () => {
    conTool({ estado: "no_aplica", mensaje: "Esto no es un problema con tu EPS." });
    const r = await llamar({ ...base, relato: "me despidieron del trabajo" });
    expect(r.json.estado).toBe("no_aplica");
  });

  it("responde 502 si el modelo no usa la herramienta", async () => {
    bedrock.on(ConverseCommand).resolves({ output: { message: { role: "assistant", content: [{ text: "hola" }] } } });
    expect(await llamar(base)).toEqual({
      status: 502,
      json: { error: "No pudimos entender la respuesta. Intenta de nuevo." },
    });
  });

  it("responde 502 si el caso no cumple el esquema", async () => {
    conTool({ estado: "completo", caso: { servicio: "x" } });
    expect((await llamar(base)).status).toBe(502);
  });

  it("rechaza relato de más de 2000 caracteres", async () => {
    expect((await llamar({ ...base, relato: "a".repeat(2001) })).status).toBe(400);
  });

  it("rechaza categoría desconocida", async () => {
    expect((await llamar({ ...base, categoria: "x" })).status).toBe(400);
  });

  it("con 5 respuestas pide cerrar la entrevista", async () => {
    conTool({ estado: "completo", caso: caso() });
    await llamar({ ...base, respuestas: cinco });
    const input = bedrock.commandCalls(ConverseCommand)[0].args[0].input;
    expect(JSON.stringify(input.messages)).toContain("Ya no puedes hacer más preguntas");
  });

  it("con 5 respuestas no acepta otra pregunta", async () => {
    conTool({ estado: "pregunta", pregunta: "¿otra?" });
    expect((await llamar({ ...base, respuestas: cinco })).status).toBe(502);
  });

  it("con 5 respuestas el esquema ya no permite preguntar", async () => {
    conTool({ estado: "completo", caso: caso() });
    await llamar({ ...base, respuestas: cinco });
    const tool = bedrock.commandCalls(ConverseCommand)[0].args[0].input.toolConfig!.tools![0];
    const esquema = JSON.stringify(tool.toolSpec!.inputSchema!.json);
    expect(esquema).toContain('"enum":["completo","no_aplica"]');
  });

  it("si Bedrock rechaza la operación, sigue con el modo guiado", async () => {
    bedrock.on(ConverseCommand).rejects(Object.assign(new Error("Operation not allowed"), { name: "ValidationException" }));
    const r = await llamar(base);
    expect(r.status).toBe(200);
    expect(r.json.estado).toBe("pregunta");
    expect(r.json.pregunta).toContain("medicamento");
  });

  it("usa el modelo configurado", async () => {
    conTool({ estado: "pregunta", pregunta: "¿Desde cuándo?" });
    await llamar(base);
    expect(bedrock.commandCalls(ConverseCommand)[0].args[0].input.modelId).toBe("test-model");
  });
});
