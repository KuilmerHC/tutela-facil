import { describe, it, expect } from 'vitest'
import { reducir, estadoInicial, pasoActual, type Estado } from '../src/flujo'
import type { Caso } from '../src/tipos'

const caso: Caso = {
  categoria: 'medicamento',
  servicio: 'insulina',
  eps_conducta: 'no la entrega',
  fecha_inicio_aprox: 'hace dos meses',
  tiene_orden_medica: true,
  urgente: false,
  resumen_sencillo: 'Tu EPS no te entrega la insulina.',
}

const en = (extra: Partial<Estado>): Estado => ({ ...estadoInicial, ...extra })

describe('reducir', () => {
  it('una pregunta de la entrevista lleva a la pantalla de preguntas', () => {
    const e = reducir(en({ pantalla: 'que_paso', cargando: true }), {
      tipo: 'RESULTADO_ENTREVISTA',
      salida: { estado: 'pregunta', pregunta: '¿Tienes la orden?', opciones: ['Sí', 'No'] },
    })
    expect(e.pantalla).toBe('preguntas')
    expect(e.preguntaActual).toEqual({ pregunta: '¿Tienes la orden?', opciones: ['Sí', 'No'] })
    expect(e.cargando).toBe(false)
  })

  it('un caso completo lleva a la pantalla de datos', () => {
    const e = reducir(en({ pantalla: 'preguntas' }), {
      tipo: 'RESULTADO_ENTREVISTA',
      salida: { estado: 'completo', caso },
    })
    expect(e.pantalla).toBe('datos')
    expect(e.caso).toEqual(caso)
  })

  it('no_aplica lleva a su pantalla con el mensaje', () => {
    const e = reducir(en({ pantalla: 'que_paso' }), {
      tipo: 'RESULTADO_ENTREVISTA',
      salida: { estado: 'no_aplica', mensaje: 'Ve a la Personería.' },
    })
    expect(e.pantalla).toBe('no_aplica')
    expect(e.mensaje).toBe('Ve a la Personería.')
  })

  it('responder guarda la respuesta y la confirma al llegar la siguiente pregunta', () => {
    let e = reducir(en({ pantalla: 'preguntas', preguntaActual: { pregunta: '¿Desde cuándo?' } }), {
      tipo: 'RESPONDER',
      respuesta: 'Dos meses',
    })
    expect(e.cargando).toBe(true)
    e = reducir(e, { tipo: 'RESULTADO_ENTREVISTA', salida: { estado: 'pregunta', pregunta: '¿Tienes la orden?' } })
    expect(e.respuestas).toEqual([{ pregunta: '¿Desde cuándo?', respuesta: 'Dos meses' }])
  })

  it('responder de nuevo tras un error no duplica la respuesta', () => {
    let e = en({ pantalla: 'preguntas', preguntaActual: { pregunta: '¿Desde cuándo?' } })
    e = reducir(e, { tipo: 'RESPONDER', respuesta: 'Dos meses' })
    e = reducir(e, { tipo: 'ERROR', mensaje: 'Falló' })
    e = reducir(e, { tipo: 'RESPONDER', respuesta: 'Tres meses' })
    e = reducir(e, { tipo: 'RESULTADO_ENTREVISTA', salida: { estado: 'pregunta', pregunta: '¿Tienes la orden?' } })
    expect(e.respuestas).toEqual([{ pregunta: '¿Desde cuándo?', respuesta: 'Tres meses' }])
  })

  it('reintentar vuelve a mostrar que está cargando', () => {
    const e = reducir(en({ pantalla: 'datos', error: 'Falló' }), { tipo: 'REINTENTAR' })
    expect(e.cargando).toBe(true)
    expect(e.error).toBeUndefined()
  })

  it('un error guarda el mensaje sin cambiar de pantalla', () => {
    const e = reducir(en({ pantalla: 'datos', cargando: true }), { tipo: 'ERROR', mensaje: 'Falló' })
    expect(e.pantalla).toBe('datos')
    expect(e.error).toBe('Falló')
    expect(e.cargando).toBe(false)
  })

  it('el resultado de la tutela lleva a revisión', () => {
    const resultado = { url_pdf: 'u', texto_tutela: 't', anexos: [] }
    const e = reducir(en({ pantalla: 'datos', cargando: true }), { tipo: 'RESULTADO_TUTELA', resultado })
    expect(e.pantalla).toBe('revision')
    expect(e.resultado).toEqual(resultado)
  })
})


describe('pasoActual', () => {
  it('datos es el paso 4 de 6', () => {
    expect(pasoActual(en({ pantalla: 'datos' }))).toEqual({ n: 4, total: 6 })
  })
})
