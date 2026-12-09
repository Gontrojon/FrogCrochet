// De las vueltas analizadas a una malla 3D (sin Three.js, para poder probarlo con node).
// Cada vuelta es un anillo cuyo contorno mide lo que sus puntos (un punto bajo = 1 de ancho y 1 de alto).
// Entre un anillo y el siguiente hay la altura de los puntos: si el anillo crece poco, la pieza sube (cilindro);
// si crece tanto como la altura, se queda plana (base del anillo mágico); al disminuir, se cierra.

const TAU = Math.PI * 2
export const COLOR_SIN_LANA = '#e6d8c3'

// Óvalo: tramo recto = puntos tejidos a lo largo de la cadeneta base
function cadenaBase(pieza) {
  const v1 = pieza.vueltas.find(v => !('nota' in v))
  if (!v1) return { recto: 0, soloCadena: false }
  let n = 0
  for (const e of v1.elementos) { if (e.p !== 'cad') break; n += e.n }
  const soloCadena = v1.elementos.length > 0 && v1.elementos.every(e => e.p === 'cad')
  return { recto: Math.max(0, n - 1), soloCadena }
}

// Cuánto más anchos que altos son los puntos (6 aumentos por vuelta en pb dejan el círculo plano: 6 / 2π ≈ 0,955)
const PLANO = 0.95

const altoDe = puntos => (puntos.length ? puntos.reduce((s, p) => s + p.alto, 0) / puntos.length : 1)

// Perfil: una lista de anillos { id, n, r, y, puntos }. El primero es el centro (o la cadeneta del óvalo).
export function perfil(pieza, filas, { redondear = false } = {}) {
  let vueltas = filas.filter(f => f.cada).flatMap(f => f.cada.map((c, k) => ({ id: f.id, num: f.desde + k, ...c })))
  const plana = pieza.inicio === 'plana'
  let recto = 0
  if (pieza.inicio === 'ovalo') {
    const b = cadenaBase(pieza)
    recto = b.recto
    if (b.soloCadena) vueltas = vueltas.slice(1)
  }
  const anillos = [{ id: null, n: 0, r: 0, y: 0, puntos: [] }]
  if (plana) {
    // Filas apiladas: la base de la primera fila mide lo que ella
    let y = 0
    anillos[0].n = vueltas[0]?.total ?? 0
    for (const v of vueltas) {
      y += altoDe(v.puntos)
      anillos.push({ id: v.id, num: v.num, n: v.total, r: 0, y, puntos: v.puntos })
    }
    return { anillos, recto: 0, plana }
  }
  for (const v of vueltas) {
    const a = anillos.at(-1)
    const r = Math.max(0, (v.total - 2 * recto) / TAU)
    const h = altoDe(v.puntos)
    // Círculo plano: todo en el suelo, crezca como crezca
    if (pieza.plano) { anillos.push({ id: v.id, num: v.num, n: v.total, r, y: 0, puntos: v.puntos }); continue }
    // Los puntos son un poco más anchos que altos: con los aumentos de un círculo (6 por vuelta en pb, 12 en pa…) queda plano
    const ancho = h * PLANO
    const dr = r - a.r
    if (dr > ancho) {
      // Crece más de lo que cabe en plano: la tela solo avanza su altura y lo que sobra hace ondas
      // sobra: cuánto más largo es el borde que el contorno que le cabe (1,1 = un 10 % más)
      const sobra = v.total / (2 * recto + TAU * (a.r + ancho))
      anillos.push({ id: v.id, num: v.num, n: v.total, r: a.r + ancho, y: a.y, puntos: v.puntos, sobra })
      continue
    }
    const y = a.y + (Math.abs(dr) < ancho ? h * Math.sqrt(1 - (dr / ancho) ** 2) : 0)
    anillos.push({ id: v.id, num: v.num, n: v.total, r, y, puntos: v.puntos })
  }
  // Suaviza un poco el perfil, como hace el relleno al empujar la tela (los extremos no se mueven)
  for (let it = 0; it < (pieza.plano ? 0 : 4); it++) {
    const prev = anillos.map(a => [a.r, a.y])
    for (let i = 1; i < anillos.length - 1; i++) {
      anillos[i].r = Math.max(0, prev[i][0] / 2 + (prev[i - 1][0] + prev[i + 1][0]) / 4)
      anillos[i].y = prev[i][1] / 2 + (prev[i - 1][1] + prev[i + 1][1]) / 4
    }
  }
  // Punta redondeada: del centro del anillo mágico a la V1 en curva (como queda con el grosor de la lana) en vez de en pico.
  // Son anillos intermedios de la V1 («sub»): mismo color, sin línea propia.
  // La punta se ensancha hasta una media esfera del ancho de la V2, así no queda en pico.
  if (redondear && pieza.inicio === 'AM' && !pieza.plano && anillos.length > 1) {
    const R = anillos[Math.min(2, anillos.length - 1)].r
    const esfera = y => (y < R ? Math.sqrt(R * R - (R - y) ** 2) : 0)
    for (const a of anillos) a.r = Math.max(a.r, esfera(a.y))
    const v1 = anillos[1]
    const arco = []
    for (let k = 1; k < 6; k++) {
      const y = v1.y * (k / 6) ** 2
      arco.push({ ...v1, sub: true, y, r: Math.max(v1.r * Math.sqrt(y / v1.y), esfera(y)) })
    }
    anillos.splice(1, 0, ...arco)
  }
  ondas(anillos, recto)
  return { anillos, recto, plana }
}

