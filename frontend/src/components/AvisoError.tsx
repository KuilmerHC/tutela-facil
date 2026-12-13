export function AvisoError({ mensaje, onReintentar }: { mensaje: string; onReintentar: () => void }) {
  return (
    <div className="aviso-error" role="alert">
      <p>{mensaje}</p>
      <button type="button" className="boton boton-secundario" onClick={onReintentar}>Intentar de nuevo</button>
    </div>
  )
}
