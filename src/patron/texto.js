// Escritura libre: leer un patrón pegado (de internet o escrito a mano) y convertirlo en piezas.
// Tolerante: entiende español e inglés, muchas formas de escribir lo mismo, y lo que no entiende lo deja como nota
// marcada para revisar. «mp» es ambiguo (pb en patrones latinoamericanos, mpa para ella): se pregunta.
import { PUNTOS } from './puntos.js'

const sinTildes = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// Puntos: de la forma más larga a la más corta, para que «punto alto» gane a «punto»
const NOMBRES = [
  ['medios puntos altos', 'mpa'], ['medio punto alto', 'mpa'], ['half double crochets', 'mpa'], ['half double crochet', 'mpa'],
  ['puntos deslizados', 'pd'], ['punto deslizado', 'pd'], ['slip stitches', 'pd'], ['slip stitch', 'pd'],
  ['double crochets', 'pa'], ['double crochet', 'pa'], ['single crochets', 'pb'], ['single crochet', 'pb'],
  ['puntos bajos', 'pb'], ['punto bajo', 'pb'], ['puntos altos', 'pa'], ['punto alto', 'pa'],
  ['medios puntos', 'mp'], ['medio punto', 'mp'],
  ['disminuciones', 'dism'], ['disminucion', 'dism'], ['decreases', 'dism'], ['decrease', 'dism'], ['invdec', 'dism'],
  ['aumentos', 'aum'], ['aumento', 'aum'], ['increases', 'aum'], ['increase', 'aum'],
  ['cadenetas', 'cad'], ['cadeneta', 'cad'], ['chains', 'cad'], ['chain', 'cad'],
  ['palomitas', 'popcorn'], ['palomita', 'popcorn'], ['popcorns', 'popcorn'], ['popcorn', 'popcorn'],
  ['bobbles', 'pina'], ['bobble', 'pina'], ['pinas', 'pina'], ['pina', 'pina'],
  ['varetas', 'pa'], ['vareta', 'pa'],
  ['pto desliz', 'pd'], ['pto desl', 'pd'], ['p desl', 'pd'], ['sl st', 'pd'], ['slst', 'pd'],
  ['mpa', 'mpa'], ['hdc', 'mpa'], ['pm', 'mpa'],
  ['aum', 'aum'], ['inc', 'aum'], ['dism', 'dism'], ['dec', 'dism'],
  ['cad', 'cad'], ['cd', 'cad'], ['ch', 'cad'], ['pb', 'pb'], ['sc', 'pb'], ['pa', 'pa'], ['dc', 'pa'], ['pd', 'pd'], ['ss', 'pd'],
  ['mp', 'mp'],
]
const ANILLO = /\b(anillo magico|anillo|magic ring|magic circle|am|mr)\b/
// Palabras de relleno que no cambian nada
const RELLENO = new Set(('de del el la los las un una en dentro y e and in into the a st sts stitch stitches pts pt puntos punto ' +
  'directas directos cada todos todas base para cerrar trabajo hacer colocar tejer teje tejemos haz from of next siguiente turn girar gira voltear').split(' '))
const COLORES = ('blanco negro rosa rojo azul verde amarillo naranja marron gris beige morado lila crema celeste ' +
  'white black pink red blue green yellow orange brown grey gray purple cream').split(' ')

// Prefijo de vuelta: «V1:», «V5-V7:», «Vuelta 9:», «Vueltas 5 a 8:», «R1:», «Rnd 3:», «Row 2:», «Fila 2:», «3-», «9 a 21-»
const PREFIJO = /^\s*(?:(v|vuelta|vueltas|r|rnd|rnds|round|rounds|row|rows|fila|filas|f|carrera|hilera)\s*\.?\s*)?(\d+)(?:\s*(?:-|–|a|al|to|hasta)\s*(?:v|r|rnd|round|row|fila|f)?\s*(\d+))?\s*[:.\-–)]\s*(.*)$/i
const DE_FILAS = /^(row|rows|fila|filas|f|hilera)$/i