// Si una vuelta mide (en puntos) más que su contorno, la tela sobrante se ondula hacia arriba y abajo.
// Ondas de unos 4 de largo; la altura se busca para que el borde ondulado mida lo que sus puntos.
function ondas(anillos, recto) {
  for (const a of anillos) {
    const largo = 2 * recto + TAU * a.r
    if (!(a.sobra > 1.02)) continue
    const objetivo = largo * a.sobra // el suavizado puede haber movido el anillo: se mantiene la proporción
    const W = Math.max(4, Math.round(largo / 4))
    const mide = A => { let s = 0; for (let k = 0; k < 64; k++) s += Math.sqrt(1 + ((A * W * TAU) / largo) ** 2 * Math.cos((k / 64) * TAU) ** 2); return (s / 64) * largo }
    let lo = 0, hi = objetivo
    for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (mide(m) < objetivo) lo = m; else hi = m }
    a.onda = { A: lo, W }
  }
}

// Punto del contorno en la fracción t (0..1): círculo, o «estadio» (dos rectas y dos medias vueltas) en el óvalo
export function contorno(r, recto, t) {
  const media = Math.PI * r
  const total = 2 * recto + 2 * media
  if (!total) return [0, 0]
  let d = t * total
  if (d < recto) return [-recto / 2 + d, -r]
  d -= recto
  if (d < media) { const a = -Math.PI / 2 + d / r; return [recto / 2 + r * Math.cos(a), r * Math.sin(a)] }
  d -= media
  if (d < recto) return [recto / 2 - d, r]
  d -= recto
  const a = Math.PI / 2 + d / (r || 1)
  return [-recto / 2 + r * Math.cos(a), r * Math.sin(a)]
}

