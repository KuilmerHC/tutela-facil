import { BedrockRuntimeClient, ConverseCommand, type Message } from "@aws-sdk/client-bedrock-runtime";
import { HttpError } from "./http";

const cliente = new BedrockRuntimeClient({});

export const ERROR_MODELO = "No pudimos entender la respuesta. Intenta de nuevo.";

export async function callTool<T>(opts: {
  system: string;
  messages: Message[];
  toolName: string;
  description: string;
  schema: Record<string, unknown>;
  validate: (x: unknown) => x is T;
}): Promise<T> {
  const respuesta = await cliente.send(
    new ConverseCommand({
      modelId: process.env.MODEL_ID,
      system: [{ text: opts.system }],
      messages: opts.messages,
      inferenceConfig: { maxTokens: 1500, temperature: 0.2 },
      toolConfig: {
        tools: [
          {
            toolSpec: {
              name: opts.toolName,
              description: opts.description,
              inputSchema: { json: opts.schema as never },
            },
          },
        ],
        toolChoice: { tool: { name: opts.toolName } },
      },
    }),
  );

  const uso = respuesta.output?.message?.content?.find((c) => c.toolUse)?.toolUse;
  if (!uso || !opts.validate(uso.input)) throw new HttpError(502, ERROR_MODELO);
  return uso.input;
}

// Validadores pequeños, sin dependencias.
export const esTexto = (v: unknown, max = 2000): v is string =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max;

export const esListaTextos = (v: unknown, min: number, max: number, largo: number): v is string[] =>
  Array.isArray(v) && v.length >= min && v.length <= max && v.every((x) => esTexto(x, largo));

// Si Bedrock no está disponible (cuenta sin acceso, límite, caída), usa el modo guiado.
// Las respuestas inválidas del modelo (HttpError 502) no activan el respaldo: se reintentan.
export async function conRespaldo<T>(conIA: () => Promise<T>, guiado: () => T): Promise<T> {
  try {
    return await conIA();
  } catch (err) {
    if (err instanceof HttpError) throw err;
    console.warn("Bedrock no disponible, modo guiado:", (err as Error)?.name ?? "desconocido");
    return guiado();
  }
}