function totalDe(s) {
  // «(18)», «[18 sts]», «= 18 puntos», «(18 pt)», al final de la línea
  const m = s.match(/(?:[([]\s*(\d+)\s*(?:pts?|puntos|sts?|stitches|p)?\s*[)\]]|=\s*(\d+)\s*(?:puntos|pts?|sts?|stitches)?)\s*[.;]?\s*$/i)
  if (!m) return { resto: s, total: null }
  return { resto: s.slice(0, m.index), total: Number(m[1] ?? m[2]) }
}

// Lee una lista de puntos. Devuelve { elementos, repetir, raras[], anillo, lanas[] }
function lista(texto, op) {
  let s = sinTildes(texto).replace(/\s+y\s+|\s+and\s+|;/g, ', ').replace(/×/g, 'x')
  const raras = [], lanas = []
  let repetir = 'no', anillo = false
  if (ANILLO.test(s)) { anillo = true; s = s.replace(new RegExp(ANILLO.source, 'g'), ' ') }
  // «…, repitiendo 6 veces» / «repeat 6 times» / «…x6» al final para toda la lista
  const veces = s.match(/,?\s*(?:repitiendo|repetir|repite|repeat)\s+(?:(\d+)\s+(?:veces|times)|hasta el final|alrededor|around)\s*\.?\s*$/)
  if (veces) { repetir = veces[1] ? Number(veces[1]) : 'fin'; s = s.slice(0, veces.index) }
  if (/\b(around|alrededor|en (?:todos|cada uno de) los puntos|en cada punto|hasta (?:el )?final|en toda la vuelta|in each st(?:itch)?)\b/.test(s)) {
    repetir = repetir === 'no' ? 'fin' : repetir
    s = s.replace(/\b(around|alrededor|en (?:todos|cada uno de) los puntos|en cada punto(?: de la base)?|hasta (?:el )?final|en toda la vuelta|in each st(?:itch)?)\b/g, ' ')
  }
  const out = []
  let i = 0
  const espacio = () => { while (i < s.length && /[\s,.:→>-]/.test(s[i])) i++ }
  const multiplicador = () => {
    const m = s.slice(i).match(/^\s*(?:x|\*)\s*(\d+)|^\s*(\d+)\s*(?:veces|times)/)
    if (!m) return 1
    i += m[0].length
    return Number(m[1] ?? m[2])
  }
  while (i < s.length) {
    espacio()
    if (i >= s.length) break
    const c = s[i]
    if (c === '(' || c === '[' || (c === '*' && s.indexOf('*', i + 1) > 0)) {
      const cierre = c === '(' ? ')' : c === '[' ? ']' : '*'
      let prof = 0, j = i
      for (; j < s.length; j++) {
        if (s[j] === c && cierre !== '*') prof++
        else if (s[j] === cierre) { if (cierre === '*' && j === i) continue; prof--; if (prof <= 0 || cierre === '*') break }
      }
      const dentro = s.slice(i + 1, j)
      i = j + 1
      // «(x4)», «(h. trasera)», «(puro aumento)» entre paréntesis: no son repeticiones
      const solo = dentro.trim()
      if (/^x\s*\d+$/.test(solo)) { out.copias = Number(solo.slice(1)); continue }
      if (/^h\.?\s*trasera$|^blo$|^bl$/.test(solo)) { if (out.at(-1)) out.at(-1).hebra = 'trasera'; continue }
      if (/^h\.?\s*delantera$|^flo$|^fl$/.test(solo)) { if (out.at(-1)) out.at(-1).hebra = 'delantera'; continue }
      const sub = lista(dentro, op)
      raras.push(...sub.raras); lanas.push(...sub.lanas)
      if (sub.anillo) anillo = true
      const k = multiplicador()
      if (sub.elementos.length) out.push(k > 1 ? { grupo: sub.elementos, veces: k } : { grupo: sub.elementos, veces: 1 })
      continue
    }
    // «x2» suelto al final: repetir toda la vuelta
    const xs = s.slice(i).match(/^x\s*(\d+)\s*$/)
    if (xs) { repetir = Number(xs[1]); i = s.length; continue }
    // número (opcional) + punto
    const num = s.slice(i).match(/^(\d+)\s*/)
    let n = 1
    if (num) { n = Number(num[1]); i += num[0].length }
    const resto = s.slice(i)
    // frases enteras
    const frase = resto.match(/^(puro aumento|pura disminucion|aumento en todos|vuelta recta|v recta|sin aumentos|punto sobre punto)\b/)
    if (frase) {
      i += frase[0].length
      const p = /aumento/.test(frase[1]) && !/sin/.test(frase[1]) ? 'aum' : /disminucion/.test(frase[1]) ? 'dism' : 'pb'
      out.push({ p, n: 1 }); repetir = 'fin'
      continue
    }
    const nombre = NOMBRES.find(([t]) => resto.startsWith(t) && !/[a-z]/.test(resto[t.length] ?? ' '))
    if (!nombre) {
      const palabra = resto.match(/^[a-z]+/)?.[0]
      if (palabra) {
        i += palabra.length
        if (COLORES.includes(palabra) && out.at(-1)) { out.at(-1).lana = palabra; lanas.push(palabra) }
        else if (!RELLENO.has(palabra) && !ANILLO.test(palabra)) raras.push(palabra)
        if (num && out.at(-1)?.grupo === undefined && !nombre) {/* un número suelto delante de una palabra rara */}
      } else i++
      continue
    }
    i += nombre[0].length
    let p = nombre[1]
    if (p === 'mp') { op.hayMp = true; p = op.mp ?? 'pb' }
    // «ch 6» / «cad 6»: el número detrás
    const detras = !num && p === 'cad' && s.slice(i).match(/^\s*(\d+)/)
    if (detras) { i += detras[0].length; n = Number(detras[1]) }
    const e = { p, n }
    // modificadores detrás
    const mods = s.slice(i).match(/^\s*(?:(en el mismo punto|en un mismo punto|en el mismo pt|in (?:the )?(?:same|next) (?:st|stitch)|en el (?:siguiente|proximo) punto)|(juntos|together)|(en el hueco|en el espacio|in (?:the )?(?:ch-?sp|space))|(?:\(?\s*(?:por la )?(?:h\.?|hebra)\s*(?:trasera|de atras)\)?|\(?blo\)?)|(?:\(?\s*(?:por la )?(?:h\.?|hebra)\s*delantera\)?|\(?flo\)?))/)
    if (mods) {
      const t = mods[0]
      i += t.length
      if (mods[1]) { if (p === 'pb' && n === 2) e.p = 'aum', e.n = 1; else if (n > 1 && PUNTOS[p].usa === 1 && PUNTOS[p].crea === 1) e.mismo = true }
      else if (mods[2]) { if (p === 'pb' && n === 2) e.p = 'dism', e.n = 1 }
      else if (mods[3]) e.hueco = true
      else if (/delantera|flo/.test(t)) e.hebra = 'delantera'
      else e.hebra = 'trasera'
    }
    const k = multiplicador()
    out.push(k > 1 ? { grupo: [e], veces: k } : e)
  }
  // grupos de una sola vez se deshacen; un grupo con un solo punto «(1 aum) x6» pasa a «6 aum»
  const limpio = out.flatMap(e => (e.grupo && e.veces === 1 ? e.grupo : e.grupo && e.grupo.length === 1 && !e.grupo[0].mismo && !e.grupo[0].hueco ? [{ ...e.grupo[0], n: e.grupo[0].n * e.veces }] : [e]))
  return { elementos: limpio, repetir, raras, anillo, lanas, copias: out.copias }
}

