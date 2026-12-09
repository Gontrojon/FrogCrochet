import test from 'node:test'
import assert from 'node:assert/strict'
import { editar, dudas } from './editar.js'
import { analizar } from './vueltas.js'

let n = 0
const id = () => 'n' + n++
const V = (elementos, repetir = 'no', extra = {}) => ({ id: id(), elementos, repetir, copias: 1, subida: 0, ...extra })
const e = (p, k = 1, x = {}) => ({ p, n: k, ...x })
const texto = (pz, i) => analizar(pz)[i].texto

const circulo = () => ({ inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('aum')], 'fin'), V([e('pb'), e('aum')], 'fin')] })

test('dudas: solo pregunta si el punto se repite o la vuelta tiene iguales', () => {
  const pz = circulo()
  assert.deepEqual(dudas(pz.vueltas[0], 1, 2), { repeticion: false, copias: false })
  assert.deepEqual(dudas(pz.vueltas[2], 6, 0), { repeticion: true, copias: false })
  pz.vueltas[2].copias = 3
  assert.equal(dudas(pz.vueltas[2], 6, 0).copias, true)
})

test('cambiar en todas las repeticiones o solo uno', () => {
  const pz = circulo()
  const v3 = pz.vueltas[2]
  // unidad 0 = el pb de la primera repetición
  const todas = editar(pz, { id: v3.id, copia: 0, unidad: 0 }, 6, { tipo: 'cambiar', p: 'pa' }, { todas: true }, id)
  assert.equal(texto(todas, 2), 'V3: (1 pa, 1 aum) x6 (18)')
  const uno = editar(pz, { id: v3.id, copia: 0, unidad: 2 }, 6, { tipo: 'cambiar', p: 'pa' }, { todas: false }, id)
  assert.equal(texto(uno, 2), 'V3: 1 pb, 1 aum, 1 pa, (1 aum, 1 pb) x4, 1 aum (18)')
  assert.deepEqual(analizar(uno)[2].avisos, [])
})

test('quitar, añadir detrás, hebra, color y hueco', () => {
  const pz = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pb', 6)])] }
  const v2 = pz.vueltas[1]
  const ref = u => ({ id: v2.id, copia: 0, unidad: u })
  // «6 pb» es una sola repetición: cambiar el 3.º lo separa
  assert.equal(texto(editar(pz, ref(2), 1, { tipo: 'hebra', valor: 'trasera' }), 1), 'V2: 2 pb, 1 pb (h. trasera), 3 pb (6)')
  assert.equal(texto(editar(pz, ref(5), 1, { tipo: 'anadir', p: 'cad' }), 1), 'V2: 6 pb, 1 cd (7)')
  assert.equal(analizar(editar(pz, ref(0), 1, { tipo: 'quitar' }))[1].total, 5)
  const lanas = [{ id: 'r', nombre: 'rosa' }]
  assert.equal(analizar(editar(pz, ref(1), 1, { tipo: 'lana', valor: 'r' }), lanas)[1].texto, 'V2: 1 pb, 1 pb rosa, 4 pb (6)')
  // un abanico se quita de uno en uno
  const fan = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pa', 3, { mismo: true }), e('pb', 5)])] }
  assert.equal(texto(editar(fan, { id: fan.vueltas[1].id, copia: 0, unidad: 0 }, 1, { tipo: 'quitar' }), 1), 'V2: 2 pa en el mismo punto, 5 pb (7)')
})

test('solo una de las vueltas iguales: se separa y las demás quedan como estaban', () => {
  const pz = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pb', 6)], 'no', { copias: 4 })] }
  const v = pz.vueltas[1]
  // copia 1 = la V3 de V2-V5
  const r = editar(pz, { id: v.id, copia: 1, unidad: 0 }, 1, { tipo: 'cambiar', p: 'pa' }, { todasVueltas: false }, id)
  assert.deepEqual(analizar(r).map(f => f.texto), ['V1: AM 6 pb (6)', 'V2: 6 pb (6)', 'V3: 1 pa, 5 pb (6)', 'V4-V5: 6 pb (6)'])
  assert.equal(r.vueltas[2].id, v.id) // la editada conserva su id
})

test('la V: uno más en el mismo punto, desde el menú y al tejer', async () => {
  const { mismoAlFinal } = await import('./editar.js')
  const pz = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pa', 6)]), V([e('pa', 6)])] }
  const ref = { id: pz.vueltas[1].id, copia: 0, unidad: 1 }
  const una = editar(pz, ref, 1, { tipo: 'mismoMas' })
  assert.equal(texto(una, 1), 'V2: 1 pa, 2 pa en el mismo punto, 4 pa (7)')
  assert.equal(texto(editar(una, ref, 1, { tipo: 'mismoMas' }), 1), 'V2: 1 pa, 3 pa en el mismo punto, 4 pa (8)')
  const v = { elementos: [e('pa', 3)] }
  mismoAlFinal(v)
  assert.deepEqual(v.elementos, [e('pa', 2), e('pa', 2, { mismo: true })])
  mismoAlFinal(v)
  assert.deepEqual(v.elementos, [e('pa', 2), e('pa', 3, { mismo: true })])
})
