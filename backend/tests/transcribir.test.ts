import { describe, it, expect, beforeEach, vi } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import {
  TranscribeClient,
  StartTranscriptionJobCommand,
  GetTranscriptionJobCommand,
} from "@aws-sdk/client-transcribe";
import { S3Client, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { sdkStreamMixin } from "@smithy/util-stream";
import { Readable } from "node:stream";
import type { APIGatewayProxyEventV2 } from "aws-lambda";

vi.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: vi.fn(async () => "https://s3.example/subida?firma"),
}));
vi.mock("@aws-sdk/s3-presigned-post", () => ({
  createPresignedPost: vi.fn(async () => ({ url: "https://s3.example/", fields: { key: "k", Policy: "p" } })),
}));
const { createPresignedPost } = await import("@aws-sdk/s3-presigned-post");
const { handler } = await import("../src/transcribir/handler");

const transcribe = mockClient(TranscribeClient);
const s3 = mockClient(S3Client);
process.env.BUCKET = "bucket-prueba";

const UUID = "123e4567-e89b-42d3-a456-426614174000";
const evento = (body: unknown) => ({ body: JSON.stringify(body) } as unknown as APIGatewayProxyEventV2);
const llamar = async (body: unknown) => {
  const r = (await handler(evento(body))) as { statusCode: number; body: string };
  return { status: r.statusCode, json: JSON.parse(r.body) };
};
const conEstado = (TranscriptionJobStatus: string) =>
  transcribe.on(GetTranscriptionJobCommand).resolves({ TranscriptionJob: { TranscriptionJobStatus } as never });

beforeEach(() => {
  transcribe.reset();
  s3.reset();
});

describe("POST /transcribir", () => {
  it("subir devuelve key y URL de subida", async () => {
    const r = await llamar({ accion: "subir" });
    expect(r.status).toBe(200);
    expect(r.json.key).toMatch(/^audios\/[0-9a-f-]{36}\.webm$/);
    expect(r.json.url_subida).toBe("https://s3.example/");
    expect(r.json.campos).toEqual({ key: "k", Policy: "p" });
  });

  it("subir limita el tamaño del audio desde S3", async () => {
    await llamar({ accion: "subir" });
    const opciones = vi.mocked(createPresignedPost).mock.calls.at(-1)![1];
    expect(opciones.Conditions).toContainEqual(["content-length-range", 1, 5 * 1024 * 1024]);
    expect(opciones.Conditions).toContainEqual({ "Content-Type": "audio/webm" });
  });

  it("iniciar rechaza keys que no son de audios", async () => {
    expect((await llamar({ accion: "iniciar", key: "../x" })).status).toBe(400);
  });

  it("iniciar rechaza audios de más de 5 MB", async () => {
    s3.on(HeadObjectCommand).resolves({ ContentLength: 5 * 1024 * 1024 + 1 });
    transcribe.on(StartTranscriptionJobCommand).resolves({});
    expect((await llamar({ accion: "iniciar", key: `audios/${UUID}.webm` })).status).toBe(400);
    expect(transcribe.commandCalls(StartTranscriptionJobCommand)).toHaveLength(0);
  });

  it("iniciar arranca el trabajo en es-US con webm", async () => {
    s3.on(HeadObjectCommand).resolves({ ContentLength: 20000 });
    transcribe.on(StartTranscriptionJobCommand).resolves({});
    const r = await llamar({ accion: "iniciar", key: `audios/${UUID}.webm` });
    expect(r.status).toBe(200);
    expect(r.json.trabajo).toMatch(/^tf-[0-9a-f-]{36}$/);
    const input = transcribe.commandCalls(StartTranscriptionJobCommand)[0].args[0].input;
    expect(input).toMatchObject({
      LanguageCode: "es-US",
      MediaFormat: "webm",
      OutputBucketName: "bucket-prueba",
      OutputKey: `transcripciones/${r.json.trabajo}.json`,
      Media: { MediaFileUri: `s3://bucket-prueba/audios/${UUID}.webm` },
    });
  });

  it("estado en proceso", async () => {
    conEstado("IN_PROGRESS");
    expect((await llamar({ accion: "estado", trabajo: `tf-${UUID}` })).json).toEqual({ estado: "en_proceso" });
  });

  it("estado listo devuelve el texto", async () => {
    conEstado("COMPLETED");
    const json = '{"results":{"transcripts":[{"transcript":"me negaron la insulina"}]}}';
    s3.on(GetObjectCommand).resolves({ Body: sdkStreamMixin(Readable.from([Buffer.from(json)])) });
    expect((await llamar({ accion: "estado", trabajo: `tf-${UUID}` })).json).toEqual({
      estado: "listo",
      texto: "me negaron la insulina",
    });
  });

  it("estado fallido", async () => {
    conEstado("FAILED");
    expect((await llamar({ accion: "estado", trabajo: `tf-${UUID}` })).json).toEqual({ estado: "error" });
  });

  it("estado rechaza nombres de trabajo inválidos", async () => {
    expect((await llamar({ accion: "estado", trabajo: "otro-job" })).status).toBe(400);
  });

  it("rechaza acciones desconocidas", async () => {
    expect((await llamar({ accion: "borrar" })).status).toBe(400);
  });
});