export const hexARgb = hex => {
  const n = parseInt((/^#[0-9a-f]{6}$/i.test(hex ?? '') ? hex : COLOR_SIN_LANA).slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const mezclar = (c, d, k) => c.map((x, i) => x * (1 - k) + d[i] * k)
const BLANCO = [1, 1, 1]

// Doblar o curvar una pieza plana (en el montaje): «curva» la enrolla de lado (como una falda o bufanda),
// «doblez» la dobla hacia delante o atrás (como una oreja). Ángulos en grados para todo el ancho o el alto.
function doblador(curva, doblez, ancho, alto) {
  const a = (curva * Math.PI) / 180, b = (doblez * Math.PI) / 180
  const R = a ? ancho / a : 0, Rv = b ? alto / b : 0
  return ([x, y, z]) => {
    if (R) { const th = x / R; [x, z] = [(R - z) * Math.sin(th), R - (R - z) * Math.cos(th)] }
    if (Rv) { const fi = y / Rv; [y, z] = [(Rv - z) * Math.sin(fi), Rv - (Rv - z) * Math.cos(fi)] }
    return [x, y, z]
  }
}

const RELIEVE = new Set(['pina', 'popcorn'])
const oscuro = c => mezclar(c, [0, 0, 0], 0.25)

// Malla por bandas: cada vuelta es una banda entre su anillo y el anterior, con el color de cada uno de sus puntos.
// Devuelve arrays planos para Three.js, la vuelta de cada triángulo (para el clic), las líneas de cada vuelta,
// los bultos (piña y popcorn) y las rayas de las vueltas en hebra delantera o trasera.
export function malla(pieza, filas, lanas = [], sel = null, opciones = {}) {
  const { anillos, recto, plana } = perfil(pieza, filas, opciones)
  // Se resalta una vuelta del patrón (todas sus copias) o, en modo tejer, una vuelta concreta por su número
  const elegida = a => (opciones.numero ? a.num === opciones.numero : a.id != null && a.id === sel)
  const colorLana = id => hexARgb(lanas.find(l => l.id === id)?.color)
  const maxN = Math.max(6, ...anillos.map(a => a.n))
  const M = Math.min(256, Math.max(48, maxN * 2))
  const pos = [], col = [], idx = [], caraVuelta = [], lineas = [], bultos = [], rayas = []
  const doblar = plana && (opciones.curva || opciones.doblez)
    ? doblador(opciones.curva ?? 0, opciones.doblez ?? 0, maxN, anillos.at(-1).y)
    : p => p
  // Punto sin doblar. En las planas cada fila es un rectángulo de su propio ancho (bordes en escalera)
  const crudo = (a, t, ancho) => {
    if (plana) return [(t - 0.5) * (ancho ?? a.n), a.y, 0]
    const [x, z] = contorno(a.r, recto, t)
    const y = a.y + (a.onda ? a.onda.A * Math.sin(a.onda.W * TAU * t) : 0)
    // Sin relleno: la pieza queda aplastada, más ancha (media vuelta de contorno) y casi sin grosor
    return pieza.aplastada && !pieza.plano ? [x * 1.5, y, z * 0.2] : [x, y, z]
  }
  const punto = (a, t, ancho) => doblar(crudo(a, t, ancho))
  // Hacia fuera de la tela en la banda entre los anillos a (abajo) y b (arriba): perpendicular a la tela.
  // En un lateral sale de lado; en una base plana, hacia abajo; al cerrar, hacia arriba. El círculo plano, hacia arriba.
  const haciaFuera = (a, b, t) => {
    if (plana) return [0, 0, 1]
    if (pieza.plano) return [0, 1, 0]
    const p = crudo({ ...b, onda: null }, t), c = crudo({ ...b, r: 0, onda: null }, t)
    const d = Math.hypot(p[0] - c[0], p[2] - c[2])
    const [rx, rz] = d > 1e-6 ? [(p[0] - c[0]) / d, (p[2] - c[2]) / d] : [0, 0]
    const dr = b.r - a.r, dy = b.y - a.y, l = Math.hypot(dr, dy)
    if (l < 1e-6) return [rx, 0, rz]
    const [nr, ny] = [dy / l, -dr / l]
    return [rx * nr, ny, rz * nr]
  }
  const mas = (p, n, k) => p.map((x, i) => x + n[i] * k)

  for (let i = 1; i < anillos.length; i++) {
    const abajo = anillos[i - 1], arriba = anillos[i]
    const n = arriba.puntos.length
    const ancho = plana ? arriba.n : undefined
    const base = pos.length / 3
    // En las piezas planas se teje de ida y vuelta: las filas pares van al revés y llevan otro tono
    const alReves = plana && i % 2 === 0
    const enT = t => Math.min(n - 1, Math.floor((alReves ? 1 - t : t) * n))
    for (let k = 0; k <= M; k++) {
      const t = k / M
      let c = n ? colorLana(arriba.puntos[Math.max(0, enT(t))].lana) : hexARgb(null)
      if (alReves) c = mezclar(c, [0, 0, 0], 0.08)
      if (elegida(arriba)) c = mezclar(c, BLANCO, 0.35)
      pos.push(...punto(abajo, t, ancho), ...punto(arriba, t, ancho))
      col.push(...c, ...c)
    }
    for (let k = 0; k < M; k++) {
      const b = base + 2 * k
      idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
      caraVuelta.push(arriba.id, arriba.id)
    }
    if (arriba.sub) continue

    // Bultos: cada piña o popcorn, en medio de su punto y hacia fuera
    arriba.puntos.forEach((p, j) => {
      if (!RELIEVE.has(p.p)) return
      const t = alReves ? 1 - (j + 0.5) / n : (j + 0.5) / n
      const a = crudo(abajo, t, ancho), b = crudo(arriba, t, ancho)
      const medio = a.map((x, k) => (x + b[k]) / 2)
      bultos.push({ pos: doblar(mas(medio, haciaFuera(abajo, arriba, t), 0.3)), radio: 0.55, color: colorLana(p.lana) })
    })
    // Rayas de hebra: la hebra que queda libre de la vuelta anterior; por fuera en hebra trasera, por dentro en delantera
    let j = 0
    while (j < n) {
      const h = arriba.puntos[j].hebra
      let k = j
      while (k + 1 < n && arriba.puntos[k + 1].hebra === h) k++
      if (h) {
        const lado = h === 'trasera' ? 0.15 : -0.15
        const tramo = []
        const pasos = Math.max(2, Math.ceil(((k - j + 1) / n) * M))
        for (let s = 0; s <= pasos; s++) {
          const f = (j + ((k + 1 - j) * s) / pasos) / n
          const t = alReves ? 1 - f : f
          tramo.push(doblar(mas(crudo(abajo, t, ancho), haciaFuera(abajo, arriba, t), lado)))
        }
        const previo = abajo.puntos[Math.min(abajo.puntos.length - 1, Math.floor(((j + 0.5) / n) * abajo.puntos.length))]
        rayas.push({ puntos: tramo, color: oscuro(colorLana((previo ?? arriba.puntos[j]).lana)) })
      }
      j = k + 1
    }

    const linea = []
    for (let k = 0; k <= M; k++) linea.push(...punto(arriba, k / M, ancho))
    lineas.push({ id: arriba.id, elegida: elegida(arriba), puntos: linea })
    // La vuelta elegida lleva también la línea de abajo, para que se vea dónde empieza
    if (elegida(arriba) && !elegida(abajo) && abajo.id) {
      const bajo = []
      for (let k = 0; k <= M; k++) bajo.push(...punto(abajo, k / M, ancho))
      lineas.push({ id: arriba.id, elegida: true, puntos: bajo })
    }
  }
  return { pos, col, idx, caraVuelta, lineas, bultos, rayas, plana }
}