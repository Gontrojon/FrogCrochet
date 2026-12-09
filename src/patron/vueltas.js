import { PUNTOS, nombrePunto, cdSobreHueco } from './puntos.js'

const HEBRA_TEXTO = { trasera: ' (h. trasera)', delantera: ' (h. delantera)' }

const suma = (lista, f) => lista.reduce((s, e) => s + f(e), 0)
// Puntos de la vuelta anterior que consume un elemento. «mismo»: los n puntos van en un solo punto (abanico);
// «grupo»: una parte de la vuelta repetida «veces» veces
// «hueco»: los n puntos van dentro del hueco de una cadeneta (uno solo)
const usaDe = e => (e.grupo ? e.veces * suma(e.grupo, usaDe) : cdSobreHueco(e) ? e.n : e.mismo || e.hueco ? 1 : PUNTOS[e.p].usa * e.n)
const creaDe = e => (e.grupo ? e.veces * suma(e.grupo, creaDe) : PUNTOS[e.p].crea * e.n)

const mismoPunto = (a, b) => !a.grupo && !b.grupo && a.p === b.p && a.n === b.n && !!a.mismo === !!b.mismo && !!a.hueco === !!b.hueco
  && (a.hebra ?? '') === (b.hebra ?? '') && (a.lana ?? null) === (b.lana ?? null)

// Solo para el texto: «1 pb, 1 aum, 1 pb, 1 aum» se escribe «(1 pb, 1 aum) x2». Elige el bloque que más cubre.
export function compactar(lista) {
  const out = []
  let i = 0
  while (i < lista.length) {
    let mejor = null
    // bloques de 1 solo para abanicos («(2 pa en el mismo punto) x6»); los puntos sueltos ya se suman («6 pb»)
    const desde = lista[i].mismo || lista[i].hueco ? 1 : 2
    for (let L = desde; L * 2 <= lista.length - i; L++) {
      let k = 1
      while (i + (k + 1) * L <= lista.length && lista.slice(i + k * L, i + (k + 1) * L).every((e, j) => mismoPunto(e, lista[i + j]))) k++
      if (k > 1 && (!mejor || L * k > mejor.L * mejor.k)) mejor = { L, k }
    }
    if (mejor) {
      out.push({ grupo: compactar(lista.slice(i, i + mejor.L)), veces: mejor.k, auto: true })
      i += mejor.L * mejor.k
    } else {
      out.push(lista[i++])
    }
  }
  return out
}

const claveVuelta = v => ('nota' in v ? null : JSON.stringify([v.elementos, v.repetir, v.subida, !!v.subidaCuenta]))

// Vueltas iguales seguidas pasan a ser una con «copias» (nunca se junta con la primera, que es la base)
export function juntarIguales(vueltas) {
  const out = []
  for (const v of vueltas) {
    const u = out.at(-1)
    if (out.length > 1 && claveVuelta(u) && claveVuelta(u) === claveVuelta(v)) out[out.length - 1] = { ...u, copias: u.copias + v.copias }
    else out.push(v)
  }
  return out
}

