import { PUNTOS } from './puntos.js'

const HEBRA_TEXTO = { trasera: ' (h. trasera)', delantera: ' (h. delantera)' }

// Recorre la pieza y devuelve una fila por vuelta (o nota): números, puntos al acabar, avisos y texto.
export function analizar(pieza, lanas = []) {
  const nombreLana = id => lanas.find(l => l.id === id)?.nombre ?? ''
  const pref = pieza.inicio === 'plana' ? 'F' : 'V'
  const filas = []
  let prev = 0
  let num = 0
  for (const v of pieza.vueltas) {
    if ('nota' in v) {
      filas.push({ id: v.id, nota: v.nota, texto: v.nota, avisos: [] })
      continue
    }
    const avisos = new Set()
    if (!v.elementos.length) avisos.add('Vuelta vacía')
    const usa1 = v.elementos.reduce((s, e) => s + PUNTOS[e.p].usa * e.n, 0)
    const crea1 = v.elementos.reduce((s, e) => s + PUNTOS[e.p].crea * e.n, 0)
    const desde = num + 1
    let veces = 1
    for (let c = 0; c < v.copias; c++) {
      num++
      // shortcut: la vuelta que rodea la cadeneta de un óvalo no se comprueba; calcular sus dos lados si se echa de menos
      const comprobar = num > 1 && !(pieza.inicio === 'ovalo' && num === 2)
      if (v.repetir === 'fin') {
        if (!usa1) avisos.add('Para repetir hasta el final hacen falta puntos tejidos sobre la vuelta anterior')
        else if (prev % usa1) avisos.add(`${prev} puntos no se reparten en grupos de ${usa1}: sobran ${prev % usa1}`)
        veces = usa1 ? Math.floor(prev / usa1) : 1
      } else {
        veces = v.repetir === 'no' ? 1 : v.repetir
      }
      const usa = usa1 * veces
      // con «hasta el final» que no encaja ya hay aviso; no repetirlo con otras palabras
      if (comprobar && usa !== prev && !(v.repetir === 'fin' && usa1 && prev % usa1)) {
        avisos.add(usa < prev
          ? `Sobran ${prev - usa} puntos: la vuelta anterior tiene ${prev}`
          : `Faltan ${usa - prev} puntos: la vuelta anterior tiene ${prev}`)
      }
      prev = crea1 * veces
    }

    const el = e => `${e.n} ${PUNTOS[e.p].abrev}${HEBRA_TEXTO[e.hebra] ?? ''}${e.lana ? ' ' + nombreLana(e.lana) : ''}`
    const lista = v.elementos.map(el).join(', ')
    let cuerpo = v.repetir === 'no' ? lista
      : v.elementos.length === 1 ? el({ ...v.elementos[0], n: v.elementos[0].n * veces })
      : v.repetir === 'fin' ? lista
      : `(${lista}) x${veces}`
    const primera = desde === 1
    const cerrada = pieza.inicio !== 'plana' && pieza.cierre === 'cerrada'
    if (primera && pieza.inicio === 'AM') cuerpo = 'AM ' + cuerpo
    if (!primera && pieza.inicio === 'plana') cuerpo = `${v.subida} cd subida, ${cuerpo}`
    if (!primera && cerrada) cuerpo = `${v.subida} cd → ${cuerpo}`
    if (cerrada && !(primera && pieza.inicio === 'ovalo')) cuerpo += ' → pd'
    const numeros = num > desde ? `${pref}${desde}-${pref}${num}` : `${pref}${desde}`
    filas.push({ id: v.id, desde, hasta: num, total: prev, avisos: [...avisos], texto: `${numeros}: ${cuerpo} (${prev})` })
  }
  return filas
}
