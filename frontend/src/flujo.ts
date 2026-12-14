import type { Caso, Categoria, DatosPersona, RespuestaPrevia, ResultadoTutela, SalidaEntrevista } from './tipos'

export type Pantalla = 'bienvenida' | 'que_paso' | 'preguntas' | 'datos' | 'revision' | 'listo' | 'no_aplica'

export interface Estado {
  pantalla: Pantalla
  categoria?: Categoria
  relato: string
  respuestas: RespuestaPrevia[]
  /** Respuesta enviada que aún no confirma el servidor. */
  pendiente?: RespuestaPrevia
  preguntaActual?: { pregunta: string; opciones?: string[] }
  caso?: Caso
  datos?: DatosPersona
  resultado?: ResultadoTutela
  mensaje?: string
  cargando: boolean
  error?: string
}

export type Accion =
  | { tipo: 'INICIAR' }
  | { tipo: 'ENVIAR_RELATO'; categoria: Categoria; relato: string }
  | { tipo: 'RESULTADO_ENTREVISTA'; salida: SalidaEntrevista }
  | { tipo: 'RESPONDER'; respuesta: string }
  | { tipo: 'ENVIAR_DATOS'; datos: DatosPersona }
  | { tipo: 'RESULTADO_TUTELA'; resultado: ResultadoTutela }
  | { tipo: 'CONFIRMAR' }
  | { tipo: 'CORREGIR' }
  | { tipo: 'ERROR'; mensaje: string }
  | { tipo: 'REINTENTAR' }
  | { tipo: 'REINICIAR' }

export const estadoInicial: Estado = { pantalla: 'bienvenida', relato: '', respuestas: [], cargando: false }

export function reducir(e: Estado, a: Accion): Estado {
  switch (a.tipo) {
    case 'INICIAR':
      return { ...estadoInicial, pantalla: 'que_paso' }
    case 'ENVIAR_RELATO':
      return { ...e, categoria: a.categoria, relato: a.relato, respuestas: [], pendiente: undefined, cargando: true, error: undefined }
    case 'RESULTADO_ENTREVISTA': {
      const respuestas = e.pendiente ? [...e.respuestas, e.pendiente] : e.respuestas
      const base = { ...e, respuestas, pendiente: undefined, cargando: false, error: undefined }
      const s = a.salida
      if (s.estado === 'pregunta') {
        return { ...base, pantalla: 'preguntas', preguntaActual: { pregunta: s.pregunta, opciones: s.opciones } }
      }
      if (s.estado === 'completo') return { ...base, pantalla: 'datos', caso: s.caso, preguntaActual: undefined }
      return { ...base, pantalla: 'no_aplica', mensaje: s.mensaje }
    }
    case 'RESPONDER':
      if (!e.preguntaActual) return e
      return {
        ...e,
        pendiente: { pregunta: e.preguntaActual.pregunta, respuesta: a.respuesta },
        cargando: true,
        error: undefined,
      }
    case 'ENVIAR_DATOS':
      return { ...e, datos: a.datos, cargando: true, error: undefined }
    case 'RESULTADO_TUTELA':
      return { ...e, resultado: a.resultado, pantalla: 'revision', cargando: false, error: undefined }
    case 'CONFIRMAR':
      return { ...e, pantalla: 'listo' }
    case 'CORREGIR':
      return { ...e, pantalla: 'datos', resultado: undefined }
    case 'ERROR':
      return { ...e, cargando: false, error: a.mensaje }
    case 'REINTENTAR':
      return { ...e, cargando: true, error: undefined }
    case 'REINICIAR':
      return estadoInicial
  }
}

const PASOS: Record<Pantalla, number> = {
  bienvenida: 1,
  que_paso: 2,
  preguntas: 3,
  datos: 4,
  revision: 5,
  listo: 6,
  no_aplica: 6,
}

export const pasoActual = (e: Estado) => ({ n: PASOS[e.pantalla], total: 6 as const })
