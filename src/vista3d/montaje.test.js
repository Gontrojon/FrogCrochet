import { test } from 'node:test'
import assert from 'node:assert/strict'
import { colocaciones, claveDe } from './montaje.js'

const pieza = (id, cantidad, n) => ({ id, nombre: id, cantidad, inicio: 'AM', cierre: 'espiral', lana: null, vueltas: [{ id: id + 'v', elementos: [{ p: 'pb', n }], repetir: 'no', copias: 1, subida: 1 }] })

test('Montaje: cada copia por su lado, en fila sin chocar, y las guardadas en su sitio', () => {
  const proyecto = { lanas: [], piezas: [pieza('cuerpo', 1, 12), pieza('ala', 2, 6)], montaje: [{ pieza: 'cuerpo', copia: 0, pos: [0, 5, 0], rot: [0, 90, 0] }] }
  const c = colocaciones(proyecto)
  assert.deepEqual(c.map(x => x.nombre), ['cuerpo', 'ala (1.ª)', 'ala (2.ª)'])
  assert.deepEqual(c[0].pos, [0, 5, 0])
  assert.deepEqual(c[0].rot, [0, 90, 0])
  const [a, b] = c.slice(1)
  assert.equal(a.clave, claveDe('ala', 0))
  assert.ok(b.pos[0] - a.pos[0] > 2, 'separadas')
  const otra = colocaciones({ ...proyecto, montaje: [...proyecto.montaje, { pieza: 'ala', copia: 0, pos: [9, 9, 9], rot: [0, 0, 0] }] })
  assert.deepEqual(otra[2].pos, b.pos)
  // colocar una no mueve a las demás
})
