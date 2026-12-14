import { describe, it, expect } from "vitest";
import { entrevistaGuiada, redaccionGuiada, PREGUNTAS_GUIADAS } from "../src/guiado/guiado";
import { esCaso } from "../src/entrevista/handler";
import type { RespuestaPrevia } from "../src/shared/types";

const responder = (respuestas: string[]): RespuestaPrevia[] =>
  respuestas.map((respuesta, i) => ({ pregunta: PREGUNTAS_GUIADAS("medicamento")[i].pregunta, respuesta }));

describe("entrevistaGuiada", () => {
  it("empieza preguntando qué medicamento necesita", () => {
    const s = entrevistaGuiada("medicamento", []);
    expect(s.estado).toBe("pregunta");
    if (s.estado === "pregunta") expect(s.pregunta).toContain("medicamento");
  });

  it("la quinta pregunta es sobre el riesgo, con opciones", () => {
    const s = entrevistaGuiada("medicamento", responder(["Insulina", "Me lo negó", "De 1 a 3 meses", "Sí"]));
    expect(s.estado).toBe("pregunta");
    if (s.estado === "pregunta") {
      expect(s.pregunta).toContain("riesgo");
      expect(s.opciones).toContain("Sí, es grave");
    }
  });

  it("con las 5 respuestas arma un caso válido", () => {
    const s = entrevistaGuiada("medicamento", responder(["Insulina glargina", "Me lo negó", "De 1 a 3 meses", "Sí", "Sí, es grave"]));
    expect(s.estado).toBe("completo");
    if (s.estado !== "completo") return;
    expect(esCaso(s.caso)).toBe(true);
    expect(s.caso.servicio).toBe("Insulina glargina");
    expect(s.caso.tiene_orden_medica).toBe(true);
    expect(s.caso.urgente).toBe(true);
    expect(s.caso.eps_conducta).toBe("negó el servicio");
  });

  it("si no sabe el nombre usa una descripción general", () => {
    const s = entrevistaGuiada("medicamento", responder(["No sé", "No me responde", "Menos de 1 mes", "No", "No es grave"]));
    if (s.estado !== "completo") throw new Error("debía completar");
    expect(s.caso.servicio).toBe("el medicamento ordenado por mi médico tratante");
    expect(s.caso.urgente).toBe(false);
    expect(s.caso.tiene_orden_medica).toBe(false);
  });

  it("ignora respuestas a preguntas que no son del modo guiado", () => {
    const previas = [{ pregunta: "¿Pregunta de la IA?", respuesta: "algo" }];
    const s = entrevistaGuiada("cita", previas);
    if (s.estado !== "pregunta") throw new Error("debía preguntar");
    expect(s.pregunta).toBe(PREGUNTAS_GUIADAS("cita")[0].pregunta);
  });
});

describe("redaccionGuiada", () => {
  const completo = entrevistaGuiada("medicamento", responder(["Insulina", "Me lo negó", "De 1 a 3 meses", "Sí", "Sí, es grave"]));
  if (completo.estado !== "completo") throw new Error("debía completar");

  it("los hechos mencionan el servicio y la orden médica", () => {
    const r = redaccionGuiada(completo.caso);
    const hechos = r.hechos.join(" ");
    expect(hechos).toContain("Insulina");
    expect(hechos).toContain("médico tratante");
  });

  it("si es urgente pide tratamiento integral", () => {
    expect(redaccionGuiada(completo.caso).pretensiones.join(" ")).toContain("tratamiento integral");
  });

  it("si no es urgente no pide tratamiento integral", () => {
    const r = redaccionGuiada({ ...completo.caso, urgente: false });
    expect(r.pretensiones.join(" ")).not.toContain("tratamiento integral");
  });
});
