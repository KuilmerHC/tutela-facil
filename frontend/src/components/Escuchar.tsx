import { useEffect, useRef, useState } from 'react'
import { sintetizar } from '../api'
import { paraVoz } from '../voz'

const cache = new Map<string, string>()

function hablarConNavegador(texto: string, alTerminar: () => void) {
  if (!('speechSynthesis' in window)) return alTerminar()
  const u = new SpeechSynthesisUtterance(texto)
  u.lang = 'es-CO'
  u.rate = 0.9
  u.onend = alTerminar
  window.speechSynthesis.speak(u)
}

export function Escuchar({ texto }: { texto: string }) {
  const [estado, setEstado] = useState<'quieto' | 'cargando' | 'sonando'>('quieto')
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => () => {
    audio.current?.pause()
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [texto])

  const detener = () => {
    audio.current?.pause()
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    setEstado('quieto')
  }

  const reproducir = async () => {
    if (estado !== 'quieto') return detener()
    setEstado('cargando')
    try {
      let url = cache.get(texto)
      if (!url) {
        url = await sintetizar(paraVoz(texto))
        cache.set(texto, url)
      }
      audio.current = new Audio(url)
      audio.current.onended = () => setEstado('quieto')
      await audio.current.play()
      setEstado('sonando')
    } catch {
      // Si Polly no responde, usamos la voz del navegador.
      setEstado('sonando')
      hablarConNavegador(paraVoz(texto), () => setEstado('quieto'))
    }
  }

  return (
    <button type="button" className="escuchar" onClick={reproducir} aria-pressed={estado !== 'quieto'}>
      <span aria-hidden="true">{estado === 'quieto' ? '🔊' : '⏹'}</span>{' '}
      {estado === 'quieto' ? 'Escuchar' : estado === 'cargando' ? 'Escuchar (cargando…)' : 'Escuchar (detener)'}
    </button>
  )
}
