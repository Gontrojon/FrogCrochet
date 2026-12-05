import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generar, silueta, aplicar, esEspecial } from './generador.js'
import { analizar } from './vueltas.js'

let n = 0
const V = (elementos, repetir = 'no', copias = 1, extra = {}) => ({ id: String(n++), elementos, repetir, copias, subida: 1, ...extra })
const e = (p, num = 1, extra = {}) => ({ p, n: num, ...extra })
// Comprueba una vuelta generada: de P a T sin avisos, y su texto
function probar(P, T, desplazar, texto) {
  const pieza = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', P)]), V(...Object.values(generar(P, T, desplazar)))] }
  const f = analizar(pieza)[1]
  assert.deepEqual([f.total, f.avisos], [T, []], `${P} → ${T}`)
  if (texto) assert.equal(f.texto, texto)
}

test('Generar: aumentos y disminuciones repartidos, alternando', () => {
  probar(6, 12, false, 'V2: 6 aum (12)')
  probar(12, 18, false, 'V2: (1 pb, 1 aum) x6 (18)')
  probar(18, 24, true, 'V2: 1 pb, 1 aum, (2 pb, 1 aum) x5, 1 pb (24)')
  probar(18, 24, false, 'V2: (2 pb, 1 aum) x6 (24)')
  probar(24, 24, false, 'V2: 24 pb (24)')
  probar(24, 18, false, 'V2: (2 pb, 1 dism) x6 (18)')
  probar(12, 6, true, 'V2: 6 dism (6)')
  // repartos desiguales
  for (const [P, T] of [[10, 14], [17, 22], [22, 17], [9, 5], [7, 14], [30, 31]]) for (const d of [false, true]) probar(P, T, d)
})

test('Silueta: límites al arrastrar y vuelta especial', () => {
  const pieza = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('aum')], 'fin'), V([e('pb')], 'fin', 3), V([e('pb'), e('dism')], 'fin')] }
  const { vueltas } = silueta(pieza)
  assert.deepEqual(vueltas.map(x => x.total), [6, 12, 12, 12, 12, 8])
  assert.deepEqual(vueltas.map(x => [x.min, x.max]), [[6, 15], [6, 12], [6, 24], [6, 24], [6, 16], [6, 24]])
  assert.ok(esEspecial(V([e('pb', 3, { lana: 'a' }), e('pb', 3, { lana: 'b' })])))
  assert.ok(esEspecial(V([e('pa', 6)])))
  assert.ok(!esEspecial(V([e('pb', 2, { lana: 'a' }), e('aum', 1, { lana: 'a' })])))
})

test('Aplicar: la vuelta arrastrada cambia, la siguiente se ajusta y las demás no se mueven', () => {
  let id = 0
  const pieza = { inicio: 'AM', cierre: 'cerrada', vueltas: [V([e('pb', 6)]), V([e('aum')], 'fin'), V([e('pb')], 'fin', 4), { id: 'nota', nota: 'Rellenar' }, V([e('dism')], 'fin')] }
  const { pieza: nueva, especiales } = aplicar(pieza, 4, 18, () => `nuevo${id++}`)
  assert.deepEqual(especiales, [])
  const f = analizar(nueva)
  assert.deepEqual(f.map(x => x.texto), [
    'V1: AM 6 pb → pd (6)',
    'V2: 1 cd → 6 aum → pd (12)',
    'V3: 1 cd → 12 pb → pd (12)',
    'V4: 1 cd → 1 pb, 1 aum → pd (18)'.replace('1 pb, 1 aum', '(1 pb, 1 aum) x6'),
    'V5: 1 cd → (1 pb, 1 dism) x6 → pd (12)',
    'V6: 1 cd → 12 pb → pd (12)',
    'Rellenar',
    'V7: 1 cd → 6 dism → pd (6)',
  ])
  assert.deepEqual(f.flatMap(x => x.avisos), [])
  // los ids de las vueltas que no se tocan se mantienen; las copias separadas llevan id nuevo
  assert.equal(nueva.vueltas[0].id, pieza.vueltas[0].id)
  assert.ok(nueva.vueltas.some(v => v.id === 'nuevo0'))
  // fuera de límites se queda en el límite; el óvalo no mueve su primera vuelta
  assert.equal(analizar(aplicar(pieza, 2, 99).pieza)[1].total, 12)
  const ovalo = { inicio: 'ovalo', cierre: 'espiral', vueltas: [V([e('cad', 7), e('pa', 6, { mismo: true }), e('pa', 5), e('pa', 6, { mismo: true }), e('pa', 5)])] }
  assert.equal(aplicar(ovalo, 1, 30).pieza, ovalo)
  // una vuelta de color o puntos especiales avisa
  const rayas = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pb', 3, { lana: 'a' }), e('pb', 3, { lana: 'b' })])] }
  assert.deepEqual(aplicar(rayas, 2, 12).especiales, [2])
  // con subida que cuenta como punto
  const plana = { inicio: 'AM', cierre: 'cerrada', vueltas: [V([e('pb', 6)]), V([e('pa', 11)], 'no', 1, { subida: 3, subidaCuenta: true })] }
  assert.equal(silueta(plana).vueltas[1].max, 11) // la subida ocupa uno de los 6
  const fp = analizar(aplicar(plana, 2, 11).pieza)
  assert.deepEqual([fp[1].total, fp[1].avisos], [11, []])
})
