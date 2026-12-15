import { describe, it, expect } from 'vitest'
import { paraVoz } from '../src/voz'

describe('paraVoz', () => {
  it('deletrea EPS para que la voz no la lea como palabra', () => {
    expect(paraVoz('¿Qué hizo la EPS?')).toBe('¿Qué hizo la e pe ese?')
  })

  it('deletrea EPS en plural y PDF', () => {
    expect(paraVoz('Las EPS niegan. Descarga el PDF.')).toBe('Las e pe ese niegan. Descarga el pe de efe.')
  })

  it('no toca palabras que solo contienen esas letras', () => {
    expect(paraVoz('Depsito EPSA')).toBe('Depsito EPSA')
  })
})
