import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
import { parseBody, ok, fail, texto, HttpError } from "../shared/http";

const polly = new PollyClient({});

export const handler = async (event: APIGatewayProxyEventV2) => {
  try {
    const { texto: t } = parseBody<{ texto: unknown }>(event);
    const Text = texto(t, 1500)!;
    const r = await polly.send(
      new SynthesizeSpeechCommand({ Text, VoiceId: "Lupe", Engine: "neural", OutputFormat: "mp3" }),
    );
    if (!r.AudioStream) throw new HttpError(502, "No pudimos generar el audio.");
    const bytes = await r.AudioStream.transformToByteArray();
    return ok({ audio_base64: Buffer.from(bytes).toString("base64") });
  } catch (err) {
    return fail(err);
  }
};
