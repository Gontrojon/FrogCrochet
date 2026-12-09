// Silueta → patrón: reescribe vueltas para que tengan los puntos que se piden, con aumentos y disminuciones repartidos.
import { analizar } from './vueltas.js'

// Las vueltas repetidas («V4-V7») por separado, una por vuelta. nuevoId da el id de las copias 2.ª, 3.ª…
export const separarCopias = (pieza, nuevoId = (id, k) => `${id}#${k}`) => ({
  ...pieza,
  vueltas: pieza.vueltas.flatMap(v => ('nota' in v ? [v] : Array.from({ length: v.copias }, (_, k) => ({ ...v, copias: 1, id: k ? nuevoId(v.id, k) : v.id })))),
})

// De P puntos a T. «desplazar» mueve los aumentos media distancia (se alterna entre vueltas para que no salgan esquinas).
export function generar(P, T, desplazar = false, extra = {}) {
  const pt = (p, n) => ({ p, n, ...extra })
  if (P <= 0) return { elementos: [pt('pb', T)], repetir: 'no' } // anillo mágico
  if (T === P) return { elementos: [pt('pb', 1)], repetir: 'fin' }
  const sube = T > P
  const cambios = Math.abs(T - P)
  const usa = sube ? 1 : 2 // puntos de la vuelta anterior que gasta cada aum / dism
  const especial = sube ? 'aum' : 'dism'
  // Tramos repartidos lo más igual posible; cada uno acaba en su aum o dism
  const tramos = Array.from({ length: cambios }, (_, i) => Math.floor(((i + 1) * P) / cambios) - Math.floor((i * P) / cambios))
  const k = tramos[0] - usa
  if (tramos.every(s => s === tramos[0])) {
    const h = desplazar ? Math.floor(k / 2) : 0
    if (!h || cambios < 2) return { elementos: k ? [pt('pb', k), pt(especial, 1)] : [pt(especial, 1)], repetir: 'fin' }
    // «1 pb, 1 aum, (2 pb, 1 aum) x5, 1 pb»
    return {
      elementos: [pt('pb', h), pt(especial, 1), { grupo: [pt('pb', k), pt(especial, 1)], veces: cambios - 1 }, pt('pb', k - h)],
      repetir: 'no',
    }
  }
  // Tramos desiguales: lista seguida (el texto la agrupa solo)
  const lista = []
  const poner = (p, n) => {
    if (n <= 0) return
    const u = lista.at(-1)
    if (u && u.p === p) u.n += n
    else lista.push(pt(p, n))
  }
  for (const s of tramos) { poner('pb', s - usa); poner(especial, 1) }
  const h = desplazar ? Math.floor(k / 2) : 0
  if (h > 0 && lista[0].p === 'pb') {
    lista[0].n -= h
    if (!lista[0].n) lista.shift()
    lista.push(pt('pb', h))
  }
  return { elementos: lista, repetir: 'no' }
}

const planos = l => l.flatMap(e => (e.grupo ? planos(e.grupo) : [e]))
// Una vuelta «especial» perdería algo al reescribirla: otros puntos, hebras, abanicos o varios colores
export function esEspecial(v) {
  const ps = planos(v.elementos)
  return ps.some(e => !['pb', 'aum', 'dism'].includes(e.p) || e.hebra || e.mismo || e.hueco) || new Set(ps.map(e => e.lana ?? null)).size > 1
}

// Puntos de cada vuelta (una por número) y los límites al arrastrar
export function silueta(pieza) {
  const sep = separarCopias(pieza)
  const filas = analizar(sep)
  const vueltas = []
  filas.forEach((f, i) => { if (f.cada) vueltas.push({ i, num: f.desde, total: f.total, v: sep.vueltas[i] }) })
  vueltas.forEach((x, j) => {
    const antes = vueltas[j - 1]?.total ?? 0
    const sig = vueltas[j + 1]
    const fija = pieza.inicio === 'ovalo' && j === 0
    // Cada aum como mucho dobla y cada dism como mucho reduce a la mitad; la subida que cuenta como punto va aparte
    const ex = y => (y.v.subidaCuenta ? 1 : 0)
    let min = antes ? Math.ceil((antes - ex(x)) / 2) + ex(x) : 3
    let max = antes ? 2 * (antes - ex(x)) + ex(x) : 15
    if (sig) {
      min = Math.max(min, Math.ceil((sig.total - ex(sig)) / 2) + ex(sig))
      max = Math.min(max, 2 * (sig.total - ex(sig)) + ex(sig))
    }
    x.min = fija ? x.total : Math.max(1, min)
    x.max = fija ? x.total : Math.max(x.min, max)
    x.fija = fija
  })
  return { sep, vueltas }
}

// Pone la vuelta «num» con T puntos; la siguiente se reescribe para llegar a los que tenía (el resto no se mueve).
// Devuelve la pieza nueva y los números de las vueltas especiales que se han reescrito.
export function aplicar(pieza, num, T, nuevoId = () => crypto.randomUUID()) {
  const { sep, vueltas } = silueta(pieza)
  const j = vueltas.findIndex(x => x.num === num)
  const x = vueltas[j]
  if (!x || x.fija || T === x.total) return { pieza, especiales: [] }
  T = Math.min(x.max, Math.max(x.min, T))
  const nuevas = sep.vueltas.slice()
  const especiales = []
  const reescribir = (y, P, objetivo) => {
    const extra = y.v.subidaCuenta && P > 0 ? 1 : 0
    const ps = planos(y.v.elementos)
    const lanas = new Set(ps.map(e => e.lana ?? null))
    const lana = lanas.size === 1 ? [...lanas][0] : null
    if (esEspecial(y.v)) especiales.push(y.num)
    const g = generar(P - extra, objetivo - extra, y.num % 2 === 0, lana ? { lana } : {})
    nuevas[y.i] = { ...y.v, ...g }
  }
  reescribir(x, vueltas[j - 1]?.total ?? 0, T)
  const sig = vueltas[j + 1]
  if (sig) {
    // Si la siguiente ya cuadra con los nuevos puntos y sigue dando los mismos, se deja como estaba (no se pierde nada)
    const prueba = analizar({ ...sep, vueltas: nuevas })[sig.i]
    if (prueba.total !== sig.total || prueba.avisos.length) reescribir(sig, T, sig.total)
  }
  // Las vueltas repetidas que no se han tocado vuelven a ir juntas
  const cambiadas = new Set([x.i, sig?.i].filter(i => i !== undefined && nuevas[i] !== sep.vueltas[i]))
  const resultado = []
  let s = 0
  for (const v of pieza.vueltas) {
    const n = 'nota' in v ? 1 : v.copias
    const trozo = nuevas.slice(s, s + n)
    if ([...Array(n).keys()].some(k => cambiadas.has(s + k))) {
      resultado.push(...trozo.map((u, k) => (k ? { ...u, id: nuevoId() } : u)))
    } else {
      resultado.push(v)
    }
    s += n
  }
  return { pieza: { ...pieza, vueltas: resultado }, especiales }
}
