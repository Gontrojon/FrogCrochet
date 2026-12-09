// Copia de seguridad y su aviso. En este navegador se apunta cuándo se hizo la última copia (botón «Copia de
// seguridad» o «Hacer copia ahora»), cada cuántos días quiere el aviso y hasta cuándo lo ha pospuesto.
// Exportar un solo proyecto no cuenta. La web no puede saber si el archivo se llegó a guardar.
import { exportar } from './intercambio.js'
import { leerPref, guardarPref } from './progreso.js'

export const PLAZOS = [7, 15, 30, 60]
const DIA = 864e5

export function descargar(nombre, contenido) {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }))
  Object.assign(document.createElement('a'), { href: url, download: nombre }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const numero = (nombre, porDefecto = null) => { const n = Number(leerPref(nombre, '')); return Number.isFinite(n) && n > 0 ? n : porDefecto }
export const leerCopia = () => ({
  ultima: numero('copiaUltima'),
  plazo: PLAZOS.includes(numero('copiaPlazo')) ? numero('copiaPlazo') : 30,
  pospuesta: numero('copiaPospuesta'),
})

export function hacerCopia(proyectos, ahora = Date.now()) {
  descargar(`copia-frogcrochet-${new Date(ahora).toLocaleDateString('sv')}.json`, exportar(proyectos))
  guardarPref('copiaUltima', String(ahora))
  guardarPref('copiaPospuesta', '')
}
export const posponer = (dias = 7, ahora = Date.now()) => guardarPref('copiaPospuesta', String(ahora + dias * DIA))
export const elegirPlazo = dias => guardarPref('copiaPlazo', String(dias))

// ¿Hay que avisar? Solo si hay proyectos, han cambiado desde la última copia, ha pasado el plazo
// (o nunca se hizo y el proyecto más antiguo ya tiene ese tiempo) y no está pospuesto.
// Devuelve null (no avisar) o { dias } (dias: null si nunca se hizo copia)
export function aviso(proyectos, { ultima, plazo, pospuesta }, ahora = Date.now()) {
  if (!proyectos.length) return null
  if (pospuesta && ahora < pospuesta) return null
  const cambio = Math.max(...proyectos.map(p => p.modificado ?? 0))
  if (ultima && cambio <= ultima) return null
  const desde = ultima ?? Math.min(...proyectos.map(p => p.creado ?? p.modificado ?? ahora))
  if (ahora - desde < plazo * DIA) return null
  return { dias: ultima ? Math.floor((ahora - ultima) / DIA) : null }
}
