import { randomUUID } from "node:crypto";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import {
  TranscribeClient,
  StartTranscriptionJobCommand,
  GetTranscriptionJobCommand,
} from "@aws-sdk/client-transcribe";
import { S3Client, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { parseBody, ok, fail, HttpError } from "../shared/http";

const transcribe = new TranscribeClient({});
const s3 = new S3Client({});

const KEY_AUDIO = /^audios\/[0-9a-f-]{36}\.webm$/;
const TRABAJO = /^tf-[0-9a-f-]{36}$/;
const MAX_AUDIO = 5 * 1024 * 1024; // ~5 min de voz en webm/opus

function validar(valor: unknown, patron: RegExp): string {
  if (typeof valor !== "string" || !patron.test(valor)) throw new HttpError(400, "Solicitud inválida");
  return valor;
}

export const handler = async (event: APIGatewayProxyEventV2) => {
  try {
    const body = parseBody<Record<string, unknown>>(event);
    const Bucket = process.env.BUCKET!;

    switch (body.accion) {
      case "subir": {
        const key = `audios/${randomUUID()}.webm`;
        // S3 rechaza la subida si el archivo supera MAX_AUDIO o no es audio/webm.
        const { url, fields } = await createPresignedPost(s3, {
          Bucket,
          Key: key,
          Conditions: [["content-length-range", 1, MAX_AUDIO], { "Content-Type": "audio/webm" }],
          Fields: { "Content-Type": "audio/webm" },
          Expires: 300,
        });
        return ok({ key, url_subida: url, campos: fields });
      }

      case "iniciar": {
        const key = validar(body.key, KEY_AUDIO);
        const meta = await s3.send(new HeadObjectCommand({ Bucket, Key: key }));
        if (!meta.ContentLength || meta.ContentLength > MAX_AUDIO) {
          throw new HttpError(400, "El audio es demasiado largo. Intenta con un mensaje más corto.");
        }
        const trabajo = `tf-${randomUUID()}`;
        await transcribe.send(
          new StartTranscriptionJobCommand({
            TranscriptionJobName: trabajo,
            LanguageCode: "es-US",
            MediaFormat: "webm",
            Media: { MediaFileUri: `s3://${Bucket}/${key}` },
            OutputBucketName: Bucket,
            OutputKey: `transcripciones/${trabajo}.json`,
          }),
        );
        return ok({ trabajo });
      }

      case "estado": {
        const trabajo = validar(body.trabajo, TRABAJO);
        const r = await transcribe.send(new GetTranscriptionJobCommand({ TranscriptionJobName: trabajo }));
        const estado = r.TranscriptionJob?.TranscriptionJobStatus;
        if (estado === "FAILED") return ok({ estado: "error" });
        if (estado !== "COMPLETED") return ok({ estado: "en_proceso" });

        const obj = await s3.send(new GetObjectCommand({ Bucket, Key: `transcripciones/${trabajo}.json` }));
        const json = JSON.parse((await obj.Body?.transformToString()) ?? "{}");
        const texto: string = json?.results?.transcripts?.[0]?.transcript ?? "";
        return ok({ estado: "listo", texto });
      }

      default:
        throw new HttpError(400, "Acción no válida");
    }
  } catch (err) {
    return fail(err);
  }
};
