import type { ReactNode } from 'react'
import { Escuchar } from './Escuchar'

export function Paso({ n, titulo, lectura, children }: { n: number; titulo: string; lectura: string; children: ReactNode }) {
  return (
    <section className="paso" aria-labelledby="titulo-paso">
      <header className="paso-cabecera">
        <div className="progreso">
          <span className="progreso-texto">Paso {n} de 6</span>
          <ol className="progreso-barra" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className={i < n ? 'hecho' : ''} />
            ))}
          </ol>
        </div>
        <Escuchar texto={lectura} />
      </header>
      <h1 id="titulo-paso" tabIndex={-1}>{titulo}</h1>
      {children}
    </section>
  )
}
