import { describe, it, expect, vi, afterEach } from 'vitest'
import { entrevistar, transcribirAudio } from '../src/api'

const respuesta = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('api', () => {
  it('un error HTTP rechaza con el mensaje del servidor', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuesta(502, { error: 'X' })))
    await expect(entrevistar({ categoria: 'medicamento', relato: 'a', respuestas: [] })).rejects.toThrow('X')
  })

  it('un error sin mensaje usa el mensaje genérico', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuesta(500, {})))
    await expect(entrevistar({ categoria: 'medicamento', relato: 'a', respuestas: [] })).rejects.toThrow(
      'Algo salió mal. Intenta de nuevo.',
    )
  })

  it('transcribirAudio devuelve el texto cuando está listo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        if (String(url).includes('s3/')) return Promise.resolve(new Response(null, { status: 200 }))
        const body = JSON.parse(String(init?.body))
        if (body.accion === 'subir') return respuesta(200, { key: 'audios/k.webm', url_subida: 'https://s3/', campos: { key: 'audios/k.webm' } })
        if (body.accion === 'iniciar') return respuesta(200, { trabajo: 'tf-1' })
        return respuesta(200, { estado: 'listo', texto: 'me negaron la insulina' })
      }),
    )
    await expect(transcribirAudio(new Blob(['x']), { intervaloMs: 1 })).resolves.toBe('me negaron la insulina')
  })

  it('transcribirAudio se rinde a los 45 segundos', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        if (String(url).includes('s3/')) return Promise.resolve(new Response(null, { status: 200 }))
        const body = JSON.parse(String(init?.body))
        if (body.accion === 'subir') return respuesta(200, { key: 'audios/k.webm', url_subida: 'https://s3/', campos: { key: 'audios/k.webm' } })
        if (body.accion === 'iniciar') return respuesta(200, { trabajo: 'tf-1' })
        return respuesta(200, { estado: 'en_proceso' })
      }),
    )
    const promesa = transcribirAudio(new Blob(['x']))
    let rechazada = false
    promesa.catch(() => (rechazada = true))
    const verificacion = expect(promesa).rejects.toThrow('timeout')
    await vi.advanceTimersByTimeAsync(30000)
    expect(rechazada).toBe(false) // a los 30 s todavía espera: Transcribe tarda ~15 s
    await vi.advanceTimersByTimeAsync(16000)
    await verificacion
  })
})
