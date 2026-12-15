// Las voces leen las siglas como palabras ("eps"). Las escribimos como se deletrean.
const SIGLAS: Record<string, string> = {
  EPS: 'e pe ese',
  PDF: 'pe de efe',
}

export function paraVoz(texto: string): string {
  return texto.replace(/\b(EPS|PDF)\b/g, (sigla) => SIGLAS[sigla])
}
