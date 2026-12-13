import type { Categoria, DatosPersona, Caso, RespuestaPrevia, SalidaEntrevista, ResultadoTutela } from './tipos'

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const GENERICO = 'Algo salió mal. Intenta de nuevo.'

async function post<T>(ruta: string, body: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch(`${API}${ruta}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('No hay conexión. Revisa tu internet e intenta de nuevo.')
  }
  const json = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(json?.error ?? GENERICO)
  return json as T
}

export const entrevistar = (req: { categoria: Categoria; relato: string; respuestas: RespuestaPrevia[] }) =>
  post<SalidaEntrevista>('/entrevista', req)

export const generarTutela = (req: { caso: Caso; datos: DatosPersona }) =>
  post<ResultadoTutela>('/tutela', req)

export async function sintetizar(texto: string): Promise<string> {
  const { audio_base64 } = await post<{ audio_base64: string }>('/voz', { texto: texto.slice(0, 1500) })
  const bytes = Uint8Array.from(atob(audio_base64), (c) => c.charCodeAt(0))
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }))
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function transcribirAudio(
  audio: Blob,
  opts: { timeoutMs?: number; intervaloMs?: number } = {},
): Promise<string> {
  const timeoutMs = opts.timeoutMs ?? 20000
  const intervaloMs = opts.intervaloMs ?? 2000
  const limite = Date.now() + timeoutMs

  const { key, url_subida, campos } = await post<{ key: string; url_subida: string; campos: Record<string, string> }>(
    '/transcribir',
    { accion: 'subir' },
  )
  const form = new FormData()
  for (const [k, v] of Object.entries(campos)) form.append(k, v)
  form.append('file', audio)
  const subida = await fetch(url_subida, { method: 'POST', body: form })
  if (!subida.ok) throw new Error('No pudimos subir el audio.')

  const { trabajo } = await post<{ trabajo: string }>('/transcribir', { accion: 'iniciar', key })

  while (Date.now() < limite) {
    await esperar(intervaloMs)
    const r = await post<{ estado: string; texto?: string }>('/transcribir', { accion: 'estado', trabajo })
    if (r.estado === 'listo') return r.texto ?? ''
    if (r.estado === 'error') throw new Error('No pudimos entender el audio.')
  }
  throw new Error('timeout')
}
