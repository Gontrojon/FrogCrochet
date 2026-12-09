// Montaje: qué piezas salen (cada copia por su lado) y dónde está cada una.
// Las que aún no se han movido se ponen en fila, una al lado de otra, sin chocar.
import { analizar } from '../patron/vueltas.js'
import { malla } from './geometria.js'

export const claveDe = (pieza, copia) => `${pieza}:${copia}`

// Ancho y alto de la pieza en el 3D (para ponerlas en fila)
function medidas(pieza, lanas, opciones) {
  const { pos } = malla(pieza, analizar(pieza, lanas), lanas, null, opciones)
  if (!pos.length) return { ancho: 1, alto: 1 }
  const eje = k => { let a = Infinity, b = -Infinity; for (let i = k; i < pos.length; i += 3) { a = Math.min(a, pos[i]); b = Math.max(b, pos[i]) } return b - a }
  return { ancho: eje(0), alto: eje(1) }
}

export function colocaciones(proyecto, opciones = {}) {
  const guardadas = new Map((proyecto.montaje ?? []).map(m => [claveDe(m.pieza, m.copia), m]))
  const items = proyecto.piezas.flatMap(pz => Array.from({ length: pz.cantidad }, (_, copia) => ({
    clave: claveDe(pz.id, copia),
    pieza: pz,
    copia,
    nombre: pz.cantidad > 1 ? `${pz.nombre} (${copia + 1}.ª)` : pz.nombre,
    guardada: guardadas.get(claveDe(pz.id, copia)),
  })))
  // En fila, centradas, con un hueco entre piezas. La fila cuenta todas, así las que faltan por colocar no cambian de sitio
  const fila = items.map(x => ({ x, ...medidas(x.pieza, proyecto.lanas, opciones) }))
  const total = fila.reduce((s, m) => s + m.ancho + 2, -2)
  let cursor = -total / 2
  const inicial = new Map()
  for (const m of fila) {
    inicial.set(m.x.clave, [Math.round((cursor + m.ancho / 2) * 10) / 10, 0, 0])
    cursor += m.ancho + 2
  }
  return items.map(x => ({
    ...x,
    pos: x.guardada?.pos ?? inicial.get(x.clave),
    rot: x.guardada?.rot ?? [0, 0, 0],
    // solo piezas planas: enrollar de lado y doblar hacia delante/atrás (grados)
    curva: x.guardada?.curva ?? 0,
    doblez: x.guardada?.doblez ?? 0,
  }))
}
