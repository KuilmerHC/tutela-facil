import { Paso } from '../components/Paso'
import { BotonGrande } from '../components/BotonGrande'

const TITULO = 'Si tu EPS te negó un medicamento, una cita o una cirugía, un juez puede ordenarle que te atienda.'
const TEXTO = 'Eso se pide con una tutela. Es gratis, no necesitas abogado y el juez debe responder en 10 días. Te ayudamos a escribirla paso a paso, en unos 10 minutos.'
const AVISO = 'Te orientamos; no reemplazamos a un abogado.'

export function Bienvenida({ onEmpezar }: { onEmpezar: () => void }) {
  return (
    <Paso n={1} titulo={TITULO} lectura={`${TITULO} ${TEXTO} ${AVISO}`}>
      <p className="entrada">{TEXTO}</p>
      <BotonGrande variante="principal" onClick={onEmpezar}>Empezar</BotonGrande>
      <p className="nota">{AVISO}</p>
      <p className="nota">No guardamos tus datos. Todo se borra cuando cierras esta página.</p>
    </Paso>
  )
}
