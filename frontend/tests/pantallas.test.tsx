import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Bienvenida } from '../src/pantallas/Bienvenida'
import { QuePaso } from '../src/pantallas/QuePaso'
import { Preguntas } from '../src/pantallas/Preguntas'
import { Datos } from '../src/pantallas/Datos'
import { Revision } from '../src/pantallas/Revision'
import { Listo } from '../src/pantallas/Listo'
import { NoAplica } from '../src/pantallas/NoAplica'
import { EntradaVoz } from '../src/components/EntradaVoz'
import { AvisoError } from '../src/components/AvisoError'
import type { Caso, ResultadoTutela } from '../src/tipos'

const caso: Caso = {
  categoria: 'medicamento',
  servicio: 'insulina',
  eps_conducta: 'no la entrega',
  fecha_inicio_aprox: 'hace dos meses',
  tiene_orden_medica: true,
  urgente: false,
  resumen_sencillo: 'Tu EPS no te entrega la insulina.',
}
const resultado: ResultadoTutela = { url_pdf: 'https://s3/t.pdf', texto_tutela: 'ACCIÓN DE TUTELA', anexos: ['Copia de la cédula de ciudadanía'] }
const nada = () => {}

describe('pantallas', () => {
  it('la bienvenida muestra el aviso legal exacto', () => {
    render(<Bienvenida onEmpezar={nada} />)
    expect(screen.getByText('Te orientamos; no reemplazamos a un abogado.')).toBeInTheDocument()
  })

  it.each([
    ['Bienvenida', <Bienvenida onEmpezar={nada} />],
    ['QuePaso', <QuePaso cargando={false} onEnviar={nada} />],
    ['Preguntas', <Preguntas numero={1} pregunta="¿Desde cuándo?" cargando={false} onResponder={nada} />],
    ['Datos', <Datos cargando={false} onEnviar={nada} />],
    ['Revision', <Revision caso={caso} resultado={resultado} onConfirmar={nada} onCorregir={nada} />],
    ['Listo', <Listo resultado={resultado} onReiniciar={nada} />],
    ['NoAplica', <NoAplica mensaje="No aplica." onReiniciar={nada} />],
  ])('%s tiene botón Escuchar', (_n, el) => {
    render(el)
    expect(screen.getByRole('button', { name: /Escuchar/ })).toBeInTheDocument()
  })

  it('datos de ejemplo llenan el formulario', async () => {
    render(<Datos cargando={false} onEnviar={nada} />)
    await userEvent.click(screen.getByRole('button', { name: 'Usar datos de ejemplo' }))
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('María Rodríguez Pérez')
  })

  it('datos conserva lo escrito al volver a corregir', () => {
    render(<Datos cargando={false} onEnviar={nada} inicial={{ nombre: 'Ana Gómez', cedula: '123', ciudad: 'Cali', eps: 'EPS X' }} />)
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Ana Gómez')
    expect(screen.getByLabelText('Ciudad donde vives')).toHaveValue('Cali')
  })

  it('datos envía lo que se escribió', async () => {
    const onEnviar = vi.fn()
    render(<Datos cargando={false} onEnviar={onEnviar} />)
    await userEvent.click(screen.getByRole('button', { name: 'Usar datos de ejemplo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Crear mi tutela' }))
    expect(onEnviar).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'María Rodríguez Pérez', cedula: '1000000001' }))
  })

  it('una opción de respuesta se envía con un clic', async () => {
    const onResponder = vi.fn()
    render(<Preguntas numero={1} pregunta="¿Tienes la orden?" opciones={['Sí', 'No']} cargando={false} onResponder={onResponder} />)
    await userEvent.click(screen.getByRole('button', { name: 'Sí' }))
    expect(onResponder).toHaveBeenCalledWith('Sí')
  })

  it('listo ofrece descargar el PDF', () => {
    render(<Listo resultado={resultado} onReiniciar={nada} />)
    expect(screen.getByRole('link', { name: /Descargar mi tutela/ })).toHaveAttribute('href', 'https://s3/t.pdf')
  })
})

describe('EntradaVoz', () => {
  it('sin micrófono ni dictado ofrece escribir', async () => {
    render(<EntradaVoz onTexto={nada} />)
    await userEvent.click(screen.getByRole('button', { name: /Hablar/ }))
    expect(await screen.findByText('No pudimos usar el micrófono. Puedes escribirlo aquí.')).toBeInTheDocument()
  })
})

describe('EntradaVoz con micrófono', () => {
  it('si Transcribe falla, el siguiente intento usa el dictado del navegador', async () => {
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop: () => {} }] }))
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
    class GrabadorFalso {
      static isTypeSupported = () => true
      ondataavailable: ((e: { data: Blob }) => void) | null = null
      onstop: (() => void) | null = null
      start() {}
      stop() {
        this.ondataavailable?.({ data: new Blob(['x']) })
        this.onstop?.()
      }
    }
    vi.stubGlobal('MediaRecorder', GrabadorFalso)
    const start = vi.fn()
    vi.stubGlobal('webkitSpeechRecognition', class { start = start })

    render(<EntradaVoz onTexto={nada} usarTranscribe transcribir={() => Promise.reject(new Error('timeout'))} />)
    await userEvent.click(screen.getByRole('button', { name: /Hablar/ }))
    await userEvent.click(await screen.findByRole('button', { name: /Terminar de hablar/ }))
    expect(await screen.findByText(/Vuelve a intentarlo/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Hablar/ }))
    expect(start).toHaveBeenCalled()
    expect(getUserMedia).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })
  })
})

describe('EntradaVoz sin Transcribe', () => {
  it('usa el dictado del navegador sin pedir el micrófono para grabar', async () => {
    const getUserMedia = vi.fn()
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
    vi.stubGlobal('MediaRecorder', class { static isTypeSupported = () => true })
    const start = vi.fn()
    vi.stubGlobal('webkitSpeechRecognition', class { start = start })

    render(<EntradaVoz onTexto={nada} usarTranscribe={false} />)
    await userEvent.click(screen.getByRole('button', { name: /Hablar/ }))
    expect(start).toHaveBeenCalled()
    expect(getUserMedia).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })
  })
})

describe('AvisoError', () => {
  it('muestra la alerta con botón para reintentar', async () => {
    const onReintentar = vi.fn()
    render(<AvisoError mensaje="Falló" onReintentar={onReintentar} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Falló')
    await userEvent.click(screen.getByRole('button', { name: 'Intentar de nuevo' }))
    expect(onReintentar).toHaveBeenCalled()
  })
})
