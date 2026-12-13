import { useEffect, useRef, useState } from 'react'
import { Paso } from '../components/Paso'
import { BotonGrande } from '../components/BotonGrande'
import { EntradaVoz } from '../components/EntradaVoz'
import { Cargando } from '../components/Cargando'

interface Props {
  numero: number
  pregunta: string
  opciones?: string[]
  cargando: boolean
  onResponder: (respuesta: string) => void
}

export function Preguntas({ numero, pregunta, opciones, cargando, onResponder }: Props) {
  const [texto, setTexto] = useState('')
  const titulo = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setTexto('')
    titulo.current?.querySelector('h1')?.focus()
  }, [pregunta])

  const lectura = opciones?.length ? `${pregunta} Puedes elegir: ${opciones.join(', ')}.` : pregunta

  return (
    <div ref={titulo}>
      <Paso n={3} titulo={pregunta} lectura={lectura}>
        <p className="contador">Pregunta {numero}</p>
        {opciones?.length ? (
          <div className="opciones">
            {opciones.map((o) => (
              <BotonGrande key={o} disabled={cargando} onClick={() => onResponder(o)}>{o}</BotonGrande>
            ))}
          </div>
        ) : null}
        <label htmlFor="respuesta" className="etiqueta">{opciones?.length ? 'O escribe otra respuesta' : 'Tu respuesta'}</label>
        <textarea id="respuesta" rows={3} maxLength={500} value={texto} onChange={(e) => setTexto(e.target.value)} />
        <EntradaVoz onTexto={(t) => setTexto((r) => (r ? `${r} ${t}` : t))} />
        <div className="acciones">
          <BotonGrande variante="principal" disabled={cargando || !texto.trim()} onClick={() => onResponder(texto.trim())}>
            Responder
          </BotonGrande>
          <BotonGrande variante="secundario" disabled={cargando} onClick={() => onResponder('No sé')}>No sé</BotonGrande>
        </div>
        {cargando && <Cargando texto="Pensando la siguiente pregunta…" />}
      </Paso>
    </div>
  )
}
