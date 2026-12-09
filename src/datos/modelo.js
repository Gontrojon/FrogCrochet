export const VERSION = 1

const nuevoId = () => crypto.randomUUID()

// El tipo de una pieza, para mostrar su nombre
export const tipoDe = pz => TIPOS_PIEZA.find(t => t.inicio === pz.inicio && !!t.plano === !!pz.plano && (pz.inicio !== 'AM' || pz.plano || t.cierre === pz.cierre))

export const TIPOS_PIEZA = [
  { inicio: 'AM', cierre: 'espiral', nombre: 'Anillo mágico en espiral' },
  { inicio: 'AM', cierre: 'cerrada', nombre: 'Anillo mágico con vueltas cerradas' },
  // Círculo plano: anillo mágico en vueltas cerradas que en 3D se dibuja siempre plano (posavasos, ojos, suelas…)
  { inicio: 'AM', cierre: 'cerrada', plano: true, nombre: 'Círculo plano (vueltas cerradas)' },
  { inicio: 'ovalo', cierre: 'espiral', nombre: 'Óvalo con cadeneta' },
  { inicio: 'plana', cierre: 'espiral', nombre: 'Plana de ida y vuelta' },
]

export function nuevoProyecto(nombre = 'Amigurumi nuevo') {
  const ahora = Date.now()
  return { id: nuevoId(), nombre, ganchillo: '', lanas: [], piezas: [], notas: [], creado: ahora, modificado: ahora }
}

export function nuevaPieza(inicio = 'AM', cierre = 'espiral', plano = false) {
  const base = inicio === 'AM' ? { p: 'pb', n: 6 } : { p: 'cad', n: 7 }
  return { id: nuevoId(), nombre: 'Pieza nueva', cantidad: 1, inicio, cierre, ...(plano && { plano: true }), lana: null, vueltas: [nuevaVuelta([base])] }
}

// repetir: 'no' (una vez), 'fin' (hasta acabar la vuelta) o un número de veces; copias: vueltas iguales seguidas
export function nuevaVuelta(elementos = [], repetir = 'no') {
  return { id: nuevoId(), elementos, repetir, copias: 1, subida: 1 }
}

export const nuevaNota = (nota = '') => ({ id: nuevoId(), nota })

export const nuevaLana = () => ({ id: nuevoId(), nombre: 'Lana', color: '#6aa84f' })

export const nuevaNotaProyecto = texto => ({ id: nuevoId(), fecha: new Date().toLocaleDateString('sv'), texto, fotos: [] })

// Ids nuevos en todo el proyecto (al duplicar o importar), manteniendo qué lana usa cada punto y dónde va cada pieza en el montaje.
export function renovarIds(p) {
  const mapa = new Map(p.lanas.map(l => [l.id, nuevoId()]))
  const piezas = new Map(p.piezas.map(pz => [pz.id, nuevoId()]))
  const lana = id => mapa.get(id) ?? null
  const conLana = ({ lana: l, ...e }) => (l && lana(l) ? { ...e, lana: lana(l) } : e)
  return {
    ...p,
    id: nuevoId(),
    lanas: p.lanas.map(l => ({ ...l, id: mapa.get(l.id) })),
    piezas: p.piezas.map(pz => ({
      ...pz,
      id: piezas.get(pz.id),
      lana: pz.lana && lana(pz.lana),
      vueltas: pz.vueltas.map(v => 'nota' in v
        ? { ...v, id: nuevoId() }
        : { ...v, id: nuevoId(), elementos: v.elementos.map(e => (e.grupo ? { ...e, grupo: e.grupo.map(conLana) } : conLana(e))) }),
    })),
    notas: p.notas.map(n => ({ ...n, id: nuevoId() })),
    montaje: (p.montaje ?? []).filter(m => piezas.has(m.pieza)).map(m => ({ ...m, pieza: piezas.get(m.pieza) })),
  }
}
