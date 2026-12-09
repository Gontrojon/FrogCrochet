// Editar el patrón desde el diagrama: cada símbolo sale de una «unidad» de la vuelta (un punto, o un abanico
// «en el mismo punto» / «en el hueco» entero). Aquí se recorre la vuelta en ese orden y se cambia la unidad
// en todas sus repeticiones, solo ella, y en solo una de las vueltas iguales («V4-V7»).
import { PUNTOS, cdSobreHueco } from './puntos.js'

// Las unidades de una vuelta (una copia), en orden: { e, usa, crea, ruta, k, rep }
// ruta: dónde está el elemento ([i] o [i, j] dentro de una repetición); k: cuál de sus n; rep: qué vez de la vuelta
export function unidadesDe(v, veces) {
  const R = v.repetir === 'no' ? 1 : Math.max(0, veces)
  const out = []
  for (let rep = 0; rep < R; rep++) {
    v.elementos.forEach((e, i) => {
      const lista = e.grupo ? Array.from({ length: e.veces }, () => e.grupo.map((g, j) => [g, [i, j]])).flat() : [[e, [i]]]
      for (const [x, ruta] of lista) {
        const P = PUNTOS[x.p]
        if (cdSobreHueco(x)) for (let k = 0; k < x.n; k++) out.push({ e: x, usa: 1, crea: 1, ruta, k, rep })
        else if (x.mismo || x.hueco) out.push({ e: x, usa: 1, crea: P.crea * x.n, ruta, k: 0, rep })
        else for (let k = 0; k < x.n; k++) out.push({ e: x, usa: P.usa, crea: P.crea, ruta, k, rep })
      }
    })
  }
  return out
}

const entero = x => !!(x.mismo || (x.hueco && x.p !== 'cad')) // abanico: se cambia entero
export const puedeMismo = p => PUNTOS[p].usa === 1 && PUNTOS[p].crea === 1
export const puedeHueco = p => p === 'cad' || (PUNTOS[p].usa === 1 && PUNTOS[p].crea > 0)

// ¿Hay que preguntar? repeticion: la unidad se repite dentro de la vuelta; copias: la vuelta es «V4-V7»
export function dudas(v, veces, unidad) {
  const u = unidadesDe(v, veces)[unidad]
  if (!u) return { repeticion: false, copias: false }
  const enGrupo = u.ruta.length === 2 && v.elementos[u.ruta[0]].veces > 1
  return { repeticion: (v.repetir !== 'no' && veces > 1) || enGrupo, copias: v.copias > 1 }
}

// Junta puntos iguales seguidos («1 pb, 1 pb» → «2 pb»), sin tocar abanicos ni repeticiones
function juntar(lista) {
  const out = []
  for (const e of lista) {
    const u = out.at(-1)
    const igual = u && !u.grupo && !e.grupo && !u.mismo && !e.mismo && !u.hueco && !e.hueco && u.p === e.p
      && (u.hebra ?? '') === (e.hebra ?? '') && (u.lana ?? '') === (e.lana ?? '')
    if (igual) u.n += e.n
    else out.push(e.grupo ? { ...e, grupo: juntar(e.grupo) } : e)
  }
  return out
}

