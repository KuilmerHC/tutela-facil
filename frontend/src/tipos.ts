// Copia de los contratos del backend (backend/src/shared/types.ts).
export type Categoria = 'medicamento' | 'cita' | 'procedimiento' | 'otro'

export interface Caso {
  categoria: Categoria
  servicio: string
  eps_conducta: string
  fecha_inicio_aprox: string
  tiene_orden_medica: boolean
  diagnostico?: string
  urgente: boolean
  resumen_sencillo: string
}

export interface DatosPersona {
  nombre: string
  cedula: string
  ciudad: string
  eps: string
  direccion?: string
  correo?: string
}

export interface RespuestaPrevia {
  pregunta: string
  respuesta: string
}

export type SalidaEntrevista =
  | { estado: 'pregunta'; pregunta: string; opciones?: string[] }
  | { estado: 'completo'; caso: Caso }
  | { estado: 'no_aplica'; mensaje: string }

export interface ResultadoTutela {
  url_pdf: string
  texto_tutela: string
  anexos: string[]
}