// Recorre la pieza y devuelve una fila por vuelta (o nota): números, puntos al acabar, avisos y texto.
export function analizar(pieza, lanas = []) {
  const nombreLana = id => lanas.find(l => l.id === id)?.nombre ?? ''
  const pref = pieza.inicio === 'plana' ? 'F' : 'V'
  const filas = []
  let prev = 0
  let prevPuntos = [] // los puntos que dejó la vuelta anterior, para saber dónde están sus cadenetas
  let num = 0
  let baseSoloCadena = false

  // El color se escribe solo donde cambia, recorriendo la pieza en orden
  const colorDe = e => e.lana ?? pieza.lana ?? null
  const ultimoColor = l => { const u = l.at(-1); return u ? (u.grupo ? ultimoColor(u.grupo) : colorDe(u)) : null }
  let color = pieza.lana ?? null
  const punto = (e, verColor) => `${nombrePunto(e)}${HEBRA_TEXTO[e.hebra] ?? ''}${verColor && colorDe(e) ? ' ' + nombreLana(colorDe(e)) : ''}`
  const texto = lista => lista.map(e => {
    if (!e.grupo) {
      const c = colorDe(e)
      const ver = c !== color
      color = c
      return punto(e, ver)
    }
    // en una repetición, el primer punto lleva color si cambia respecto a antes o al final de la propia repetición
    const ciclo = ultimoColor(e.grupo)
    const dentro = e.grupo.map((g, j) => {
      if (g.grupo) return texto([g])
      const c = colorDe(g)
      const ver = c !== color || (j === 0 && c !== ciclo)
      color = c
      return punto(g, ver)
    })
    return `(${dentro.join(', ')}) x${e.veces}`
  }).join(', ')

  for (const v of pieza.vueltas) {
    if ('nota' in v) {
      filas.push({ id: v.id, nota: v.nota, texto: v.nota, avisos: [] })
      continue
    }
    const avisos = new Set()
    if (!v.elementos.length) avisos.add('Vuelta vacía')
    if (v.elementos.some(e => e.grupo && !e.grupo.length)) avisos.add('Hay una repetición vacía')
    const desde = num + 1
    const primera = desde === 1
    const soloCadena = v.elementos.length > 0 && v.elementos.every(e => e.p === 'cad')
    // Primera vuelta de un óvalo: la cadeneta del principio es la base y no suma; cuentan los puntos tejidos alrededor
    const base = primera && pieza.inicio === 'ovalo' && !soloCadena
      ? v.elementos.slice(v.elementos.findIndex(e => e.p !== 'cad'))
      : v.elementos
    const usa1 = suma(v.elementos, usaDe)
    const crea1 = suma(base, creaDe)
    const cerrada = pieza.inicio !== 'plana' && pieza.cierre === 'cerrada'
    // La subida, si cuenta, es el primer punto de la vuelta: ocupa el primer punto de la anterior
    const conSubida = desde > 1 && (pieza.inicio === 'plana' || cerrada) && v.subida > 0
    const extra = conSubida && v.subidaCuenta ? 1 : 0
    // Para el 3D: los puntos que deja la vuelta, en orden, con su color y su altura
    const creados = lista => lista.flatMap(e => e.grupo
      ? Array.from({ length: e.veces }, () => creados(e.grupo)).flat()
      : Array(PUNTOS[e.p].crea * e.n).fill({ lana: colorDe(e), alto: PUNTOS[e.p].alto, p: e.p, ...(e.hebra && { hebra: e.hebra }) }))
    const uno = creados(base)
    // Lo que gasta la vuelta, en orden: para comprobar que «en el hueco» y «saltar el hueco» caen sobre una cadeneta
    const gastos = lista => lista.flatMap(e => e.grupo
      ? Array.from({ length: e.veces }, () => gastos(e.grupo)).flat()
      : cdSobreHueco(e) ? Array(e.n).fill({ e, usa: 1 }) : e.mismo || e.hueco ? [{ e, usa: 1 }] : Array(e.n).fill({ e, usa: PUNTOS[e.p].usa }))
    const gasta1 = gastos(base)
    const cada = []
    let veces = 1
    for (let c = 0; c < v.copias; c++) {
      num++
      // shortcut: si el óvalo tiene la cadeneta sola en V1, la V2 (alrededor de ella) no se comprueba
      const comprobar = num > 1 && !(num === 2 && baseSoloCadena)
      const antes = prev
      const libres = prev - extra
      if (v.repetir === 'fin') {
        if (!usa1) avisos.add('Para repetir hasta el final hacen falta puntos tejidos sobre la vuelta anterior')
        else if (libres % usa1) avisos.add(`${libres} puntos no se reparten en grupos de ${usa1}: sobran ${libres % usa1}`)
        veces = usa1 ? Math.max(0, Math.floor(libres / usa1)) : 1
      } else {
        veces = v.repetir === 'no' ? 1 : v.repetir
      }
      const usa = usa1 * veces + extra
      // con «hasta el final» que no encaja ya hay aviso; no repetirlo con otras palabras
      if (comprobar && usa !== prev && !(v.repetir === 'fin' && usa1 && libres % usa1)) {
        avisos.add(usa < prev
          ? `${prev - usa === 1 ? 'Sobra 1 punto' : `Sobran ${prev - usa} puntos`}: la vuelta anterior tiene ${prev}`
          : `${usa - prev === 1 ? 'Falta 1 punto' : `Faltan ${usa - prev} puntos`}: la vuelta anterior tiene ${prev}`)
      }
      prev = crea1 * veces + extra
      if (comprobar && usa === antes) {
        let i = extra
        for (const g of Array.from({ length: veces }, () => gasta1).flat()) {
          const enCad = prevPuntos.slice(i, i + g.usa).every(x => x.p === 'cad')
          if (!enCad && g.e.hueco) avisos.add(`«${nombrePunto(g.e)}» no cae encima de una cadeneta de la vuelta anterior`)
          if (!enCad && g.e.p === 'saltar') avisos.add('«Saltar el hueco» no cae encima de una cadeneta de la vuelta anterior')
          i += g.usa
        }
      }
      const subidaPunto = extra ? [{ lana: uno[0]?.lana ?? colorDe({}), alto: uno[0]?.alto ?? 2 }] : []
      cada.push({ total: prev, veces, puntos: [...subidaPunto, ...Array.from({ length: veces }, () => uno).flat()] })
      prevPuntos = cada.at(-1).puntos
    }
    if (primera) baseSoloCadena = pieza.inicio === 'ovalo' && soloCadena

    const comp = compactar(v.elementos)
    const solo = v.elementos.length === 1 && !v.elementos[0].grupo && !v.elementos[0].mismo && !v.elementos[0].hueco
    // shortcut: el color de una vuelta repetida entera («hasta el final», «xN») se escribe una vez, sin tener en cuenta el ciclo
    // Las repeticiones llevan siempre las veces: «(1 pb, 1 aum) x6 (18)»; un bloque ya repetido multiplica sus veces
    let cuerpo = v.repetir === 'no' || veces <= 1 ? texto(comp)
      : solo ? texto([{ ...v.elementos[0], n: v.elementos[0].n * veces }])
      : comp.length === 1 && comp[0].grupo ? texto([{ ...comp[0], veces: comp[0].veces * veces }])
      : texto([{ grupo: comp, veces }]) // como repetición, para que el color se escriba también al volver a empezar
    if (primera && pieza.inicio === 'AM') cuerpo = 'AM ' + cuerpo
    const subida = `${v.subida} cd${pieza.inicio === 'plana' ? ' subida' : ''}${extra ? ' (cuenta como 1)' : ''}`
    if (conSubida) cuerpo = pieza.inicio === 'plana' ? `${subida}, ${cuerpo}` : `${subida} → ${cuerpo}`
    if (cerrada && !(primera && pieza.inicio === 'ovalo' && soloCadena)) cuerpo += ' → pd'
    const numeros = num > desde ? `${pref}${desde}-${pref}${num}` : `${pref}${desde}`
    filas.push({ id: v.id, desde, hasta: num, total: prev, avisos: [...avisos], texto: `${numeros}: ${cuerpo} (${prev})`, cada })
  }
  return filas
}