// Aplica la operación al elemento lista[i] (unidad k): lo separa de sus compañeros si hace falta
function operar(lista, i, k, op) {
  let x = lista[i]
  if (!entero(x) && x.n > 1) {
    const antes = k, despues = x.n - k - 1
    const trozos = [...(antes ? [{ ...x, n: antes }] : []), { ...x, n: 1 }, ...(despues ? [{ ...x, n: despues }] : [])]
    lista.splice(i, 1, ...trozos)
    i += antes ? 1 : 0
    x = lista[i]
  }
  switch (op.tipo) {
    case 'cambiar':
      x.p = op.p
      if (x.mismo && !puedeMismo(op.p)) delete x.mismo
      if (x.hueco && !puedeHueco(op.p)) delete x.hueco
      break
    case 'quitar':
      if (entero(x) && x.n > 1) { x.n--; if (x.n === 1) delete x.mismo }
      else lista.splice(i, 1)
      break
    case 'anadir':
      lista.splice(i + 1, 0, { p: op.p, n: 1 })
      break
    case 'hebra':
      if (op.valor) x.hebra = op.valor; else delete x.hebra
      break
    case 'lana':
      if (op.valor) x.lana = op.valor; else delete x.lana
      break
    case 'hueco':
      if (op.valor && puedeHueco(x.p)) { x.hueco = true; delete x.mismo } else delete x.hueco
      break
    case 'mismoMas':
      // uno más en el mismo punto: 1 pa → 2 pa en el mismo punto (V) → 3…
      if (entero(x)) x.n++
      else if (puedeMismo(x.p)) { x.n = 2; x.mismo = true }
      break
    case 'mismo':
      // quitar «en el mismo punto» deja los puntos sueltos
      if (!op.valor) delete x.mismo
      break
  }
}

// La vuelta escrita punto a punto (para cambiar solo uno): mismas unidades, en el mismo orden
function aplanar(v, veces) {
  return unidadesDe(v, veces).flatMap(u => {
    const { grupo, ...x } = u.e
    if (cdSobreHueco(u.e) || !entero(u.e)) return [{ ...x, n: 1 }]
    return u.k === 0 ? [{ ...x }] : []
  })
}

// Cambia la pieza. ref: { id, copia, unidad } del símbolo; alcance: { todas, todasVueltas }.
// Devuelve una pieza nueva; la vuelta editada conserva su id (si se separa de sus iguales, las demás reciben otro).
export function editar(pieza, ref, veces, op, { todas = true, todasVueltas = true } = {}, nuevoId = () => crypto.randomUUID()) {
  const pz = structuredClone(pieza)
  let idx = pz.vueltas.findIndex(v => v.id === ref.id)
  if (idx < 0) return pz
  let v = pz.vueltas[idx]
  if (v.copias > 1 && !todasVueltas) {
    const antes = ref.copia, despues = v.copias - ref.copia - 1
    const partes = [
      ...(antes ? [{ ...structuredClone(v), id: nuevoId(), copias: antes }] : []),
      { ...v, copias: 1 },
      ...(despues ? [{ ...structuredClone(v), id: nuevoId(), copias: despues }] : []),
    ]
    pz.vueltas.splice(idx, 1, ...partes)
    idx += antes ? 1 : 0
    v = pz.vueltas[idx]
  }
  if (todas) {
    const u = unidadesDe(v, veces)[ref.unidad]
    if (!u) return pz
    const lista = u.ruta.length === 2 ? v.elementos[u.ruta[0]].grupo : v.elementos
    operar(lista, u.ruta.at(-1), u.k, op)
    if (u.ruta.length === 2 && !lista.length) v.elementos.splice(u.ruta[0], 1)
  } else {
    const lista = aplanar(v, veces)
    operar(lista, ref.unidad, 0, op)
    v.elementos = lista
    v.repetir = 'no'
  }
  v.elementos = juntar(v.elementos)
  return pz
}

// Mientras se teje: el último punto de la vuelta, uno más en el mismo punto (para hacer la V).
// «3 pa» → «2 pa, 2 pa en el mismo punto»; «2 pa en el mismo punto» → «3 pa en el mismo punto»
export function mismoAlFinal(v) {
  let lista = v.elementos
  if (lista.at(-1)?.grupo) lista = lista.at(-1).grupo
  const x = lista.at(-1)
  if (!x || x.grupo) return false
  if (entero(x)) { x.n++; return true }
  if (!puedeMismo(x.p)) return false
  if (x.n > 1) { x.n--; lista.push({ ...x, n: 2, mismo: true }) } else { x.n = 2; x.mismo = true }
  return true
}