const usaDe = e => (e.grupo ? e.veces * e.grupo.reduce((s, g) => s + usaDe(g), 0) : e.mismo || e.hueco ? 1 : PUNTOS[e.p].usa * e.n)
const creaDe = e => (e.grupo ? e.veces * e.grupo.reduce((s, g) => s + creaDe(g), 0) : PUNTOS[e.p].crea * e.n)
const suma = (l, f) => l.reduce((s, e) => s + f(e), 0)

const NOTA_VERBO = /^(rellenar|rellena|remata|rematar|cerrar|cierra|coser|cose|bordar|borda|cortar|corta|dejar|deja|colocar|coloca|poner|pon|cambiar|cambia|unir|une|fasten|stuff|sew|cut|leave|embroider|insert|place|change|join|finish|hacer la|hacer el)(?:lo|la|los|las|le|les)?\b/
const CANTIDAD = /\(?\s*(?:hacer|haz|make|x)\s*(\d+)\s*(?:veces|piezas|pieces)?\s*\)?\s*:?\s*$/i

// Lee el patrón entero. op: { mp: 'pb' | 'mpa' | null }
// Devuelve { piezas: [{ nombre, cantidad, inicio, cierre, vueltas, lineas }], fuera: [líneas antes de la primera pieza], hayMp, lanas }
export function leerPatron(texto, op = {}) {
  const o = { mp: op.mp ?? null, hayMp: false }
  // Una frase detrás de un punto («10 pb en el anillo mágico. Coserlos juntos») va en su propia línea
  const lineas = texto.split(/\r?\n/).flatMap(l => l.split(/\.\s+(?=[A-ZÁÉÍÓÚÑ¡¿])/)).map(l => l.trim()).filter(Boolean)
  const piezas = []
  const fuera = []
  const lanas = new Set()
  let pz = null
  const nueva = nombre => { pz = { nombre, cantidad: 1, inicio: 'AM', cierre: 'espiral', vueltas: [], lineas: [], filas: false }; piezas.push(pz) }

  // ¿Empieza una vuelta 1 (o un anillo mágico) en la línea j o en la siguiente con contenido?
  const empiezaPieza = j => {
    for (let k = j; k < Math.min(lineas.length, j + 3); k++) {
      const m = lineas[k].match(PREFIJO)
      if (m) return Number(m[2]) === 1
      if (ANILLO.test(sinTildes(lineas[k]))) return true
      if (!/^(hacer|haz|make)\s*\d+\s*:?$/i.test(lineas[k])) return false
    }
    return false
  }

  for (let j = 0; j < lineas.length; j++) {
    const linea = lineas[j]
    const norm = sinTildes(linea)
    // «hacer 2:» suelto: cantidad de la pieza en curso
    if (pz && /^(hacer|haz|make)\s*\d+\s*:?$/i.test(norm)) { pz.cantidad = Number(norm.match(/\d+/)[0]); pz.lineas.push({ texto: linea, tipo: 'cantidad' }); continue }
    const m = linea.match(PREFIJO)
    // Título: una línea sin vuelta seguida de una vuelta 1
    if (!m && !NOTA_VERBO.test(norm) && linea.length <= 60 && empiezaPieza(j + 1)) {
      const c = linea.match(CANTIDAD)
      nueva(linea.replace(CANTIDAD, '').replace(/[:\-–]+\s*$/, '').trim() || `Pieza ${piezas.length + 1}`)
      if (c) pz.cantidad = Number(c[1])
      pz.lineas.push({ texto: linea, tipo: 'titulo' })
      continue
    }
    let cuerpo = m ? m[4] : linea
    const { resto, total } = totalDe(cuerpo)
    cuerpo = resto
    // subida y cierre de las vueltas cerradas
    let subida = 1, subidaCuenta = false, cerrada = false
    let c = sinTildes(cuerpo)
    const sub = c.match(/^\s*(\d+)\s*(?:cad|cd|ch|cadenetas?)(?:\s*de subida)?\s*(\((?:cuenta|cuentan|counts?)[^)]*\))?\s*(?:→|->|,|:)\s*/)
    if (sub && (m ? Number(m[2]) > 1 : pz?.vueltas.length)) { subida = Number(sub[1]); subidaCuenta = !!sub[2]; c = c.slice(sub[0].length); cerrada = true }
    const fin = c.match(/\s*(?:→|->|,)?\s*(?:(?:1\s*)?(?:pd|pto desliz|pto desl|p desl|punto deslizado|sl st|slst)\s*(?:al primer(?:o| punto)?|to first(?: st)?|en el primer punto)?|join(?: with sl st)?|unir con pd|cerrar con pd)\s*\.?\s*$/)
    if (fin && fin.index > 0) { c = c.slice(0, fin.index); cerrada = true }
    const l = lista(c, o)
    for (const x of l.lanas) lanas.add(x)
    const entendida = l.elementos.length > 0 && !l.raras.length
    // Sin prefijo: es vuelta si se entiende entera (p. ej. «6 pb en un anillo mágico»); si no, nota
    const esVuelta = m || (entendida && l.elementos.length > 0)
    if (!pz) {
      if (!esVuelta) { fuera.push(linea); continue }
      nueva('Pieza 1')
    }
    if (!esVuelta) {
      pz.vueltas.push({ nota: linea })
      pz.lineas.push({ texto: linea, tipo: 'nota', revisar: !NOTA_VERBO.test(norm) && (/\d/.test(norm) || NOMBRES.some(([t]) => new RegExp(`\\b${t}\\b`).test(norm))) })
      continue
    }
    if (m && DE_FILAS.test(m[1] ?? '')) pz.filas = true
    if (cerrada) pz.cierre = 'cerrada'
    let elementos = l.elementos
    let repetir = l.repetir
    const copias = (m && m[3] ? Number(m[3]) - Number(m[2]) + 1 : 1) * (l.copias ?? 1)
    const anterior = [...pz.vueltas].reverse().find(v => !('nota' in v))
    const prev = anterior ? anterior._total : 0
    // Solo el total («9 a 21- (48)»): vuelta recta
    if (!elementos.length && total != null) { elementos = [{ p: 'pb', n: 1 }]; repetir = 'fin' }
    // Repetición sin escribir: «1 pb 1 aum (18)» = repetir hasta el final si así salen los puntos
    if (repetir === 'no' && total != null && prev && elementos.length) {
      const u = suma(elementos, usaDe), k = suma(elementos, creaDe)
      if (k !== total && u && prev % u === 0 && k * (prev / u) === total) repetir = 'fin'
    }
    // Primera vuelta: anillo mágico, óvalo (empieza con cadeneta y sigue) o plana (solo cadeneta)
    if (!anterior) {
      if (pz.filas || (elementos.length === 1 && elementos[0].p === 'cad' && !l.anillo)) pz.inicio = 'plana'
      else if (elementos[0]?.p === 'cad' && elementos.length > 1) pz.inicio = 'ovalo'
      else pz.inicio = 'AM'
    }
    const vuelta = { elementos, repetir, copias, subida, ...(subidaCuenta && { subidaCuenta: true }) }
    // total calculado (para la siguiente) y avisos
    const u = suma(elementos, usaDe), k = suma(elementos, creaDe)
    const veces = repetir === 'fin' ? (u ? Math.floor((prev - (subidaCuenta ? 1 : 0)) / u) : 1) : repetir === 'no' ? 1 : repetir
    const base = !anterior && pz.inicio === 'ovalo' ? suma(elementos.slice(elementos.findIndex(e => e.p !== 'cad')), creaDe) : k
    vuelta._total = (anterior ? k * veces : base) + (subidaCuenta ? 1 : 0)
    const avisos = []
    if (l.raras.length) avisos.push(`No entiendo: ${[...new Set(l.raras)].map(r => `«${r}»`).join(', ')}`)
    if (total != null && total !== vuelta._total && elementos.length) avisos.push(`El patrón dice ${total} y salen ${vuelta._total}`)
    pz.vueltas.push(vuelta)
    pz.lineas.push({ texto: linea, tipo: 'vuelta', avisos, revisar: avisos.length > 0 })
  }
  for (const p of piezas) {
    for (const v of p.vueltas) delete v._total
    if (p.inicio === 'plana') p.cierre = 'espiral'
    delete p.filas
  }
  return { piezas, fuera, hayMp: o.hayMp, lanas: [...lanas] }
}
