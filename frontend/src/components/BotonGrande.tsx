import type { ButtonHTMLAttributes } from 'react'

export function BotonGrande({ icono, children, variante = 'opcion', ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { icono?: string; variante?: 'opcion' | 'principal' | 'secundario' }) {
  return (
    <button type="button" className={`boton boton-${variante}`} {...props}>
      {icono && <span className="boton-icono" aria-hidden="true">{icono}</span>}
      <span>{children}</span>
    </button>
  )
}
