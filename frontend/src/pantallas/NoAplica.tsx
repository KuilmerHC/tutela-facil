import { Paso } from '../components/Paso'
import { BotonGrande } from '../components/BotonGrande'

export function NoAplica({ mensaje, onReiniciar }: { mensaje: string; onReiniciar: () => void }) {
  const titulo = 'Este asistente no es para tu caso'
  return (
    <Paso n={6} titulo={titulo} lectura={`${titulo}. ${mensaje}`}>
      <p className="entrada">{mensaje}</p>
      <BotonGrande variante="secundario" onClick={onReiniciar}>Volver a empezar</BotonGrande>
    </Paso>
  )
}
