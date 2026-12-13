import { describe, it, expect } from "vitest";
import { buildTutelaDoc, anexosPara, docATexto, PIE } from "../src/tutela/plantilla";
import { caso, datos, redaccion } from "./fixtures";

const FECHA = new Date("2026-12-13T12:00:00Z");
const titulos = (urgente: boolean) =>
  buildTutelaDoc(caso({ urgente }), datos(), redaccion(), FECHA).secciones.map((s) => s.titulo);

describe("buildTutelaDoc", () => {
  it("no incluye medida provisional si no es urgente", () => {
    expect(titulos(false)).not.toContain("Medida provisional");
  });

  it("incluye medida provisional antes del juramento si es urgente", () => {
    const t = titulos(true);
    expect(t.indexOf("Medida provisional")).toBeGreaterThan(-1);
    expect(t.indexOf("Medida provisional")).toBeLessThan(t.indexOf("Juramento"));
  });

  it("numera los hechos", () => {
    const doc = buildTutelaDoc(caso(), datos(), redaccion(), FECHA);
    const hechos = doc.secciones.find((s) => s.titulo === "Hechos")!;
    expect(hechos.parrafos[0]).toBe("1. Tengo diabetes tipo 2 y mi médico me formuló insulina.");
  });

  it("identifica al accionante con nombre y cédula", () => {
    const doc = buildTutelaDoc(caso(), datos(), redaccion(), FECHA);
    const acc = doc.secciones.find((s) => s.titulo === "Accionante")!.parrafos.join(" ");
    expect(acc).toContain("José Muñoz Peña");
    expect(acc).toContain("1000000001");
  });

  it("no deja 'undefined' cuando faltan datos opcionales", () => {
    const doc = buildTutelaDoc(caso({ diagnostico: undefined }), datos(), redaccion(), FECHA);
    expect(docATexto(doc)).not.toContain("undefined");
  });

  it("usa el pie exacto", () => {
    expect(PIE).toBe("Documento generado con orientación automatizada; revísalo antes de firmar.");
    expect(buildTutelaDoc(caso(), datos(), redaccion(), FECHA).pie).toBe(PIE);
  });

  it("incluye el juramento del artículo 37", () => {
    const texto = docATexto(buildTutelaDoc(caso(), datos(), redaccion(), FECHA));
    expect(texto).toContain("art. 37, Decreto 2591 de 1991");
  });
});

describe("anexosPara", () => {
  it("omite la orden médica si no la tiene", () => {
    expect(anexosPara(caso({ tiene_orden_medica: false }))).not.toContain("Orden o fórmula médica");
  });
  it("incluye cédula y orden médica si la tiene", () => {
    const a = anexosPara(caso());
    expect(a).toContain("Copia de la cédula de ciudadanía");
    expect(a).toContain("Orden o fórmula médica");
  });
});
