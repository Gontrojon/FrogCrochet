import test from 'node:test'
import assert from 'node:assert/strict'
import { aviso } from './copia.js'

const DIA = 864e5
const hoy = 100 * DIA
const p = (creado, modificado) => ({ creado, modificado })

test('aviso de copia: plazo, cambios, nunca hecha y pospuesto', () => {
  const datos = { ultima: hoy - 40 * DIA, plazo: 30, pospuesta: null }
  // hay cambios después de la copia y pasaron 40 días
  assert.deepEqual(aviso([p(0, hoy - 2 * DIA)], datos, hoy), { dias: 40 })
  // sin cambios desde la copia: no molesta
  assert.equal(aviso([p(0, hoy - 41 * DIA)], datos, hoy), null)
  // aún dentro del plazo
  assert.equal(aviso([p(0, hoy)], { ...datos, ultima: hoy - 10 * DIA }, hoy), null)
  // plazo de 7 días
  assert.deepEqual(aviso([p(0, hoy)], { ...datos, ultima: hoy - 10 * DIA, plazo: 7 }, hoy), { dias: 10 })
  // nunca hecha: cuenta desde el proyecto más antiguo
  assert.deepEqual(aviso([p(hoy - 31 * DIA, hoy)], { ultima: null, plazo: 30, pospuesta: null }, hoy), { dias: null })
  assert.equal(aviso([p(hoy - 5 * DIA, hoy)], { ultima: null, plazo: 30, pospuesta: null }, hoy), null)
  // pospuesto: hasta esa fecha no avisa
  assert.equal(aviso([p(0, hoy)], { ...datos, pospuesta: hoy + DIA }, hoy), null)
  // sin proyectos, nada
  assert.equal(aviso([], datos, hoy), null)
})
