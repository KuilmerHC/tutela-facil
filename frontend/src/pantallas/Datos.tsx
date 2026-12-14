import { useState, type FormEvent } from 'react'
import { Paso } from '../components/Paso'
import { Cargando } from '../components/Cargando'
import { DATOS_DEMO } from '../demo'
import type { DatosPersona } from '../tipos'

const CAMPOS: { id: keyof DatosPersona; etiqueta: string; ayuda?: string; opcional?: boolean; tipo?: string; max: number }[] = [
  { id: 'nombre', etiqueta: 'Nombre completo', max: 120 },
  { id: 'cedula', etiqueta: 'Número de cédula', tipo: 'text', max: 20 },
  { id: 'ciudad', etiqueta: 'Ciudad donde vives', max: 80 },
  { id: 'eps', etiqueta: 'Nombre de tu EPS', max: 120 },
  { id: 'direccion', etiqueta: 'Dirección', ayuda: 'Para que el juzgado te avise. Si no la pones, la escribes a mano.', opcional: true, max: 200 },
  { id: 'correo', etiqueta: 'Correo electrónico', ayuda: 'Opcional.', opcional: true, tipo: 'email', max: 120 },
]

const vacio: DatosPersona = { nombre: '', cedula: '', ciudad: '', eps: '', direccion: '', correo: '' }

export function Datos({ cargando, onEnviar, inicial }: { cargando: boolean; onEnviar: (d: DatosPersona) => void; inicial?: DatosPersona }) {
  const [datos, setDatos] = useState<DatosPersona>({ ...vacio, ...inicial })
  const titulo = 'Tus datos para el documento'
  const texto = 'El juez necesita saber quién presenta la tutela y contra qué EPS. No guardamos estos datos.'

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    onEnviar({ ...datos, direccion: datos.direccion || undefined, correo: datos.correo || undefined })
  }

  return (
    <Paso n={4} titulo={titulo} lectura={`${titulo}. ${texto}`}>
      <p className="entrada">{texto}</p>
      <button type="button" className="enlace" onClick={() => setDatos(DATOS_DEMO)}>Usar datos de ejemplo</button>
      <form onSubmit={enviar} className="formulario">
        {CAMPOS.map((c) => (
          <div key={c.id} className="campo">
            <label htmlFor={c.id} className="etiqueta">{c.etiqueta}{c.opcional ? ' (opcional)' : ''}</label>
            {c.ayuda && <p className="ayuda" id={`${c.id}-ayuda`}>{c.ayuda}</p>}
            <input
              id={c.id}
              type={c.tipo ?? 'text'}
              inputMode={c.id === 'cedula' ? 'numeric' : undefined}
              required={!c.opcional}
              maxLength={c.max}
              aria-describedby={c.ayuda ? `${c.id}-ayuda` : undefined}
              value={datos[c.id] ?? ''}
              onChange={(e) => setDatos({ ...datos, [c.id]: e.target.value })}
            />
          </div>
        ))}
        <button type="submit" className="boton boton-principal" disabled={cargando}>Crear mi tutela</button>
      </form>
      {cargando && <Cargando texto="Estamos escribiendo tu tutela. Esto toma unos segundos…" />}
    </Paso>
  )
}
