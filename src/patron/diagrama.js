// Diagrama de símbolos de una pieza: dónde va cada punto. Sin dibujar (eso lo hace Diagrama.jsx), para poder probarlo.
// Cada punto es un trazo de su base (el punto de la vuelta anterior donde se teje) a su cabeza (en su vuelta).
// Redondas: anillos hacia fuera, también al disminuir; en espiral, una línea que gira sin cortes.
// Óvalo: igual, alrededor de la cadeneta base. Plana: filas de ida y vuelta, una encima de otra.
import { PUNTOS, cdSobreHueco } from './puntos.js'
import { contorno } from '../vista3d/geometria.js'

const TAU = Math.PI * 2

// Una vuelta (una copia) en unidades: cada una gasta «usa» puntos de abajo y deja «crea» encima
function unidades(v, veces) {
  const lista = v.repetir === 'no' ? v.elementos : Array.from({ length: veces }, () => v.elementos).flat()
  const out = []
  const recorrer = l => {
    for (const e of l) {
      if (e.grupo) { for (let i = 0; i < e.veces; i++) recorrer(e.grupo); continue }
      const P = PUNTOS[e.p]
      // «n puntos en el mismo punto»: todos salen de una sola base
      if (cdSobreHueco(e)) for (let i = 0; i < e.n; i++) out.push({ e, usa: 1, crea: 1 })
      else if (e.mismo || e.hueco) out.push({ e, usa: 1, crea: P.crea * e.n })
      else for (let i = 0; i < e.n; i++) out.push({ e, usa: P.usa, crea: P.crea })
    }
  }
  recorrer(lista)
  return out
}

// Media de fracciones de vuelta (0..1) teniendo en cuenta que 0,99 y 0,01 están juntas
function mediaCirc(fs) {
  let x = 0, y = 0
  for (const f of fs) { x += Math.cos(TAU * f); y += Math.sin(TAU * f) }
  return Math.atan2(y, x) / TAU
}

const altoMedio = us => {
  const c = us.filter(u => u.e.p !== 'cad' && u.e.p !== 'pd')
  return c.length ? c.reduce((s, u) => s + PUNTOS[u.e.p].alto, 0) / c.length : 1
}

