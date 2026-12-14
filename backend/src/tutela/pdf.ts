import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import type { TutelaDoc } from "../shared/types";

const ANCHO = 612;
const ALTO = 792;
const MARGEN = 72;
const TAM = 12;
const INTERLINEA = 16;

// Las fuentes estándar solo codifican WinAnsi: quitamos lo demás (emojis, etc.).
export const limpiar = (t: string) =>
  t.replace(/\s+/g, " ").replace(/[^\x20-\x7E -ÿ–—‘’“”•…]/g, "");

function partirLineas(texto: string, fuente: PDFFont, ancho: number): string[] {
  if (texto === "") return [""];
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of texto.split(/\s+/)) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (fuente.widthOfTextAtSize(prueba, TAM) <= ancho || !actual) {
      actual = prueba;
    } else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

export async function renderPdf(doc: TutelaDoc): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Acción de tutela");
  const normal = await pdf.embedFont(StandardFonts.TimesRoman);
  const negrita = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const anchoTexto = ANCHO - 2 * MARGEN;

  let pagina: PDFPage = pdf.addPage([ANCHO, ALTO]);
  let y = ALTO - MARGEN;

  const escribir = (texto: string, fuente: PDFFont) => {
    for (const linea of partirLineas(limpiar(texto), fuente, anchoTexto)) {
      if (y < MARGEN + INTERLINEA) {
        pagina = pdf.addPage([ANCHO, ALTO]);
        y = ALTO - MARGEN;
      }
      pagina.drawText(linea, { x: MARGEN, y, size: TAM, font: fuente });
      y -= INTERLINEA;
    }
  };

  escribir(doc.titulo, negrita);
  y -= INTERLINEA / 2;
  for (const s of doc.secciones) {
    escribir(s.titulo, negrita);
    for (const p of s.parrafos) escribir(p, normal);
    y -= INTERLINEA / 2;
  }

  for (const p of pdf.getPages()) {
    p.drawText(limpiar(doc.pie), { x: MARGEN, y: MARGEN / 2, size: 9, font: normal });
  }

  return pdf.save();
}
