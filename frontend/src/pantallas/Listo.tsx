import { Paso } from '../components/Paso'
import { BotonGrande } from '../components/BotonGrande'
import type { ResultadoTutela } from '../tipos'

const TUTELA_EN_LINEA = 'https://procesojudicial.ramajudicial.gov.co/TutelaEnLinea'

export function Listo({ resultado, onReiniciar }: { resultado: ResultadoTutela; onReiniciar: () => void }) {
  const titulo = 'Tu tutela está lista'
  const lectura = `${titulo}. Descárgala, imprímela y fírmala. Junta estos papeles: ${resultado.anexos.join('; ')}. Puedes radicarla por internet en Tutela en Línea, o llevarla impresa a la oficina de reparto de tu ciudad. El juez tiene 10 días hábiles para responder.`
  return (
    <Paso n={6} titulo={titulo} lectura={lectura}>
      <div className="sello" aria-hidden="true">Lista para radicar</div>
      <a className="boton boton-principal" href={resultado.url_pdf} download="tutela.pdf">
        <span aria-hidden="true">⬇</span> Descargar mi tutela (PDF)
      </a>
      <p className="nota">El enlace funciona durante 10 minutos. Si se vence, vuelve a crearla.</p>

      <h2 className="subtitulo">1. Firma y junta estos papeles</h2>
      <ul className="lista-chequeo">
        <li>La tutela impresa y firmada</li>
        {resultado.anexos.map((a) => <li key={a}>{a}</li>)}
      </ul>

      <h2 className="subtitulo">2. Entrégala de una de estas dos formas</h2>
      <div className="caminos">
        <div className="camino">
          <h3>Por internet</h3>
          <ol>
            <li>Escanea o toma foto clara de la tutela firmada y de los papeles.</li>
            <li>Entra a <a href={TUTELA_EN_LINEA} target="_blank" rel="noreferrer">Tutela en Línea de la Rama Judicial</a>.</li>
            <li>Elige tu departamento y ciudad, y sube los archivos.</li>
            <li>Te llegará un correo con el número del proceso y el juzgado.</li>
          </ol>
        </div>
        <div className="camino">
          <h3>En persona</h3>
          <ol>
            <li>Lleva la tutela firmada y una copia de cada papel.</li>
            <li>Ve a la oficina de reparto o al centro de servicios judiciales de tu ciudad.</li>
            <li>Pide que te sellen una copia con la fecha: es tu prueba de que la entregaste.</li>
          </ol>
        </div>
      </div>

      <h2 className="subtitulo">3. Qué pasa después</h2>
      <p>El juez tiene 10 días hábiles para decidir. Si te da la razón y la EPS no cumple, puedes pedirle al mismo juzgado un incidente de desacato.</p>

      <BotonGrande variante="secundario" onClick={onReiniciar}>Empezar otra tutela</BotonGrande>
    </Paso>
  )
}
