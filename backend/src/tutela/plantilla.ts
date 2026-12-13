import type { Caso, DatosPersona, Redaccion, TutelaDoc } from "../shared/types";

export const PIE = "Documento generado con orientación automatizada; revísalo antes de firmar.";

const LINEA = "______________________________";

export function anexosPara(caso: Caso): string[] {
  const anexos = ["Copia de la cédula de ciudadanía"];
  if (caso.tiene_orden_medica) anexos.push("Orden o fórmula médica");
  anexos.push(
    "Historia clínica o resumen de atención (si la tienes)",
    "Respuesta o negación de la EPS, por escrito o pantallazo (si la tienes)",
  );
  return anexos;
}

const numerar = (items: string[]) => items.map((t, i) => `${i + 1}. ${t.trim()}`);

function fechaLarga(fecha: Date): string {
  return fecha.toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Bogota",
  });
}

export function buildTutelaDoc(caso: Caso, datos: DatosPersona, red: Redaccion, fecha: Date): TutelaDoc {
  const secciones: TutelaDoc["secciones"] = [
    {
      titulo: "Señor(a) Juez de la República (Reparto)",
      parrafos: [
        `${datos.ciudad}, ${fechaLarga(fecha)}`,
        "Referencia: Acción de tutela para la protección del derecho fundamental a la salud.",
      ],
    },
    {
      titulo: "Accionante",
      parrafos: [
        `${datos.nombre}, mayor de edad, identificado(a) con cédula de ciudadanía No. ${datos.cedula}, domiciliado(a) en ${datos.ciudad}, actuando en nombre propio, presento acción de tutela de acuerdo con el artículo 86 de la Constitución Política y el Decreto 2591 de 1991.`,
      ],
    },
    {
      titulo: "Entidad accionada",
      parrafos: [`${datos.eps}, entidad promotora de salud (EPS) a la que estoy afiliado(a).`],
    },
    { titulo: "Hechos", parrafos: numerar(red.hechos) },
    {
      titulo: "Derechos vulnerados",
      parrafos: [
        "Derecho fundamental a la salud (artículo 49 de la Constitución Política y Ley Estatutaria 1751 de 2015).",
        "Derecho a la vida en condiciones dignas (artículo 11 de la Constitución Política).",
        "Derecho a la seguridad social (artículo 48 de la Constitución Política).",
      ],
    },
    { titulo: "Pretensiones", parrafos: numerar(red.pretensiones) },
  ];

  if (caso.urgente) {
    secciones.push({
      titulo: "Medida provisional",
      parrafos: [
        `Con fundamento en el artículo 7 del Decreto 2591 de 1991, solicito ordenar a ${datos.eps}, como medida provisional, que de manera inmediata garantice ${caso.servicio}, porque la demora pone en riesgo grave mi salud y mi vida.`,
      ],
    });
  }

  secciones.push(
    {
      titulo: "Juramento",
      parrafos: [
        "Bajo la gravedad de juramento manifiesto que no he presentado otra acción de tutela por los mismos hechos y derechos (art. 37, Decreto 2591 de 1991).",
      ],
    },
    { titulo: "Pruebas y anexos", parrafos: numerar(anexosPara(caso)) },
    {
      titulo: "Notificaciones",
      parrafos: [
        `Accionante: dirección ${datos.direccion || LINEA}, ${datos.ciudad}. Correo electrónico: ${datos.correo || LINEA}.`,
        `Accionada: ${datos.eps}, en su dirección de notificaciones judiciales.`,
      ],
    },
    {
      titulo: "Firma",
      parrafos: ["Atentamente,", "", LINEA, datos.nombre, `C.C. ${datos.cedula}`],
    },
  );

  return { titulo: "ACCIÓN DE TUTELA", secciones, pie: PIE };
}

export function docATexto(doc: TutelaDoc): string {
  const partes = [doc.titulo, ""];
  for (const s of doc.secciones) partes.push(s.titulo.toUpperCase(), ...s.parrafos, "");
  partes.push(doc.pie);
  return partes.join("\n");
}
