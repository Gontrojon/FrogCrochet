import test from 'node:test'
import assert from 'node:assert/strict'
import { diagrama } from './diagrama.js'
import { analizar } from './vueltas.js'

let n = 0
const V = (elementos, repetir = 'no', extra = {}) => ({ id: 'v' + n++, elementos, repetir, copias: 1, subida: 1, ...extra })
const e = (p, k = 1, x = {}) => ({ p, n: k, ...x })
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const r = p => Math.hypot(p[0], p[1])

test('círculo en vueltas cerradas: un símbolo por punto, aumentos en V, subida y pd', () => {
  const pz = { inicio: 'AM', cierre: 'cerrada', vueltas: [V([e('pb', 6)]), V([e('aum')], 'fin'), V([e('pb'), e('aum')], 'fin')] }
  const d = diagrama(pz, analizar(pz))
  assert.equal(d.vueltas.length, 3)
  const [v1, v2, v3] = d.vueltas
  assert.equal(v1.simbolos.filter(s => s.p === 'pb').length, 6)
  assert.equal(v2.simbolos.filter(s => s.p === 'aum').length, 12)
  // cada aumento: dos símbolos que salen de la misma base
  const aum = v2.simbolos.filter(s => s.p === 'aum')
  assert.deepEqual(aum[0].a, aum[1].a)
  assert.notDeepEqual(aum[0].b, aum[1].b)
  // V2 y V3 con su cadeneta de subida y su pd de cierre
  assert.ok(v2.simbolos.some(s => s.p === 'subida') && v2.simbolos.some(s => s.p === 'pd' && s.cierre))
  // anillos hacia fuera, cada vuelta más lejos
  const radio = v => Math.max(...v.simbolos.filter(s => s.p !== 'pd' && s.p !== 'subida').map(s => r(s.b)))
  assert.ok(radio(v1) < radio(v2) && radio(v2) < radio(v3))
})

test('disminuciones: un símbolo con dos bases, y la vuelta sigue hacia fuera', () => {
  const pz = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('aum')], 'fin'), V([e('dism')], 'fin')] }
  const d = diagrama(pz, analizar(pz))
  const dism = d.vueltas[2].simbolos.filter(s => s.p === 'dism')
  assert.equal(dism.length, 6)
  assert.equal(dism[0].bases.length, 2)
  assert.ok(r(dism[0].b) > r(dism[0].bases[0]))
})

test('espiral: la vuelta empieza donde acabó la anterior (sin saltos)', () => {
  const pz = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pb', 6)]), V([e('pb', 6)])] }
  const d = diagrama(pz, analizar(pz))
  const fin = d.vueltas[1].simbolos.at(-1).b, ini = d.vueltas[2].simbolos[0].b
  const paso = dist(d.vueltas[1].simbolos[4].b, d.vueltas[1].simbolos[5].b)
  assert.ok(dist(fin, ini) < paso * 1.3, `${dist(fin, ini)} vs ${paso}`)
  assert.ok(!d.vueltas[1].simbolos.some(s => s.p === 'subida' || s.p === 'pd'))
})

test('plana: filas de ida y vuelta, se empieza por el último punto de la anterior', () => {
  const pz = { inicio: 'plana', cierre: 'espiral', vueltas: [V([e('cad', 5)]), V([e('pb')], 'fin'), V([e('pb')], 'fin')] }
  const d = diagrama(pz, analizar(pz))
  const [f1, f2, f3] = d.vueltas.map(v => v.simbolos.filter(s => s.p !== 'subida'))
  assert.equal(f1.length, 5)
  // la F2 empieza encima del último de la F1 (a la derecha) y va hacia la izquierda
  assert.deepEqual(f2[0].a, f1.at(-1).b)
  assert.ok(f2[0].b[0] > f2.at(-1).b[0])
  assert.ok(f3[0].b[0] < f3.at(-1).b[0])
  assert.ok(f3[0].b[1] > f2[0].b[1])
})

test('óvalo: la cadeneta en el centro y la vuelta alrededor', () => {
  const pz = { inicio: 'ovalo', cierre: 'espiral', vueltas: [V([e('cad', 6), e('pb', 4), e('pb', 3, { mismo: true }), e('pb', 3), e('aum')])] }
  const d = diagrama(pz, analizar(pz))
  assert.equal(d.centro.tipo, 'cadena')
  assert.equal(d.centro.n, 6)
  assert.equal(d.vueltas[0].simbolos.length, 4 + 3 + 3 + 2)
  // los 3 «en el mismo punto» comparten base
  const mismo = d.vueltas[0].simbolos.slice(4, 7)
  assert.ok(mismo.every(s => s.a && dist(s.a, mismo[0].a) < 1e-9))
})

test('las vueltas no se tuercen: cada aumento queda encima de su base', () => {
  const vs = [V([e('pa', 12)])]
  for (let k = 1; k <= 4; k++) vs.push(V([e('pa', k - 1), e('pa', 2, { mismo: true })].filter(x => x.n), 'fin'))
  const pz = { inicio: 'AM', cierre: 'espiral', vueltas: vs }
  const d = diagrama(pz, analizar(pz))
  const ang = p => Math.atan2(p[1], p[0])
  // en la última vuelta, ningún punto se aparta de su base más de medio hueco de la vuelta
  const ult = d.vueltas.at(-1).simbolos
  const hueco = Math.PI * 2 / ult.length
  for (const s of ult) {
    let dif = Math.abs(ang(s.b) - ang(s.a))
    dif = Math.min(dif, Math.PI * 2 - dif)
    assert.ok(dif < hueco * 1.5, `${dif} vs ${hueco}`)
  }
})

test('huecos: lo que va en el hueco sale encima de su cadeneta; saltar no dibuja nada', () => {
  const pz = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pa'), e('cad')], 'fin'), V([e('pa'), e('pa', 3, { hueco: true })], 'fin'), V([e('pa', 4), e('saltar')], 'fin')] }
  const d = diagrama(pz, analizar(pz))
  const cads = d.vueltas[1].simbolos.filter(s => s.p === 'cad')
  const enHueco = d.vueltas[2].simbolos.filter(s => s.a && cads.some(c => dist(c.b, s.a) < 1e-9))
  assert.equal(enHueco.length, 18) // 6 huecos × 3 pa, todos con su base en una cadeneta
  assert.ok(!d.vueltas[3].simbolos.some(s => s.p === 'saltar'))
})

test('el pd del cierre queda a la misma distancia de la subida en todas las vueltas', () => {
  const vs = [V([e('pa', 12)])]
  for (let k = 1; k <= 8; k++) vs.push(V([e('pa', k), e('pa', 2, { mismo: true })], 'fin', { subida: 3 }))
  const pz = { inicio: 'AM', cierre: 'cerrada', vueltas: vs }
  const d = diagrama(pz, analizar(pz))
  const dists = d.vueltas.slice(1).map(v => dist(v.simbolos.find(s => s.p === 'pd').b, v.simbolos.find(s => s.p === 'subida').b))
  assert.ok(Math.max(...dists) - Math.min(...dists) < 0.15, dists.join(', '))
})
