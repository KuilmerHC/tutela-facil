import { Paso } from '../components/Paso'
import { BotonGrande } from '../components/BotonGrande'
import type { Caso, ResultadoTutela } from '../tipos'

interface Props { caso: Caso; resultado: ResultadoTutela; onConfirmar: () => void; onCorregir: () => void }

export function Revision({ caso, resultado, onConfirmar, onCorregir }: Props) {
  const titulo = 'Revisa lo que le vamos a pedir al juez'
  const pedido = `Que ordene a tu EPS entregarte o autorizarte ${caso.servicio} en máximo 48 horas.`
  return (
    <Paso n={5} titulo={titulo} lectura={`${titulo}. ${caso.resumen_sencillo} Vamos a pedir: ${pedido} Abajo puedes leer la tutela completa.`}>
      <dl className="resumen">
        <dt>Lo que pasó</dt>
        <dd>{caso.resumen_sencillo}</dd>
        <dt>Lo que pedimos</dt>
        <dd>{pedido}</dd>
        {caso.urgente && (
          <>
            <dt>Es urgente</dt>
            <dd>Pedimos una medida provisional para que el juez ordene atenderte de inmediato.</dd>
          </>
        )}
      </dl>
      <h2 className="subtitulo">Así quedó tu tutela</h2>
      <article className="hoja" tabIndex={0} aria-label="Texto completo de la tutela">
        <pre>{resultado.texto_tutela}</pre>
      </article>
      <div className="acciones">
        <BotonGrande variante="principal" onClick={onConfirmar}>Está bien, continuar</BotonGrande>
        <BotonGrande variante="secundario" onClick={onCorregir}>Corregir mis datos</BotonGrande>
      </div>
    </Paso>
  )
}
