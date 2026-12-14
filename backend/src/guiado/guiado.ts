// Modo guiado: funciona sin IA cuando Amazon Bedrock no está disponible.
// Hace preguntas fijas y redacta la tutela con frases de plantilla.
import type { Caso, Categoria, Redaccion, RespuestaPrevia } from "../shared/types";
import type { SalidaEntrevista } from "../entrevista/handler";

interface PreguntaGuiada {
  pregunta: string;
  opciones?: string[];
}

const NOMBRE: Record<Categoria, string> = {
  medicamento: "medicamento",
  cita: "cita o especialista",
  procedimiento: "cirugía, examen o procedimiento",
  otro: "servicio de salud",
};

const POR_DEFECTO: Record<Categoria, string> = {
  medicamento: "el medicamento ordenado por mi médico tratante",
  cita: "la cita médica ordenada por mi médico tratante",
  procedimiento: "el procedimiento ordenado por mi médico tratante",
  otro: "el servicio de salud ordenado por mi médico tratante",
};

const CONDUCTAS: Record<string, string> = {
  "Me lo negó": "negó el servicio",
  "No me responde": "no ha dado respuesta a mi solicitud",
  "Lo autorizó pero no lo entrega": "lo autorizó pero no lo ha entregado",
  "Me dan fecha muy lejana": "asignó una fecha demasiado lejana para mi necesidad",
};

const TIEMPOS: Record<string, string> = {
  "Menos de 1 mes": "hace menos de un mes",
  "De 1 a 3 meses": "hace entre uno y tres meses",
  "Más de 3 meses": "hace más de tres meses",
};

export const PREGUNTAS_GUIADAS = (c: Categoria): PreguntaGuiada[] => [
  { pregunta: `¿Qué ${NOMBRE[c]} necesitas? Escribe el nombre como aparece en la orden.` },
  { pregunta: "¿Qué hizo la EPS?", opciones: Object.keys(CONDUCTAS) },
  { pregunta: "¿Desde cuándo estás esperando?", opciones: Object.keys(TIEMPOS) },
  { pregunta: "¿Tienes la orden o fórmula del médico?", opciones: ["Sí", "No", "No sé"] },
  {
    pregunta: "¿La demora pone en riesgo grave tu vida o tu salud?",
    opciones: ["Sí, es grave", "No es grave", "No sé"],
  },
];

const esNoSe = (t: string) => /^no s[eé]\.?$/i.test(t.trim());

export function entrevistaGuiada(categoria: Categoria, respuestas: RespuestaPrevia[]): SalidaEntrevista {
  const preguntas = PREGUNTAS_GUIADAS(categoria);
  const r = preguntas.map((p) => respuestas.find((x) => x.pregunta === p.pregunta)?.respuesta);

  const siguiente = r.findIndex((x) => x === undefined);
  if (siguiente !== -1) {
    const p = preguntas[siguiente];
    return p.opciones ? { estado: "pregunta", pregunta: p.pregunta, opciones: p.opciones } : { estado: "pregunta", pregunta: p.pregunta };
  }

  const [servicioR, conductaR, tiempoR, ordenR, riesgoR] = r as string[];
  const servicio = esNoSe(servicioR) ? POR_DEFECTO[categoria] : servicioR.trim();
  const eps_conducta = CONDUCTAS[conductaR] ?? conductaR.trim();
  const fecha_inicio_aprox = TIEMPOS[tiempoR] ?? tiempoR.trim();
  const tiene_orden_medica = /^s[ií](?![a-záéíóúñ])/i.test(ordenR.trim());
  const urgente = /^s[ií](?![a-záéíóúñ])/i.test(riesgoR.trim());

  const caso: Caso = {
    categoria,
    servicio,
    eps_conducta,
    fecha_inicio_aprox,
    tiene_orden_medica,
    urgente,
    resumen_sencillo:
      `Necesitas ${servicio} y la EPS ${eps_conducta}, desde ${fecha_inicio_aprox}.` +
      (tiene_orden_medica ? " Tienes la orden del médico." : ""),
  };
  return { estado: "completo", caso };
}

export function redaccionGuiada(caso: Caso): Redaccion {
  const hechos = [
    `Estoy afiliado(a) a la EPS accionada y requiero ${caso.servicio}` +
      (caso.tiene_orden_medica ? ", según la orden de mi médico tratante." : "."),
    `Solicité el servicio a la EPS, y la EPS ${caso.eps_conducta}.`,
    `Esta situación se presenta desde ${caso.fecha_inicio_aprox}, sin que a la fecha se me haya garantizado el servicio.`,
    caso.urgente
      ? "La falta de este servicio pone en riesgo grave mi salud y mi vida, por lo que requiero una solución inmediata."
      : "La falta de este servicio afecta mi salud y mi calidad de vida.",
  ];
  if (caso.diagnostico) hechos.splice(1, 0, `Mi diagnóstico es: ${caso.diagnostico}.`);

  const pretensiones = [
    "Tutelar mis derechos fundamentales a la salud, a la vida en condiciones dignas y a la seguridad social.",
    `Ordenar a la EPS que, dentro de las 48 horas siguientes a la notificación del fallo, autorice y garantice efectivamente ${caso.servicio}.`,
  ];
  if (caso.urgente) {
    pretensiones.push(
      "Ordenar a la EPS que garantice el tratamiento integral que requiera mi enfermedad, según lo ordene mi médico tratante.",
    );
  }
  return { hechos, pretensiones };
}
