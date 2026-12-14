import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { renderPdf, limpiar } from "../src/tutela/pdf";
import { buildTutelaDoc } from "../src/tutela/plantilla";
import { caso, datos, redaccion } from "./fixtures";

const FECHA = new Date("2026-12-13T12:00:00Z");

describe("renderPdf", () => {
  it("genera un PDF con tildes y eñes sin error", async () => {
    const bytes = await renderPdf(buildTutelaDoc(caso(), datos(), redaccion(), FECHA));
    expect(Buffer.from(bytes.slice(0, 4)).toString()).toBe("%PDF");
  });

  it("no falla con emojis en el texto", async () => {
    const doc = buildTutelaDoc(caso(), datos(), redaccion({ hechos: ["Me duele mucho 😢"] }), FECHA);
    const bytes = await renderPdf(doc);
    expect(bytes.length).toBeGreaterThan(0);
  });

  it("convierte los saltos de línea en espacios sin pegar palabras", () => {
    expect(limpiar("palabra1\npalabra2\tpalabra3")).toBe("palabra1 palabra2 palabra3");
  });

  it("agrega páginas cuando el texto es largo", async () => {
    const hechos = Array.from({ length: 40 }, (_, i) => `Hecho número ${i} con bastante texto para ocupar espacio en la línea.`);
    const bytes = await renderPdf(buildTutelaDoc(caso(), datos(), redaccion({ hechos }), FECHA));
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThan(1);
  });
});
