import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
import { parseBody, ok, fail, texto, HttpError } from "../shared/http";

const polly = new PollyClient({});

export const handler = async (event: APIGatewayProxyEventV2) => {
  try {
    const { texto: t } = parseBody<{ texto: unknown }>(event);
    const Text = texto(t, 1500)!;
    const r = await polly.send(
      new SynthesizeSpeechCommand({
        Text,
        VoiceId: "Lupe",
        // En us-east-2 Lupe solo tiene motor estándar; en us-east-1 se puede usar "neural".
        Engine: process.env.POLLY_ENGINE === "neural" ? "neural" : "standard",
        OutputFormat: "mp3",
      }),
    );
    if (!r.AudioStream) throw new HttpError(502, "No pudimos generar el audio.");
    const bytes = await r.AudioStream.transformToByteArray();
    return ok({ audio_base64: Buffer.from(bytes).toString("base64") });
  } catch (err) {
    return fail(err);
  }
};
