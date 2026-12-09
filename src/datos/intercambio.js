import { PUNTOS, HEBRAS } from '../patron/puntos.js'
import { VERSION, renovarIds } from './modelo.js'

export function exportar(proyectos) {
  return JSON.stringify({ formato: 'frogcrochet', version: VERSION, exportado: new Date().toISOString(), proyectos }, null, 1)
}

const mal = mensaje => { throw new Error(mensaje) }
const texto = (v, max) => (typeof v === 'string' && v.length <= max ? v : mal('El archivo tiene datos no válidos.'))
const entero = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : mal('El archivo tiene números no válidos.'))
const lista = v => (Array.isArray(v) ? v : mal('El archivo está incompleto.'))
// Tres números (posición o giro del montaje)
const tres = (v, max) => (Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n) && Math.abs(n) <= max) ? [...v] : mal('El montaje tiene datos no válidos.'))
const angulo = v => (Number.isFinite(v) && Math.abs(v) <= 360 ? v : mal('El montaje tiene datos no válidos.'))
const uno = (v, opciones) => (opciones.includes(v) ? v : mal('El archivo tiene datos no válidos.'))

// El archivo viene de fuera: se reconstruye campo a campo, sin copiar nada que no se haya comprobado.
export function importar(contenido) {
  let d
  try { d = JSON.parse(contenido) } catch { mal('El archivo no es un JSON válido.') }
  if (d?.formato !== 'frogcrochet') mal('Este archivo no es de FrogCrochet.')
  if (!Number.isInteger(d.version) || d.version < 1) mal('El archivo no indica una versión válida.')
  if (d.version > VERSION) mal('El archivo es de una versión más nueva de FrogCrochet: recarga la web y vuelve a probar.')
  return lista(d.proyectos).map(p => renovarIds(limpiarProyecto(p ?? {})))
}

function limpiarProyecto(p) {
  return {
    id: texto(p.id, 100),
    nombre: texto(p.nombre, 200),
    ganchillo: texto(p.ganchillo ?? '', 50),
    lanas: lista(p.lanas).map(l => ({
      id: texto(l.id, 100),
      nombre: texto(l.nombre, 100),
      color: /^#[0-9a-f]{6}$/i.test(l.color) ? l.color : mal('Hay un color de lana no válido.'),
    })),
    piezas: lista(p.piezas).map(limpiarPieza),
    notas: lista(p.notas).map(n => ({
      id: texto(n.id, 100),
      fecha: texto(n.fecha, 40),
      texto: texto(n.texto, 20000),
      fotos: lista(n.fotos).map(f => (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f) ? f : mal('Hay una foto no válida.'))),
      ...(n.materiales === true && { materiales: true }),
    })),
    // Los archivos de antes del montaje no lo traen
    montaje: (p.montaje == null ? [] : lista(p.montaje)).map(m => ({
      pieza: texto(m?.pieza, 100),
      copia: entero(m.copia, 0, 98),
      pos: tres(m.pos, 1000),
      rot: tres(m.rot, 360),
      ...(m.curva != null && { curva: angulo(m.curva) }),
      ...(m.doblez != null && { doblez: angulo(m.doblez) }),
    })),
    creado: entero(p.creado, 0, Number.MAX_SAFE_INTEGER),
    modificado: Date.now(),
  }
}

// Un punto suelto; las repeticiones no se anidan, así que aquí no se aceptan grupos
const limpiarPunto = e => ({
  p: Object.hasOwn(PUNTOS, e?.p) ? e.p : mal(`Punto desconocido: «${String(e?.p).slice(0, 20)}».`),
  n: entero(e.n, 1, 999),
  ...(e.hebra != null && { hebra: uno(e.hebra, Object.keys(HEBRAS)) }),
  ...(e.lana != null && { lana: texto(e.lana, 100) }),
  ...(e.mismo === true && { mismo: true }),
  ...(e.hueco === true && { hueco: true }),
})

function limpiarPieza(pz) {
  return {
    id: texto(pz.id, 100),
    nombre: texto(pz.nombre, 200),
    cantidad: entero(pz.cantidad, 1, 99),
    inicio: uno(pz.inicio, ['AM', 'ovalo', 'plana']),
    cierre: uno(pz.cierre, ['espiral', 'cerrada']),
    lana: pz.lana == null ? null : texto(pz.lana, 100),
    ...(pz.aplastada === true && { aplastada: true }),
    ...(pz.plano === true && pz.inicio === 'AM' && { plano: true }),
    vueltas: lista(pz.vueltas).map(v => (typeof v?.nota === 'string'
      ? { id: texto(v.id, 100), nota: texto(v.nota, 2000) }
      : {
          id: texto(v.id, 100),
          elementos: lista(v.elementos).map(e => (e?.grupo
            ? { grupo: lista(e.grupo).map(limpiarPunto), veces: entero(e.veces, 1, 999) }
            : limpiarPunto(e))),
          repetir: v.repetir === 'no' || v.repetir === 'fin' ? v.repetir : entero(v.repetir, 1, 999),
          copias: entero(v.copias, 1, 999),
          subida: entero(v.subida, 0, 9),
          ...(v.subidaCuenta === true && { subidaCuenta: true }),
        })),
  }
}
