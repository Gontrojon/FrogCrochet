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

test('Punta redondeada: curva del centro a la V1, sin líneas de más', () => {
  const ala = { inicio: 'AM', cierre: 'cerrada', vueltas: [V([e('pb', 4)]), V([e('pb'), e('aum')], 'fin')] }
  const filas = analizar(ala)
  const pico = perfil(ala, filas).anillos
  const curva = perfil(ala, filas, { redondear: true }).anillos
  assert.equal(curva.length, pico.length + 5)
  assert.ok(curva.every((a, i) => i === 0 || (a.y >= curva[i - 1].y && a.r >= curva[i - 1].r)))
  // cerca del centro es más ancha que el pico (más redonda)
  assert.ok(curva[1].r / curva[1].y > pico[1].r / pico[1].y)
  assert.equal(malla(ala, filas, [], null, { redondear: true }).lineas.length, 2)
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

test('Pieza sin relleno: aplastada (más ancha y casi sin grosor)', () => {
  const filas = analizar(bolita)
  const ancho = m => { const xs = m.pos.filter((_, i) => i % 3 === 0), zs = m.pos.filter((_, i) => i % 3 === 2); return [Math.max(...xs), Math.max(...zs)] }
  const [x1, z1] = ancho(malla(bolita, filas))
  const [x2, z2] = ancho(malla({ ...bolita, aplastada: true }, filas))
  assert.ok(x2 > x1 * 1.4 && z2 < z1 * 0.25)
})
test('F7: bultos de piña y popcorn hacia fuera, rayas de hebra y planas en escalera que se doblan', () => {
  const lanas = [{ id: 'v', color: '#00ff00' }]
  const pieza = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('aum')], 'fin'), V([e('pb', 12)]), V([e('pb', 12)]), V([e('pb'), e('popcorn', 1, { lana: 'v' })], 'fin'), V([e('pb', 12, { hebra: 'trasera' })]), V([e('pb', 12)])] }
  const filas = analizar(pieza, lanas)
  const m = malla(pieza, filas, lanas)
  assert.equal(m.bultos.length, 6)
  assert.deepEqual(m.bultos[0].color, [0, 1, 0])
  // hacia fuera: el bulto está más lejos del eje que la tela de su vuelta
  const radio = p => Math.hypot(p[0], p[2])
  const { anillos } = perfil(pieza, filas)
  assert.ok(m.bultos.every(b => radio(b.pos) > (anillos[4].r + anillos[5].r) / 2 + 0.2))
  // hebra trasera en toda la vuelta: una raya por fuera, sobre el borde de la vuelta anterior
  assert.equal(m.rayas.length, 1)
  assert.ok(radio(m.rayas[0].puntos[0]) > anillos[5].r)

  const plana = { inicio: 'plana', vueltas: [V([e('cad', 10)]), V([e('pb')], 'fin'), V([e('pb'), e('dism')], 'fin')] }
  const fp = analizar(plana)
  const recta = malla(plana, fp)
  const xs = (mm, desde, hasta) => mm.pos.filter((_, i) => i % 3 === 0).slice(desde, hasta)
  // la última fila (más estrecha) no es un trapecio: sus 2 bordes miden lo mismo
  const ultima = recta.pos.length / 3 - (2 * 49)
  const bordes = xs(recta, ultima, ultima + 2)
  assert.equal(bordes[0], bordes[1])
  // curvada 180°: la tela deja de estar en un plano
  const curvada = malla(plana, fp, [], null, { curva: 180 })
  assert.ok(curvada.pos.filter((_, i) => i % 3 === 2).some(z => Math.abs(z) > 1))
  assert.ok(curvada.pos.every(Number.isFinite))
})
test('círculo: plano con sus aumentos, ondas si crece de más y «Círculo plano» siempre plano', () => {
  // vueltas de n a n + aum puntos (los aumentos juntos; para la forma da igual)
  const circulo = (aum, plano) => {
    const vs = [V([e('pb', 6)])]
    let n = 6
    for (let k = 0; k < 7; k++) { const d = Math.min(aum, n); vs.push(V([e('aum', d), ...(n > d ? [e('pb', n - d)] : [])])); n += d }
    return { inicio: 'AM', cierre: 'cerrada', ...(plano && { plano: true }), vueltas: vs }
  }
  // 6 aumentos por vuelta (como el patrón de círculo): sale plano, sin ondas
  const seis = circulo(6)
  const a6 = perfil(seis, analizar(seis)).anillos
  assert.ok(Math.max(...a6.map(a => a.y)) < 0.5, 'plano')
  assert.ok(a6.every(a => !a.onda || a.onda.A < 0.2))
  // 12 aumentos por vuelta en pb: crece de más → ondas en el borde
  const doce = circulo(12)
  const a12 = perfil(doce, analizar(doce)).anillos
  assert.ok(a12.at(-1).onda?.A > 1, 'ondas')
  // Círculo plano: todo a la misma altura aunque crezca poco
  const pocos = circulo(3, true)
  const m = malla(pocos, analizar(pocos))
  assert.ok(m.pos.filter((_, i) => i % 3 === 1).every(y => y === 0))
})