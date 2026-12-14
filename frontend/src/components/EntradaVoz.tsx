import { useEffect, useRef, useState } from 'react'
import { transcribirAudio } from '../api'

type Modo = 'listo' | 'grabando' | 'procesando' | 'dictando'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Reconocimiento = (): any => (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition

const SIN_MICROFONO = 'No pudimos usar el micrófono. Puedes escribirlo aquí.'

// Amazon Transcribe no está incluido en el plan gratuito de AWS: se activa con VITE_USAR_TRANSCRIBE=true.
const TRANSCRIBE_ACTIVO = import.meta.env.VITE_USAR_TRANSCRIBE === 'true'

interface Props {
  onTexto: (texto: string) => void
  usarTranscribe?: boolean
  transcribir?: (audio: Blob) => Promise<string>
}

export function EntradaVoz({ onTexto, usarTranscribe = TRANSCRIBE_ACTIVO, transcribir = transcribirAudio }: Props) {
  const [modo, setModo] = useState<Modo>('listo')
  const [aviso, setAviso] = useState('')
  const grabador = useRef<MediaRecorder | null>(null)
  const flujoActivo = useRef<MediaStream | null>(null)
  // Tras un fallo de Transcribe, el siguiente intento usa el dictado del navegador.
  const usarNavegador = useRef(false)

  useEffect(() => () => {
    if (grabador.current?.state === 'recording') grabador.current.onstop = null
    grabador.current?.stop?.()
    flujoActivo.current?.getTracks().forEach((t) => t.stop())
  }, [])

  const dictarConNavegador = () => {
    const R = Reconocimiento()
    if (!R) {
      setModo('listo')
      setAviso(SIN_MICROFONO)
      return
    }
    const rec = new R()
    rec.lang = 'es-CO'
    rec.interimResults = false
    rec.onresult = (e: { results: { 0: { transcript: string } }[] }) => onTexto(e.results[0][0].transcript)
    rec.onerror = () => setAviso(SIN_MICROFONO)
    rec.onend = () => setModo('listo')
    setModo('dictando')
    setAviso('')
    rec.start()
  }

  const empezar = async () => {
    setAviso('')
    if (!usarTranscribe || (usarNavegador.current && Reconocimiento())) return dictarConNavegador()
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) return dictarConNavegador()
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: true })
      flujoActivo.current = flujo
      const tipo = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : ''
      if (!tipo) {
        flujo.getTracks().forEach((t) => t.stop())
        return dictarConNavegador()
      }
      const partes: Blob[] = []
      const rec = new MediaRecorder(flujo, { mimeType: tipo })
      rec.ondataavailable = (e) => partes.push(e.data)
      rec.onstop = async () => {
        flujo.getTracks().forEach((t) => t.stop())
        setModo('procesando')
        try {
          const texto = await transcribir(new Blob(partes, { type: 'audio/webm' }))
          if (texto) onTexto(texto)
          else setAviso('No escuchamos nada. Intenta de nuevo, hablando cerca del celular.')
          setModo('listo')
        } catch {
          usarNavegador.current = true
          setAviso('No pudimos entender el audio. Vuelve a intentarlo o escríbelo aquí.')
          setModo('listo')
        }
      }
      grabador.current = rec
      rec.start()
      setModo('grabando')
    } catch {
      dictarConNavegador()
    }
  }

  const terminar = () => grabador.current?.stop()

  return (
    <div className="entrada-voz">
      {modo === 'grabando' ? (
        <button type="button" className="boton boton-grabando" onClick={terminar}>
          <span aria-hidden="true">⏹</span> Terminar de hablar
        </button>
      ) : (
        <button type="button" className="boton boton-secundario" onClick={empezar} disabled={modo !== 'listo'}>
          <span aria-hidden="true">🎤</span> {modo === 'listo' ? 'Hablar en vez de escribir' : modo === 'dictando' ? 'Te estoy escuchando…' : 'Entendiendo lo que dijiste…'}
        </button>
      )}
      <p className="aviso-suave" aria-live="polite">{aviso}</p>
    </div>
  )
}
