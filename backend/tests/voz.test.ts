import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
import { sdkStreamMixin } from "@smithy/util-stream";
import { Readable } from "node:stream";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { handler } from "../src/voz/handler";

const polly = mockClient(PollyClient);
const evento = (body: unknown) => ({ body: JSON.stringify(body) } as unknown as APIGatewayProxyEventV2);
const llamar = async (body: unknown) => {
  const r = (await handler(evento(body))) as { statusCode: number; body: string };
  return { status: r.statusCode, json: JSON.parse(r.body) };
};
const BYTES = Buffer.from([1, 2, 3, 4]);

beforeEach(() => {
  polly.reset();
  polly.on(SynthesizeSpeechCommand).resolves({ AudioStream: sdkStreamMixin(Readable.from([BYTES])) });
});

describe("POST /voz", () => {
  it("devuelve el audio en base64", async () => {
    const r = await llamar({ texto: "Hola" });
    expect(r.status).toBe(200);
    expect(Buffer.from(r.json.audio_base64, "base64")).toEqual(BYTES);
  });

  it("usa la voz Lupe con el motor estándar por defecto", async () => {
    delete process.env.POLLY_ENGINE;
    await llamar({ texto: "Hola" });
    const input = polly.commandCalls(SynthesizeSpeechCommand)[0].args[0].input;
    expect(input).toMatchObject({ VoiceId: "Lupe", Engine: "standard", OutputFormat: "mp3" });
  });

  it("permite elegir el motor neural por configuración", async () => {
    process.env.POLLY_ENGINE = "neural";
    await llamar({ texto: "Hola" });
    expect(polly.commandCalls(SynthesizeSpeechCommand)[0].args[0].input.Engine).toBe("neural");
    delete process.env.POLLY_ENGINE;
  });

  it("rechaza texto vacío", async () => {
    expect((await llamar({ texto: "" })).status).toBe(400);
  });

  it("rechaza texto de más de 1500 caracteres", async () => {
    expect((await llamar({ texto: "a".repeat(1501) })).status).toBe(400);
  });
});
