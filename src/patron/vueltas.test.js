import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analizar, juntarIguales, pasos } from './vueltas.js'

let n = 0
const V = (elementos, repetir = 'no', copias = 1, subida = 1) => ({ id: String(n++), elementos, repetir, copias, subida })
const e = (p, num = 1, extra = {}) => ({ p, n: num, ...extra })

test('Navi, alas 2: vueltas cerradas con aumentos y disminuciones', () => {
  const pieza = {
    inicio: 'AM', cierre: 'cerrada', vueltas: [
      V([e('pb', 4)]), V([e('pb'), e('aum')], 'fin'), V([e('pb'), e('aum')], 'fin'), V([e('pb')], 'fin'),
      V([e('pb', 2), e('aum')], 'fin'), V([e('pb')], 'fin'), V([e('pb', 2), e('dism')], 'fin'),
      V([e('pb')], 'fin'), V([e('pb'), e('dism')], 'fin'),
    ],
  }
  const f = analizar(pieza)
  assert.deepEqual(f.map(x => x.total), [4, 6, 9, 9, 12, 12, 9, 9, 6])
  assert.deepEqual(f.flatMap(x => x.avisos), [])
  assert.equal(f[0].texto, 'V1: AM 4 pb → pd (4)')
  assert.equal(f[1].texto, 'V2: 1 cd → (1 pb, 1 aum) x2 → pd (6)')
})

test('Foquita: vueltas iguales seguidas, notas y el error del patrón original', () => {
  const pieza = {
    inicio: 'AM', cierre: 'espiral', vueltas: [
      V([e('pb', 6)]), V([e('aum')], 'fin'), V([e('pb'), e('aum')], 'fin'), V([e('pb', 2), e('aum')], 'fin'),
      V([e('pb')], 'fin', 3), { id: 'nota', nota: 'Rellenar' },
      V([e('pb', 4), e('dism')], 'fin'), V([e('pb', 3), e('dism')], 'fin'), V([e('pb', 2), e('dism')], 'fin'),
      V([e('pb'), e('dism')], 'fin'), V([e('dism', 6)]),
    ],
  }
  const f = analizar(pieza)
  assert.equal(f[0].texto, 'V1: AM 6 pb (6)')
  assert.equal(f[1].texto, 'V2: 6 aum (12)')
  assert.equal(f[2].texto, 'V3: (1 pb, 1 aum) x6 (18)')
  assert.equal(f[4].texto, 'V5-V7: 24 pb (24)')
  assert.equal(f[5].texto, 'Rellenar')
  assert.deepEqual(f.slice(6).map(x => x.total), [20, 16, 12, 8, 6])
  assert.deepEqual(f.slice(0, -1).flatMap(x => x.avisos), [])
  assert.deepEqual(f.at(-1).avisos, ['Faltan 4 puntos: la vuelta anterior tiene 8'])
})

test('Pieza plana, colores, hebras y repeticiones fijas', () => {
  const lanas = [{ id: 'b', nombre: 'blanco' }, { id: 'r', nombre: 'rosa' }]
  const plana = { inicio: 'plana', vueltas: [V([e('cad', 5)]), V([e('mpa')], 'fin', 1, 1)] }
  assert.equal(analizar(plana)[0].texto, 'F1: 5 cd (5)')
  assert.equal(analizar(plana)[1].texto, 'F2: 1 cd subida, 5 mpa (5)')
  // Su ejemplo: «5 cd + 2 subida, pm hasta final» con la subida contando como punto → 5 puntos
  const cuenta = { inicio: 'plana', vueltas: [V([e('cad', 5)]), { ...V([e('mpa')], 'fin', 1, 2), subidaCuenta: true }] }
  const fc = analizar(cuenta)
  assert.equal(fc[1].texto, 'F2: 2 cd subida (cuenta como 1), 4 mpa (5)')
  assert.deepEqual(fc[1].avisos, [])
  // En redondo cerrado: 3 cd que cuentan + 11 pa sobre 12
  const redondo = { inicio: 'AM', cierre: 'cerrada', vueltas: [V([e('pb', 6)]), V([e('aum')], 'fin'), { ...V([e('pa', 11)], 'no', 1, 3), subidaCuenta: true }] }
  const fr = analizar(redondo)
  assert.equal(fr[2].texto, 'V3: 3 cd (cuenta como 1) → 11 pa → pd (12)')
  assert.deepEqual(fr[2].avisos, [])

  const pieza = {
    inicio: 'AM', cierre: 'espiral', vueltas: [
      V([e('pb', 6)]), V([e('pb', 3, { lana: 'b' }), e('pb', 3, { lana: 'r' })]),
      V([e('pb', 1, { hebra: 'trasera' })], 'fin'), V([e('pb'), e('aum')], 3), V([e('pb', 2), e('aum')], 'fin'),
    ],
  }
  const f = analizar(pieza, lanas)
  assert.equal(f[1].texto, 'V2: 3 pb blanco, 3 pb rosa (6)')
  assert.equal(f[2].texto, 'V3: 6 pb (h. trasera) (6)')
  assert.equal(f[3].texto, 'V4: (1 pb, 1 aum) x3 (9)')
  assert.deepEqual(f[4].avisos, [])
  assert.equal(f[4].texto, 'V5: (2 pb, 1 aum) x3 (12)')
  assert.equal(f[4].total, 12)
})

