import { useState } from 'react'
import { Paso } from '../components/Paso'
import { BotonGrande } from '../components/BotonGrande'
import { EntradaVoz } from '../components/EntradaVoz'
import { Cargando } from '../components/Cargando'
import { RELATO_DEMO } from '../demo'
import type { Categoria } from '../tipos'

const OPCIONES: { categoria: Categoria; icono: string; texto: string }[] = [
  { categoria: 'medicamento', icono: '💊', texto: 'Un medicamento' },
  { categoria: 'cita', icono: '📅', texto: 'Una cita médica' },
  { categoria: 'procedimiento', icono: '🏥', texto: 'Una cirugía, examen o procedimiento' },
  { categoria: 'otro', icono: '📝', texto: 'Otra cosa' },
]

export function QuePaso({ cargando, onEnviar }: { cargando: boolean; onEnviar: (c: Categoria, relato: string) => void }) {
  const [categoria, setCategoria] = useState<Categoria>()
  const [relato, setRelato] = useState('')

  if (!categoria) {
    const titulo = '¿Qué te negó o te demoró la EPS?'
    return (
      <Paso n={2} titulo={titulo} lectura={`${titulo} ${OPCIONES.map((o) => o.texto).join(', ')}.`}>
        <div className="opciones">
          {OPCIONES.map((o) => (
            <BotonGrande key={o.categoria} icono={o.icono} onClick={() => setCategoria(o.categoria)}>{o.texto}</BotonGrande>
          ))}
        </div>
      </Paso>
    )
  }

  const titulo = 'Cuéntanos qué pasó, con tus palabras'
  const ayuda = 'Por ejemplo: qué necesitas, qué te dijo la EPS y desde cuándo. No importa si no sabes los términos.'
  return (
    <Paso n={2} titulo={titulo} lectura={`${titulo}. ${ayuda}`}>
      <p className="entrada">{ayuda}</p>
      <label htmlFor="relato" className="etiqueta">Lo que pasó</label>
      <textarea id="relato" rows={5} maxLength={2000} value={relato} onChange={(e) => setRelato(e.target.value)} />
      <EntradaVoz onTexto={(t) => setRelato((r) => (r ? `${r} ${t}` : t))} />
      <div className="acciones">
        <BotonGrande variante="principal" disabled={cargando || relato.trim().length < 10} onClick={() => onEnviar(categoria, relato.trim())}>
          Continuar
        </BotonGrande>
        <BotonGrande variante="secundario" onClick={() => setCategoria(undefined)}>Volver</BotonGrande>
      </div>
      {cargando && <Cargando texto="Estamos leyendo lo que nos contaste…" />}
      <button type="button" className="enlace" onClick={() => setRelato(RELATO_DEMO)}>Usar un ejemplo</button>
    </Paso>
  )
}
