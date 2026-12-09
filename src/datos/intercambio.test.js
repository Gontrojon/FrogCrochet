import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exportar, importar } from './intercambio.js'
import { nuevoProyecto, nuevaPieza } from './modelo.js'

function ejemplo() {
  const p = nuevoProyecto('Rana Pepa')
  p.lanas.push({ id: 'l1', nombre: 'Verde', color: '#5a9e4b' })
  const pz = nuevaPieza('AM', 'cerrada')
  pz.lana = 'l1'
  pz.aplastada = true
  pz.vueltas[0].elementos[0].lana = 'l1'
  pz.vueltas.push({ id: 'g', elementos: [{ grupo: [{ p: 'pb', n: 1, lana: 'l1' }, { p: 'aum', n: 1 }], veces: 6 }], repetir: 'no', copias: 1, subida: 3, subidaCuenta: true })
  pz.vueltas.push({ id: 'n', nota: 'Rellenar' })
  p.piezas.push(pz)
  p.montaje = [{ pieza: pz.id, copia: 0, pos: [1, 2.5, -3], rot: [0, 90, 15], curva: 120, doblez: -30 }, { pieza: 'borrada', copia: 0, pos: [0, 0, 0], rot: [0, 0, 0] }]
  p.notas.push({ id: 'x', fecha: '2026-12-05', texto: 'Hola', fotos: ['data:image/jpeg;base64,AAAA'], materiales: true })
  return p
}

test('exportar e importar conserva el proyecto con ids nuevos y las lanas enlazadas', () => {
  const p = ejemplo()
  const [q] = importar(exportar([p]))
  assert.notEqual(q.id, p.id)
  assert.equal(q.nombre, 'Rana Pepa')
  assert.notEqual(q.lanas[0].id, 'l1')
  assert.equal(q.piezas[0].lana, q.lanas[0].id)
  assert.equal(q.piezas[0].vueltas[0].elementos[0].lana, q.lanas[0].id)
  assert.equal(q.piezas[0].vueltas[1].elementos[0].grupo[0].lana, q.lanas[0].id)
  assert.equal(q.piezas[0].vueltas[1].elementos[0].veces, 6)
  assert.equal(q.piezas[0].vueltas[1].subidaCuenta, true)
  assert.equal(q.piezas[0].vueltas[2].nota, 'Rellenar')
  assert.equal(q.piezas[0].aplastada, true)
  // el montaje sigue a su pieza con el id nuevo; lo de piezas que ya no existen se descarta
  assert.deepEqual(q.montaje, [{ pieza: q.piezas[0].id, copia: 0, pos: [1, 2.5, -3], rot: [0, 90, 15], curva: 120, doblez: -30 }])
  assert.deepEqual(q.notas[0].fotos, p.notas[0].fotos)
  assert.equal(q.notas[0].materiales, true)
})

test('rechaza archivos dañados, ajenos, de versión nueva o con datos peligrosos', () => {
  const con = cambio => { const d = JSON.parse(exportar([ejemplo()])); cambio(d); return JSON.stringify(d) }
  assert.throws(() => importar('{'), /JSON/)
  assert.throws(() => importar('{"formato":"otro"}'), /no es de FrogCrochet/)
  assert.throws(() => importar(con(d => { d.version = 99 })), /más nueva/)
  assert.throws(() => importar(con(d => { d.proyectos[0].piezas[0].vueltas[0].elementos[0].p = 'constructor' })), /Punto desconocido/)
  assert.throws(() => importar(con(d => { d.proyectos[0].notas[0].fotos[0] = 'javascript:alert(1)' })), /foto/)
  assert.throws(() => importar(con(d => { d.proyectos[0].lanas[0].color = 'red;x' })), /color/)
  assert.throws(() => importar(con(d => { delete d.proyectos[0].piezas })), /incompleto/)
  assert.throws(() => importar(con(d => { d.proyectos[0].montaje[0].pos = [1, 'x', 2] })), /montaje/)
  assert.throws(() => importar(con(d => { d.proyectos[0].montaje[0].rot = [0, 0, 1e9] })), /montaje/)
  assert.throws(() => importar(con(d => { d.proyectos[0].montaje[0].curva = 'mucho' })), /montaje/)
  assert.doesNotThrow(() => importar(con(d => { delete d.proyectos[0].montaje })))
  assert.throws(() => importar(con(d => { d.proyectos[0].piezas[0].vueltas[1].elementos[0].grupo[0] = { grupo: [], veces: 2 } })), /Punto desconocido/)
})

test('no copia campos desconocidos', () => {
  const [q] = importar(JSON.stringify({ ...JSON.parse(exportar([{ ...ejemplo(), extra: '<script>' }])) }))
  assert.equal('extra' in q, false)
})
