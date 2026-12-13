export type Categoria = "medicamento" | "cita" | "procedimiento" | "otro";
export const CATEGORIAS: Categoria[] = ["medicamento", "cita", "procedimiento", "otro"];

export interface Caso {
  categoria: Categoria;
  servicio: string;
  eps_conducta: string;
  fecha_inicio_aprox: string;
  tiene_orden_medica: boolean;
  diagnostico?: string;
  urgente: boolean;
  resumen_sencillo: string;
}

export interface DatosPersona {
  nombre: string;
  cedula: string;
  ciudad: string;
  eps: string;
  direccion?: string;
  correo?: string;
}

export interface Redaccion {
  hechos: string[];
  pretensiones: string[];
}

export interface TutelaDoc {
  titulo: string;
  secciones: { titulo: string; parrafos: string[] }[];
  pie: string;
}

export interface RespuestaPrevia {
  pregunta: string;
  respuesta: string;
}
