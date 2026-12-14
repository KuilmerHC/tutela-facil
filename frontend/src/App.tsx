import { useReducer, useRef } from 'react'
import { reducir, estadoInicial } from './flujo'
import { entrevistar, generarTutela } from './api'
import { Bienvenida } from './pantallas/Bienvenida'
import { QuePaso } from './pantallas/QuePaso'
import { Preguntas } from './pantallas/Preguntas'
import { Datos } from './pantallas/Datos'
import { Revision } from './pantallas/Revision'
import { Listo } from './pantallas/Listo'
import { NoAplica } from './pantallas/NoAplica'
import { AvisoError } from './components/AvisoError'
import type { Categoria, DatosPersona, RespuestaPrevia } from './tipos'

export default function App() {
  const [e, despachar] = useReducer(reducir, estadoInicial)
  const ultimo = useRef<() => Promise<void>>(async () => {})

  const ejecutar = (fn: () => Promise<void>) => {
    ultimo.current = fn
    fn().catch((err: Error) => despachar({ tipo: 'ERROR', mensaje: err.message }))
  }

  const preguntar = (categoria: Categoria, relato: string, respuestas: RespuestaPrevia[]) =>
    ejecutar(async () => {
      const salida = await entrevistar({ categoria, relato, respuestas })
      despachar({ tipo: 'RESULTADO_ENTREVISTA', salida })
    })

  const enviarRelato = (categoria: Categoria, relato: string) => {
    despachar({ tipo: 'ENVIAR_RELATO', categoria, relato })
    preguntar(categoria, relato, [])
  }

  const responder = (respuesta: string) => {
    if (!e.preguntaActual || !e.categoria) return
    const respuestas = [...e.respuestas, { pregunta: e.preguntaActual.pregunta, respuesta }]
    despachar({ tipo: 'RESPONDER', respuesta })
    preguntar(e.categoria, e.relato, respuestas)
  }

  const enviarDatos = (datos: DatosPersona) => {
    if (!e.caso) return
    const caso = e.caso
    despachar({ tipo: 'ENVIAR_DATOS', datos })
    ejecutar(async () => {
      const resultado = await generarTutela({ caso, datos })
      despachar({ tipo: 'RESULTADO_TUTELA', resultado })
    })
  }

  const reintentar = () => {
    despachar({ tipo: 'REINTENTAR' })
    ejecutar(ultimo.current)
  }

  const reiniciar = () => despachar({ tipo: 'REINICIAR' })

  return (
    <>
      <a className="saltar" href="#contenido">Ir al contenido</a>
      <div className="marca">
        <span className="marca-nombre">TutelaFácil</span>
        <span className="marca-lema">Tu derecho a la salud, paso a paso</span>
      </div>
      <main id="contenido">
        {e.pantalla === 'bienvenida' && <Bienvenida onEmpezar={() => despachar({ tipo: 'INICIAR' })} />}
        {e.pantalla === 'que_paso' && <QuePaso cargando={e.cargando} onEnviar={enviarRelato} />}
        {e.pantalla === 'preguntas' && e.preguntaActual && (
          <Preguntas
            numero={e.respuestas.length + 1}
            pregunta={e.preguntaActual.pregunta}
            opciones={e.preguntaActual.opciones}
            cargando={e.cargando}
            onResponder={responder}
          />
        )}
        {e.pantalla === 'datos' && <Datos cargando={e.cargando} onEnviar={enviarDatos} inicial={e.datos} />}
        {e.pantalla === 'revision' && e.caso && e.resultado && (
          <Revision caso={e.caso} resultado={e.resultado} onConfirmar={() => despachar({ tipo: 'CONFIRMAR' })} onCorregir={() => despachar({ tipo: 'CORREGIR' })} />
        )}
        {e.pantalla === 'listo' && e.resultado && <Listo resultado={e.resultado} onReiniciar={reiniciar} />}
        {e.pantalla === 'no_aplica' && <NoAplica mensaje={e.mensaje ?? ''} onReiniciar={reiniciar} />}
        {e.error && <AvisoError mensaje={e.error} onReintentar={reintentar} />}
      </main>
      <footer className="pie">
        Proyecto para el Hackathon AWS desde Cero. Orientación general; no es asesoría jurídica. Usa solo datos de prueba en la demo.
      </footer>
    </>
  )
}