test('Navi tal como lo montó ella: texto compacto, color solo al cambiar y vueltas iguales juntas', () => {
  const lanas = [{ id: 'az', nombre: 'azul' }]
  const az = { lana: 'az' }
  const cuerpo = {
    inicio: 'AM', cierre: 'cerrada', vueltas: [
      V([e('pb', 6)]), V([e('aum', 6)]), V([e('pb'), e('aum'), e('pb'), e('aum'), e('pb'), e('aum'), e('pb'), e('aum'), e('pb'), e('aum'), e('pb'), e('aum')]),
      V([e('pb', 18, az)]), V([e('pb', 18, az)]), V([e('pb', 18, az)]), V([e('pb', 18, az)]),
      V([e('pb', 12, az), e('pb', 2, az), e('dism', 2, az), e('pb', 2, az), e('dism', 2, az)]),
    ],
  }
  const f = analizar(cuerpo, lanas)
  assert.equal(f[2].texto, 'V3: 1 cd → (1 pb, 1 aum) x6 → pd (18)')
  assert.equal(f[3].texto, 'V4: 1 cd → 18 pb azul → pd (18)')
  assert.equal(f[4].texto, 'V5: 1 cd → 18 pb → pd (18)')
  assert.equal(f[7].texto, 'V8: 1 cd → 12 pb, (2 pb, 2 dism) x2 → pd (20)')
  const junto = analizar({ ...cuerpo, vueltas: juntarIguales(cuerpo.vueltas) }, lanas)
  assert.equal(junto[3].texto, 'V4-V7: 1 cd → 18 pb azul → pd (18)')
  assert.equal(junto[4].texto, 'V8: 1 cd → 12 pb, (2 pb, 2 dism) x2 → pd (20)')

  const rayas = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pb', 3, { lana: 'b' }), e('pb', 3, { lana: 'r' }), e('pb', 3, { lana: 'b' }), e('pb', 3, { lana: 'r' })], 'no')] }
  assert.equal(analizar(rayas, [{ id: 'b', nombre: 'blanco' }, { id: 'r', nombre: 'rosa' }])[1].texto, 'V2: (3 pb blanco, 3 pb rosa) x2 (12)')
})

test('Óvalo con la cadeneta y el abanico en la primera línea, como en su libreta', () => {
  const ovalo = { inicio: 'ovalo', cierre: 'espiral', vueltas: [
    V([e('cad', 7), e('pa', 6, { mismo: true }), e('pa', 5), e('pa', 6, { mismo: true }), e('pa', 5)]),
    V([e('aum', 6), e('pa', 5), e('aum', 6), e('pa', 5)]),
  ] }
  const f = analizar(ovalo)
  assert.equal(f[0].texto, 'V1: 7 cd, (6 pa en el mismo punto, 5 pa) x2 (22)')
  assert.deepEqual(f[1].avisos, [])
  assert.equal(f[1].total, 34)
  // Con abanicos no se omite la repetición de la vuelta entera
  const ejemplo = { inicio: 'ovalo', cierre: 'espiral', vueltas: [V([e('cad', 13)]), V([e('pa', 12), e('pa', 6, { mismo: true }), e('pa', 12), e('pa', 6, { mismo: true })])] }
  assert.equal(analizar(ejemplo)[1].texto, 'V2: (12 pa, 6 pa en el mismo punto) x2 (36)')
  // Lo repetido dentro de una repetición también se compacta
  const pa1aum = [e('pa'), e('aum'), e('pa'), e('aum'), e('pa'), e('aum'), e('pa'), e('aum'), e('pa'), e('aum'), e('pa'), e('aum')]
  ejemplo.vueltas.push(V([e('aum', 6), e('pa', 12), e('aum', 6), e('pa', 12)]), V([e('pa', 12), ...pa1aum, e('pa', 12), ...pa1aum]))
  assert.equal(analizar(ejemplo)[3].texto, 'V4: (12 pa, (1 pa, 1 aum) x6) x2 (60)')
})

