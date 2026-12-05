import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analizar } from '../patron/vueltas.js'
import { perfil, malla } from './geometria.js'

let n = 0
const V = (elementos, repetir = 'no', copias = 1) => ({ id: String(n++), elementos, repetir, copias, subida: 1 })
const e = (p, num = 1, extra = {}) => ({ p, n: num, ...extra })

// Bolita: 6, 12, 18, 24, 4 rectas, 18, 12, 6
const bolita = {
  inicio: 'AM', cierre: 'espiral', vueltas: [
    V([e('pb', 6)]), V([e('aum')], 'fin'), V([e('pb'), e('aum')], 'fin'), V([e('pb', 2), e('aum')], 'fin'),
    V([e('pb')], 'fin', 4), V([e('pb', 2), e('dism')], 'fin'), V([e('pb'), e('dism')], 'fin'), V([e('dism')], 'fin'),
  ],
}

test('Bolita: un anillo por vuelta (las copias cuentan), crece, sube y se cierra', () => {
  const { anillos } = perfil(bolita, analizar(bolita))
  assert.deepEqual(anillos.map(a => a.n), [0, 6, 12, 18, 24, 24, 24, 24, 24, 18, 12, 6])
  assert.ok(anillos.every((a, i) => i === 0 || a.y > anillos[i - 1].y), 'siempre sube')
  const ancho = Math.max(...anillos.map(a => a.r))
  assert.ok(ancho > 3 && ancho < 24 / (2 * Math.PI) + 0.01, `radio máximo ${ancho}`)
  assert.ok(anillos.at(-1).r < 1.5, 'acaba cerrada')
})

test('Malla: colores por punto y vuelta de cada triángulo', () => {
  const lanas = [{ id: 'b', color: '#ffffff' }, { id: 'r', color: '#ff0000' }]
  const rayas = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6, { lana: 'b' })]), V([e('pb', 3, { lana: 'b' }), e('pb', 3, { lana: 'r' })])] }
  const filas = analizar(rayas, lanas)
  const m = malla(rayas, filas, lanas, filas[1].id)
  assert.equal(m.caraVuelta.length, m.idx.length / 3)
  assert.deepEqual([...new Set(m.caraVuelta)], [filas[0].id, filas[1].id])
  assert.equal(m.lineas.length, 3) // 2 vueltas + la línea de abajo de la elegida
  assert.equal(m.pos.length, m.col.length)
  assert.ok(m.idx.every(i => i < m.pos.length / 3))
})

test('Óvalo y pieza plana', () => {
  const ovalo = { inicio: 'ovalo', cierre: 'espiral', vueltas: [V([e('cad', 7), e('pa', 6, { mismo: true }), e('pa', 5), e('pa', 6, { mismo: true }), e('pa', 5)])] }
  const p = perfil(ovalo, analizar(ovalo))
  assert.equal(p.recto, 6)
  assert.deepEqual(p.anillos.map(a => a.n), [0, 22])
  const plana = { inicio: 'plana', vueltas: [V([e('cad', 5)]), V([e('pb')], 'fin', 3)] }
  const f = perfil(plana, analizar(plana))
  assert.ok(f.plana)
  assert.deepEqual(f.anillos.map(a => a.n), [5, 5, 5, 5, 5])
  assert.ok(malla(plana, analizar(plana)).pos.every(Number.isFinite))
})
