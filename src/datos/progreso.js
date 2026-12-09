// Por dónde va tejiendo cada pieza (cada copia por separado) y las preferencias de vista.
// Se guarda solo en este navegador: no va en el proyecto ni se exporta.
import { aparte } from './prueba.js'

const clave = id => aparte(`tejer:${id}`)
const entero = x => (Number.isInteger(x) && x > 0 ? x : 0)

export function leerProgreso(piezaId, copias) {
  let p = null
  try { p = JSON.parse(localStorage.getItem(clave(piezaId))) } catch { /* sin datos o dañados: se empieza de cero */ }
  const guardadas = Array.isArray(p?.copias) ? p.copias : []
  return {
    actual: Math.min(entero(p?.actual), copias - 1),
    copias: Array.from({ length: copias }, (_, i) => ({ paso: entero(guardadas[i]?.paso), cuenta: entero(guardadas[i]?.cuenta) })),
  }
}

export function guardarProgreso(piezaId, progreso) {
  try { localStorage.setItem(clave(piezaId), JSON.stringify(progreso)) } catch { /* sin almacenamiento: solo no se recuerda */ }
}

export function leerPref(nombre, porDefecto) {
  try { return localStorage.getItem(aparte(nombre)) ?? porDefecto } catch { return porDefecto }
}

export function guardarPref(nombre, valor) {
  try { localStorage.setItem(aparte(nombre), valor) } catch { /* solo no se recuerda */ }
}
