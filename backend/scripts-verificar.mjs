// Importa cada handler compilado como módulo ES real (como lo hace Lambda).
const fns = ['EntrevistaFn', 'TutelaFn', 'VozFn', 'TranscribirFn']
let fallos = 0
for (const f of fns) {
  try {
    const m = await import(new URL(`./.aws-sam/build/${f}/handler.mjs`, import.meta.url))
    if (typeof m.handler !== 'function') throw new Error('sin handler')
    console.log(`OK   ${f}`)
  } catch (e) {
    fallos++
    console.log(`FAIL ${f}: ${e.message.split('\n')[0]}`)
  }
}
process.exit(fallos ? 1 : 0)