// Modo tejer: lo que se va contando en una vuelta, un texto por pulsación.
// «punto»: cada punto hecho (un aum o una dism cuentan 1). «grupo»: cada tramo seguido o cada vez de una repetición.
export function pasos(v, veces, modo, lanas = [], lanaPieza = null) {
  const nombre = id => lanas.find(l => l.id === id)?.nombre ?? ''
  const et = (e, n = e.n) => `${nombrePunto(e, n)}${HEBRA_TEXTO[e.hebra] ?? ''}${e.lana && e.lana !== lanaPieza ? ' ' + nombre(e.lana) : ''}`
  const escrito = lista => lista.map(e => (e.grupo ? `(${escrito(e.grupo)}) x${e.veces}` : et(e))).join(', ')
  if (modo === 'grupo') {
    // Por los grupos que se leen en el texto: «1 pb, 1 aum, 1 pb, 1 aum» montado a mano cuenta como (1 pb, 1 aum) x2
    const comp = compactar(v.elementos)
    const tramos = lista => lista.flatMap(e => (e.grupo ? Array(e.veces).fill(`(${escrito(e.grupo)})`) : [et(e)]))
    if (veces <= 1) return tramos(comp)
    const [e] = comp
    if (comp.length === 1 && !e.grupo && !e.mismo && !e.hueco) return [et(e, e.n * veces)]
    return Array(veces).fill(`(${escrito(comp)})`)
  }
  const uno = lista => lista.flatMap(e => (e.grupo ? Array.from({ length: e.veces }, () => uno(e.grupo)).flat() : Array(e.n).fill(et(e, 1))))
  const una = uno(v.elementos)
  return Array.from({ length: Math.max(0, veces) }, () => una).flat()
}