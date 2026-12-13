import type { Caso, DatosPersona, Redaccion } from "../src/shared/types";

export const caso = (extra: Partial<Caso> = {}): Caso => ({
  categoria: "medicamento",
  servicio: "insulina glargina",
  eps_conducta: "no entrega el medicamento autorizado",
  fecha_inicio_aprox: "hace dos meses",
  tiene_orden_medica: true,
  urgente: false,
  resumen_sencillo: "La EPS no te entrega la insulina desde hace dos meses.",
  ...extra,
});

export const datos = (extra: Partial<DatosPersona> = {}): DatosPersona => ({
  nombre: "José Muñoz Peña",
  cedula: "1000000001",
  ciudad: "Bogotá",
  eps: "EPS Ejemplo S.A.S.",
  ...extra,
});

export const redaccion = (extra: Partial<Redaccion> = {}): Redaccion => ({
  hechos: ["Tengo diabetes tipo 2 y mi médico me formuló insulina.", "La EPS no me la entrega desde hace dos meses."],
  pretensiones: ["Ordenar a la EPS entregar la insulina en 48 horas."],
  ...extra,
});
