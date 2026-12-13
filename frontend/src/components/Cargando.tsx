export function Cargando({ texto }: { texto: string }) {
  return (
    <p className="cargando" role="status" aria-live="polite">
      <span className="cargando-punto" aria-hidden="true" /> {texto}
    </p>
  )
}