export function diagrama(pieza, filas) {
  const plana = pieza.inicio === 'plana'
  const ovalo = pieza.inicio === 'ovalo'
  const espiral = !plana && pieza.cierre !== 'cerrada'
  const cerrada = !plana && pieza.cierre === 'cerrada'
  const colorDe = e => e.lana ?? pieza.lana ?? null
  const porId = new Map(pieza.vueltas.map(v => [v.id, v]))

  // Todas las vueltas, copia a copia
  const vueltas = []
  for (const f of filas) {
    if (!f.cada) continue
    const v = porId.get(f.id)
    f.cada.forEach((c, k) => vueltas.push({ v, id: f.id, num: f.desde + k, veces: c.veces }))
  }
  const res = { plana, espiral, vueltas: [], centro: null, caja: [0, 0, 0, 0] }
  if (!vueltas.length) return res

  // Óvalo: la cadeneta del principio es la base (en la V1, o sola en la V1)
  let recto = 0
  if (ovalo) {
    const v1 = vueltas[0].v
    let n = 0
    for (const e of v1.elementos) { if (e.p !== 'cad') break; n += e.n }
    recto = Math.max(0, n - 1)
    res.centro = { tipo: 'cadena', n, desde: [-recto / 2, 0], hasta: [recto / 2, 0] }
    if (v1.elementos.every(e => e.p === 'cad')) vueltas.shift()
    else vueltas[0] = { ...vueltas[0], sinBase: true }
  } else if (!plana) {
    res.centro = { tipo: 'anillo', r: 0.6 }
  }

  // Posiciones de las cabezas de la vuelta anterior (de donde salen los puntos de esta)
  let previas = null
  let previasF = null // y en qué fracción del recorrido está cada una (redondas)
  let radios = [ovalo ? 0 : 0.6]
  // redondas: punto de la vuelta nivel k en la fracción f (0..1) del recorrido
  // (la V1 va entera en su sitio; la espiral empieza a subir desde la V2)
  const radio = (k, f) => (espiral && k > 1 ? radios[k - 1] + f * (radios[k] - radios[k - 1]) : radios[k])
  const enAnillo = (r, f) => {
    if (ovalo) return contorno(r, recto, ((f % 1) + 1) % 1)
    const a = Math.PI / 2 + TAU * f // empieza arriba y va en sentido contrario a las agujas del reloj
    return [r * Math.cos(a), r * Math.sin(a)]
  }

  vueltas.forEach((vu, i) => {
    const k = i + 1
    let us = unidades(vu.v, vu.veces)
    // en el óvalo con la cadeneta en la V1, esa cadeneta no es de la vuelta
    if (vu.sinBase) { const j = us.findIndex(u => u.e.p !== 'cad'); us = j < 0 ? [] : us.slice(j) }
    const conSubida = k > 1 && (plana || cerrada) && vu.v.subida > 0
    const cuenta = conSubida && vu.v.subidaCuenta
    const creados = us.reduce((s, u) => s + u.crea, 0) + (cuenta ? 1 : 0)
    const alto = Math.max(0.8, altoMedio(us))
    const simbolos = []
    const lana0 = us[0] ? colorDe(us[0].e) : pieza.lana ?? null

    // Bases: dónde está cada punto de la vuelta anterior
    let base
    // Primera vuelta de una redonda: cada punto sale del anillo (o de la cadeneta) justo debajo de él
    const desdeCentro = !previas && !plana
    if (previas) base = previas
    else if (plana) base = null
    else {
      const usa = Math.max(1, us.reduce((s, u) => s + u.usa, 0))
      base = Array.from({ length: usa }, (_, j) => enAnillo(radios[0], (j + 0.5) / usa))
    }
    const P = base?.length ?? 0

    // Cabezas
    let cabezas
    if (plana) {
      // Fila: de izquierda a derecha y la siguiente al revés; se trabaja empezando por el último punto de la anterior
      const y = (k === 1 ? 0 : res.altoFila) + (k === 1 ? 0 : alto)
      res.altoFila = y
      const dir = k % 2 ? 1 : -1
      if (!base) cabezas = Array.from({ length: creados }, (_, j) => [j, y])
      else {
        const orden = [...base].reverse()
        // cada punto nuevo encima de la media de sus bases; luego se reparten a 1 de distancia
        const xs = []
        let b = 0
        if (cuenta) { xs.push(orden[0][0]); b = 1 }
        for (const u of us) {
          const bs = orden.slice(b, b + u.usa)
          const x = bs.length ? bs.reduce((s, p) => s + p[0], 0) / bs.length : (xs.at(-1) ?? orden[0][0]) + dir
          for (let c = 0; c < u.crea; c++) xs.push(x)
          b += u.usa
        }
        const medio = xs.reduce((s, x) => s + x, 0) / (xs.length || 1)
        cabezas = xs.map((_, j) => [medio + dir * (j - (xs.length - 1) / 2), y])
      }
      base = base && [...base].reverse()
    } else {
      radios[k] = radios[k - 1] + alto
      // Cada punto nuevo, repartido igual por la vuelta pero girado para quedar encima de sus bases
      // (si no, las vueltas se van torciendo como un remolino y los aumentos no se ven en V)
      let giro = 0
      if (previasF) {
        const prov = []
        let b = 0
        if (cuenta) { prov.push(previasF[0]); b = 1 }
        for (const u of us) {
          const fs = Array.from({ length: u.usa }, (_, x) => previasF[(b + x) % P])
          for (let c = 0; c < u.crea; c++) prov.push(fs.length ? mediaCirc(fs) : null)
          b += u.usa
        }
        const dif = prov.map((p, j) => (p == null ? null : p - (j + 0.5) / creados)).filter(d => d != null)
        giro = dif.length ? mediaCirc(dif) : 0
      }
      // Vueltas cerradas: la costura (subida y pd) se queda siempre en el mismo sitio, una encima de otra,
      // como en los diagramas impresos; los puntos se reparten a partir de ella
      if (cerrada) giro = 0
      vu.giro = giro
      vu.fr = Array.from({ length: creados }, (_, j) => (((j + 0.5) / creados + giro) % 1 + 1) % 1)
      cabezas = vu.fr.map((fr, j) => enAnillo(radio(k, (j + 0.5) / creados), fr))
    }

    // Subida: cadenetas al principio de la vuelta
    let j = 0, b = 0
    if (conSubida) {
      const desde = base?.[0] ?? cabezas[0]
      if (cuenta) { simbolos.push({ p: 'subida', n: vu.v.subida, a: desde, b: cabezas[0], lana: lana0 }); j = 1; b = 1 }
      else {
        const a = plana ? [cabezas[0][0] - (k % 2 ? 1 : -1), res.altoFila - alto] : enAnillo(radios[k - 1], vu.giro)
        const c = plana ? [a[0], res.altoFila] : enAnillo(radios[k], vu.giro)
        simbolos.push({ p: 'subida', n: vu.v.subida, a, b: c, lana: lana0 })
      }
    }
    for (const u of us) {
      const bs = []
      for (let x = 0; x < u.usa; x++) {
        if (!desdeCentro) { bs.push(base ? base[(b + x) % P] : null); continue }
        // el punto del anillo o de la cadeneta más cercano a sus cabezas
        const tops = cabezas.slice(j, j + u.crea)
        const m = tops.reduce((s, p) => [s[0] + p[0] / tops.length, s[1] + p[1] / tops.length], [0, 0])
        if (ovalo) bs.push([Math.max(-recto / 2, Math.min(recto / 2, m[0])), 0])
        else { const l = Math.hypot(m[0], m[1]) || 1; bs.push([(m[0] / l) * radios[0], (m[1] / l) * radios[0]]) }
      }
      for (let c = 0; c < u.crea; c++) {
        const cab = cabezas[j++]
        if (!cab) continue
        const s = { p: u.e.p, b: cab, lana: colorDe(u.e), ...(u.e.hebra && { hebra: u.e.hebra }) }
        if (u.usa > 1) s.bases = bs.filter(Boolean)
        else if (bs[0]) s.a = bs[0]
        else if (u.e.p === 'cad') {
          // cadeneta sin base: va de lado, siguiendo la vuelta
          const ant = cabezas[j - 2] ?? cab, sig = cabezas[j] ?? cab
          s.lado = [sig[0] - ant[0], sig[1] - ant[1]]
        }
        if (u.e.p === 'aum' || ((u.e.mismo || u.e.hueco) && u.crea > 1)) s.abierto = true
        simbolos.push(s)
      }
      b += u.usa
    }
    // Vueltas cerradas: punto deslizado al primero
    if (cerrada) {
      const r = radios[k]
      simbolos.push({ p: 'pd', b: enAnillo(r, (ovalo ? 0.999 : -0.012) + vu.giro), cierre: true, lana: colorDe(us.at(-1)?.e ?? {}) })
    }
    const etiqueta = plana
      ? [cabezas[0][0] - (k % 2 ? 1.6 : -1.6), res.altoFila]
      : enAnillo(radios[k] + 0.2, (ovalo ? 0.995 : -0.03) + vu.giro)
    res.vueltas.push({ id: vu.id, num: vu.num, simbolos, etiqueta })
    previas = cabezas
    previasF = vu.fr ?? null
  })
  delete res.altoFila

  // Hacia dónde es «arriba» en cada símbolo: en las filas, hacia arriba; en las redondas, hacia fuera del centro
  const fuera = p => {
    if (plana) return [0, 1]
    const cx = ovalo ? Math.max(-recto / 2, Math.min(recto / 2, p[0])) : 0
    const v = [p[0] - cx, p[1]], l = Math.hypot(v[0], v[1])
    return l > 1e-9 ? [v[0] / l, v[1] / l] : [0, 1]
  }
  for (const v of res.vueltas) for (const s of v.simbolos) s.arriba = fuera(s.b)

  // Caja que lo contiene todo
  const pts = res.vueltas.flatMap(v => [v.etiqueta, ...v.simbolos.flatMap(s => [s.a, s.b, ...(s.bases ?? [])])]).filter(Boolean)
  if (res.centro?.tipo === 'anillo') pts.push([-0.6, -0.6], [0.6, 0.6])
  if (res.centro?.tipo === 'cadena') pts.push(res.centro.desde, res.centro.hasta)
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  res.caja = [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1]
  return res
}