test('Óvalo: la vuelta alrededor de la cadeneta no da falsos avisos; piña cuenta como 1', () => {
  const ovalo = { inicio: 'ovalo', cierre: 'cerrada', vueltas: [V([e('cad', 7)]), V([e('pa', 5), e('pa', 6), e('pa', 5)])] }
  const f = analizar(ovalo)
  assert.equal(f[0].texto, 'V1: 7 cd (7)')
  assert.deepEqual(f[1].avisos, [])
  const abanico = { inicio: 'ovalo', cierre: 'cerrada', vueltas: [V([e('cad', 7)]), V([e('pa', 6, { mismo: true })]), V([e('aum')], 'fin')] }
  const fa = analizar(abanico)
  assert.equal(fa[1].texto, 'V2: 1 cd → 6 pa en el mismo punto → pd (6)')
  assert.deepEqual([fa[2].total, fa[2].avisos], [12, []])
  const grupo = (g, veces) => ({ grupo: g, veces })
  const parte = { inicio: 'ovalo', cierre: 'cerrada', vueltas: [
    V([e('cad', 13)]), V([e('pa', 12), e('pa', 6, { mismo: true }), e('pa', 12), e('pa', 6, { mismo: true })]),
    V([e('pa', 12), e('aum', 6), e('pa', 12), e('aum', 6)]),
    V([e('pa', 12), grupo([e('pa'), e('aum')], 6), e('pa', 12), grupo([e('pa'), e('aum')], 6)]),
    V([grupo([], 2)]),
  ] }
  const fp = analizar(parte)
  assert.equal(fp[3].texto, 'V4: 1 cd → 12 pa, (1 pa, 1 aum) x6, 12 pa, (1 pa, 1 aum) x6 → pd (60)')
  assert.deepEqual(fp.slice(0, 4).flatMap(x => x.avisos), [])
  assert.ok(fp[4].avisos.includes('Hay una repetición vacía'))
  const pina = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pina'), e('pa')], 'fin')] }
  assert.equal(analizar(pina)[1].total, 6)
  // popcorn: como la piña, gasta 1 y deja 1
  const pop = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pb', 2), e('popcorn')], 'fin')] }
  assert.deepEqual([analizar(pop)[1].texto, analizar(pop)[1].avisos], ['V2: (2 pb, 1 popcorn) x2 (6)', []])
  // en una vuelta repetida entera, el color de los pb se escribe porque al repetir vuelven a él
  const lanas2 = [{ id: 'c', nombre: 'crema' }, { id: 'r', nombre: 'rosa' }]
  const dos = { inicio: 'AM', cierre: 'espiral', lana: 'c', vueltas: [V([e('pb', 8)]), V([e('pb', 3), e('popcorn', 1, { lana: 'r' })], 'fin')] }
  assert.equal(analizar(dos, lanas2)[1].texto, 'V2: (3 pb crema, 1 popcorn rosa) x2 (8)')
  const mal = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pb', 4), e('aum')], 'fin')] }
  assert.deepEqual(analizar(mal)[1].avisos, ['6 puntos no se reparten en grupos de 5: sobran 1'])
})

test('Modo tejer: pasos por punto y por grupo', () => {
  const lanas = [{ id: 'r', nombre: 'rosa' }]
  const v3 = V([e('pb'), e('aum')], 'fin')
  assert.deepEqual(pasos(v3, 6, 'punto').length, 12)
  assert.deepEqual(pasos(v3, 6, 'punto').slice(0, 2), ['1 pb', '1 aum'])
  assert.deepEqual(pasos(v3, 6, 'grupo'), Array(6).fill('(1 pb, 1 aum)'))
  const recta = V([e('pb')], 'fin')
  assert.deepEqual(pasos(recta, 18, 'grupo'), ['18 pb'])
  // montada a mano, sin «Repetir»: cuenta por los grupos que se leen
  assert.deepEqual(pasos(V([e('pb'), e('aum'), e('pb'), e('aum')]), 1, 'grupo'), ['(1 pb, 1 aum)', '(1 pb, 1 aum)'])
  assert.equal(pasos(recta, 18, 'punto').length, 18)
  const parte = V([e('pa', 12), { grupo: [e('pa'), e('aum', 1, { lana: 'r' })], veces: 6 }])
  assert.deepEqual(pasos(parte, 1, 'grupo', lanas), ['12 pa', ...Array(6).fill('(1 pa, 1 aum rosa)')])
  assert.equal(pasos(parte, 1, 'punto', lanas).length, 24)
  assert.deepEqual(pasos(V([e('pa', 6, { mismo: true })]), 1, 'punto')[0], '1 pa en el mismo punto')
  // la copia lleva sus veces para el contador
  const pieza = { inicio: 'AM', cierre: 'espiral', vueltas: [V([e('pb', 6)]), V([e('pb'), e('aum')], 'fin', 2)] }
  assert.deepEqual(analizar(pieza)[1].cada.map(c => c.veces), [3, 4])
})
test('aviso en singular cuando falta o sobra 1 punto', () => {
  const V = (elementos, repetir = 'no') => ({ id: Math.random().toString(36), elementos, repetir, copias: 1, subida: 0 })
  const falta = { inicio: 'AM', cierre: 'espiral', vueltas: [V([{ p: 'pb', n: 6 }]), V([{ p: 'pb', n: 7 }])] }
  const sobra = { inicio: 'AM', cierre: 'espiral', vueltas: [V([{ p: 'pb', n: 6 }]), V([{ p: 'pb', n: 5 }])] }
  assert.deepEqual(analizar(falta)[1].avisos, ['Falta 1 punto: la vuelta anterior tiene 6'])
  assert.deepEqual(analizar(sobra)[1].avisos, ['Sobra 1 punto: la vuelta anterior tiene 6'])
})

