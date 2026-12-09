import test from 'node:test'
import assert from 'node:assert/strict'
import { leerPatron } from './texto.js'
import { analizar } from './vueltas.js'

const totales = pz => analizar({ ...pz, vueltas: pz.vueltas.map((v, i) => ({ id: String(i), copias: 1, subida: 1, ...v })) })
  .filter(f => !('nota' in f)).map(f => f.puntos ?? f.total)

const FOQUITA = `Patrón de crochet Little Seaf
Cuerpo
V1: 6 pb en un anillo mágico (6)
V2: 6 aum (12)
V3: 1 pb 1 aum (18)
V4: 2 pb 1 aum (24)
V5-V7: 24 pb (24)
V9-V11: 24 pb (24)
V12: 4 pb 1 dism (20)
Colocar ojos de seguridad entre las vueltas 6 y 7
Rellenar el cuerpo
V18: 1 pb 1 dism (6)
Rematar
Aletas (hacer 2)
V1: 4 pb en el anillo mágico (4)
V2-V3: 4 pb (4)
Rematar`

test('foquita: piezas, cantidades, repetición implícita y notas', () => {
  const r = leerPatron(FOQUITA)
  assert.deepEqual(r.fuera, ['Patrón de crochet Little Seaf'])
  assert.deepEqual(r.piezas.map(p => [p.nombre, p.cantidad, p.inicio, p.cierre]), [['Cuerpo', 1, 'AM', 'espiral'], ['Aletas', 2, 'AM', 'espiral']])
  const c = r.piezas[0]
  assert.deepEqual(c.vueltas[0], { elementos: [{ p: 'pb', n: 6 }], repetir: 'no', copias: 1, subida: 1 })
  assert.equal(c.vueltas[2].repetir, 'fin')
  assert.equal(c.vueltas[4].copias, 3)
  assert.ok(c.vueltas.some(v => v.nota === 'Rellenar el cuerpo'))
  // una instrucción con números («entre las vueltas 6 y 7») no se marca
  assert.equal(c.lineas.find(l => l.texto.startsWith('Colocar')).revisar, false)
  // una línea con números que no es una instrucción clara se marca
  assert.ok(leerPatron('V1: 6 pb (6)\n6 bolitas de colores').piezas[0].lineas.at(-1).revisar)
})

test('formato «3- (1mp, 1 aumento)x 6 (18)»: mp pregunta, rangos con solo total', () => {
  const t = `1- 6mp en un anillo mágico
2- 6 aumentos (12)
3- (1mp, 1 aumento)x 6 (18)
9 a 21- (18)
27- (1mp, 1 dism)x6 (12)`
  const r = leerPatron(t)
  assert.equal(r.hayMp, true)
  const pz = leerPatron(t, { mp: 'pb' }).piezas[0]
  assert.deepEqual(pz.vueltas[2].elementos, [{ grupo: [{ p: 'pb', n: 1 }, { p: 'aum', n: 1 }], veces: 6 }])
  assert.equal(pz.vueltas[3].copias, 13)
  assert.deepEqual(totales(pz), [6, 12, 18, 18, 12])
  assert.equal(leerPatron(t, { mp: 'mpa' }).piezas[0].vueltas[0].elementos[0].p, 'mpa')
})

test('frases enteras: «2 puntos bajos y 1 disminución, repitiendo 6 veces», «6 disminuciones directas»', () => {
  const t = `Vuelta 1: Hacer un anillo mágico y colocar 6 puntos bajos dentro de él.
Vuelta 2: 6 aumentos = 12 puntos
Vuelta 3: 1 punto bajo y 1 aumento, repitiendo 6 veces = 18 puntos
Vueltas 5 a 8: 1 punto bajo en cada punto de la base = 18 puntos
Vuelta 9: 1 punto bajo y 1 disminución, repitiendo 6 veces = 12 puntos
Vuelta 11: 6 disminuciones directas para cerrar el trabajo.`
  const pz = leerPatron(t).piezas[0]
  assert.deepEqual(pz.lineas.filter(l => l.revisar).map(l => l.texto), [])
  assert.deepEqual(totales(pz), [6, 12, 18, 18, 12, 6])
  assert.equal(pz.vueltas[3].copias, 4)
})

test('inglés: MR, sc, inc, dec, [..] x6, around', () => {
  const t = `Head
Rnd 1: 6 sc in MR (6)
Rnd 2: inc x6 (12)
Rnd 3: [sc, inc] x6 (18)
Rnd 4-6: sc around (18)
Rnd 7: (sc, dec) x6 (12)
Stuff the head.
Rnd 8: dec x6 (6)
Fasten off.`
  const r = leerPatron(t)
  assert.equal(r.piezas.length, 1)
  const pz = r.piezas[0]
  assert.equal(pz.nombre, 'Head')
  assert.deepEqual(totales(pz), [6, 12, 18, 18, 12, 6])
  assert.deepEqual(pz.vueltas.filter(v => 'nota' in v).map(v => v.nota), ['Stuff the head.', 'Fasten off.'])
})

test('vueltas cerradas: subida y pd de cierre', () => {
  const t = `V1: AM 6 pb, pd (6)
V2: 1 cd, 6 aum, pd al primer punto (12)
V3: 1 cd, (1 pb, 1 aum) x6, pd (18)`
  const pz = leerPatron(t).piezas[0]
  assert.equal(pz.cierre, 'cerrada')
  assert.equal(pz.vueltas[1].subida, 1)
  assert.deepEqual(totales({ ...pz }), [6, 12, 18])
})

test('lo que no entiende queda marcado', () => {
  const pz = leerPatron('V1: 6 pb en AM (6)\nV2: 6 frobs raros (12)').piezas[0]
  const l = pz.lineas.at(-1)
  assert.ok(l.revisar)
  assert.match(l.avisos[0], /frobs/)
})

test('una instrucción antes de otra pieza no se toma por título', () => {
  const r = leerPatron('Cola\nhacer 2:\n10 pb en el anillo mágico. Coserlos juntos\nArm (make 2)\nRnd 1: 5 sc in magic ring (5)')
  assert.deepEqual(r.piezas.map(p => [p.nombre, p.cantidad]), [['Cola', 2], ['Arm', 2]])
  assert.equal(r.piezas[0].vueltas[1].nota, 'Coserlos juntos')
})
