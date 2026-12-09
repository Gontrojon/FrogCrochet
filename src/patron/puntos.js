// usa: puntos de la vuelta anterior que consume; crea: puntos que deja para la siguiente; teclas: atajo en el editor;
// alto: altura del punto en el 3D (un punto bajo = 1)
export const PUNTOS = {
  pb: { abrev: 'pb', nombre: 'Punto bajo', usa: 1, crea: 1, alto: 1, teclas: ['b'] },
  mpa: { abrev: 'mpa', nombre: 'Medio punto alto', usa: 1, crea: 1, alto: 1.5, teclas: ['m'] },
  pa: { abrev: 'pa', nombre: 'Punto alto', usa: 1, crea: 1, alto: 2, teclas: ['p'] },
  pad: { abrev: 'pad', nombre: 'Punto alto doble', usa: 1, crea: 1, alto: 3, teclas: ['e'] },
  pat: { abrev: 'pat', nombre: 'Punto alto triple', usa: 1, crea: 1, alto: 4, teclas: ['g'] },
  aum: { abrev: 'aum', nombre: 'Aumento', usa: 1, crea: 2, alto: 1, teclas: ['u', '+'] },
  dism: { abrev: 'dism', nombre: 'Disminución', usa: 2, crea: 1, alto: 1, teclas: ['i', '-'] },
  pina: { abrev: 'piña', nombre: 'Punto piña (5 pa unidos)', usa: 1, crea: 1, alto: 2, teclas: ['ñ'] },
  popcorn: { abrev: 'popcorn', nombre: 'Punto popcorn (5 pa en el mismo punto, cerrado)', usa: 1, crea: 1, alto: 2, teclas: ['o'] },
  pd: { abrev: 'pd', nombre: 'Punto deslizado', usa: 1, crea: 1, alto: 0.5, teclas: ['l'] },
  // Saltar el hueco: gasta una cadeneta de la vuelta anterior sin tejer nada encima
  saltar: { abrev: 'saltar', nombre: 'Saltar el hueco (no se teje nada en esa cadeneta)', usa: 1, crea: 0, alto: 0, teclas: [] },
  cad: { abrev: 'cd', nombre: 'Cadeneta', usa: 0, crea: 1, alto: 0.5, teclas: ['c'] },
}

// Cómo se escribe un punto: «3 pa en el hueco», «2 pb en el mismo punto», «saltar el hueco»
export const nombrePunto = (e, n = e.n) => (e.p === 'saltar'
  ? (n === 1 ? 'saltar el hueco' : `saltar ${n} huecos`)
  : `${n} ${PUNTOS[e.p].abrev}${e.hueco ? (e.p === 'cad' ? ' sobre el hueco' : ' en el hueco') : e.mismo ? ' en el mismo punto' : ''}`)

// Cadenetas «sobre el hueco»: cada una ocupa una cadeneta de la vuelta anterior (el agujero sigue subiendo)
export const cdSobreHueco = e => e.p === 'cad' && !!e.hueco

export const HEBRAS = { trasera: 'h. trasera (BLO)', delantera: 'h. delantera (FLO)' }