test('huecos: «en el hueco» y «saltar el hueco» gastan una cadeneta; aviso si no cae en una', () => {
  const V = (elementos, repetir = 'no') => ({ id: Math.random().toString(36), elementos, repetir, copias: 1, subida: 0 })
  const pz = vs => ({ inicio: 'AM', cierre: 'espiral', vueltas: vs })
  const base = [V([{ p: 'pb', n: 6 }]), V([{ p: 'pa', n: 1 }, { p: 'cad', n: 1 }], 'fin')] // 6 × (1 pa, 1 cd) = 12
  const bien = analizar(pz([...base, V([{ p: 'pa', n: 1 }, { p: 'pa', n: 3, hueco: true }], 'fin')]))
  assert.equal(bien[2].texto, 'V3: (1 pa, 3 pa en el hueco) x6 (24)')
  assert.deepEqual(bien[2].avisos, [])
  const salta = analizar(pz([...base, V([{ p: 'pa', n: 2, mismo: true }, { p: 'saltar', n: 1 }], 'fin')]))
  assert.equal(salta[2].texto, 'V3: (2 pa en el mismo punto, saltar el hueco) x6 (12)')
  assert.deepEqual(salta[2].avisos, [])
  // al revés: el hueco cae sobre el pa
  const mal = analizar(pz([...base, V([{ p: 'pa', n: 3, hueco: true }, { p: 'pa', n: 1 }], 'fin')]))
  assert.deepEqual(mal[2].avisos, ['«3 pa en el hueco» no cae encima de una cadeneta de la vuelta anterior'])
})

test('cd sobre el hueco: ocupa la cadeneta de abajo y la columna de huecos queda alineada', () => {
  const V = (elementos, repetir = 'no') => ({ id: Math.random().toString(36), elementos, repetir, copias: 1, subida: 0 })
  const pa = (n = 1, x = {}) => ({ p: 'pa', n, ...x })
  const pz = { inicio: 'AM', cierre: 'espiral', vueltas: [
    V([pa(6)]),
    V([pa(2, { mismo: true })], 'fin'), // 12
    V([pa(), pa(2, { mismo: true }), { p: 'cad', n: 1 }], 'fin'), // (1 pa, 2 pa, 1 cd) x6 = 24
    V([pa(), pa(), pa(2, { mismo: true }), { p: 'cad', n: 1, hueco: true }], 'fin'), // x6 = 30
  ] }
  const f = analizar(pz)
  assert.equal(f[3].texto, 'V4: (1 pa, 1 pa, 2 pa en el mismo punto, 1 cd sobre el hueco) x6 (30)')
  assert.deepEqual(f[3].avisos, [])
  // si la cd sobre el hueco no cae en una cadeneta, avisa
  pz.vueltas[3].elementos = [{ p: 'cad', n: 1, hueco: true }, pa(), pa(), pa(2, { mismo: true })]
  assert.deepEqual(analizar(pz)[3].avisos, ['«1 cd sobre el hueco» no cae encima de una cadeneta de la vuelta anterior'])
})

test('abanicos seguidos se escriben como repetición', () => {
  const V = (elementos, repetir = 'no') => ({ id: Math.random().toString(36), elementos, repetir, copias: 1, subida: 0 })
  const fan = { p: 'pa', n: 2, mismo: true }
  const pz = { inicio: 'AM', cierre: 'espiral', vueltas: [V([{ p: 'pa', n: 6 }]), V(Array.from({ length: 6 }, () => ({ ...fan })))] }
  assert.equal(analizar(pz)[1].texto, 'V2: (2 pa en el mismo punto) x6 (12)')
})

test('punto alto doble y triple: se escriben y cuentan como un punto', () => {
  const pz = { inicio: 'AM', cierre: 'cerrada', vueltas: [V([e('pa', 12)]), V([e('pad', 1), e('pat', 1)], 'fin', 1, 4)] }
  assert.equal(analizar(pz)[1].texto, 'V2: 4 cd → (1 pad, 1 pat) x6 → pd (12)')
})
