import { describe, it, expect } from "vitest";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { parseBody, ok, fail, HttpError } from "../src/shared/http";

const evento = (body?: string, isBase64Encoded = false) =>
  ({ body, isBase64Encoded } as unknown as APIGatewayProxyEventV2);

const status = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as HttpError).status;
  }
  return "no lanzó";
};

describe("parseBody", () => {
  it("devuelve el objeto de un JSON válido", () => {
    expect(parseBody(evento('{"a":1}'))).toEqual({ a: 1 });
  });
  it("rechaza JSON mal formado con 400", () => {
    expect(status(() => parseBody(evento("{malo")))).toBe(400);
  });
  it("rechaza body ausente con 400", () => {
    expect(status(() => parseBody(evento(undefined)))).toBe(400);
  });
  it("rechaza body de más de 20 KB con 400", () => {
    const grande = JSON.stringify({ x: "a".repeat(21000) });
    expect(status(() => parseBody(evento(grande)))).toBe(400);
  });
  it("decodifica body en base64", () => {
    const b64 = Buffer.from('{"b":2}').toString("base64");
    expect(parseBody(evento(b64, true))).toEqual({ b: 2 });
  });
});

describe("ok y fail", () => {
  it("ok responde 200 con CORS", () => {
    const r = ok({ a: 1 }) as { statusCode: number; headers: Record<string, string>; body: string };
    expect(r.statusCode).toBe(200);
    expect(r.headers["access-control-allow-origin"]).toBe("*");
    expect(JSON.parse(r.body)).toEqual({ a: 1 });
  });
  it("fail usa el status y mensaje de HttpError", () => {
    const r = fail(new HttpError(400, "x")) as { statusCode: number; body: string };
    expect(r.statusCode).toBe(400);
    expect(JSON.parse(r.body)).toEqual({ error: "x" });
  });
  it("fail oculta errores internos con 500", () => {
    const r = fail(new Error("secreto")) as { statusCode: number; body: string };
    expect(r.statusCode).toBe(500);
    expect(r.body).not.toContain("secreto");
  });
});
