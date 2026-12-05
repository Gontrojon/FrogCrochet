// usa: puntos de la vuelta anterior que consume; crea: puntos que deja para la siguiente; teclas: atajo en el editor
export const PUNTOS = {
  pb: { abrev: 'pb', nombre: 'Punto bajo', usa: 1, crea: 1, teclas: ['b'] },
  mpa: { abrev: 'mpa', nombre: 'Medio punto alto', usa: 1, crea: 1, teclas: ['m'] },
  pa: { abrev: 'pa', nombre: 'Punto alto', usa: 1, crea: 1, teclas: ['p'] },
  aum: { abrev: 'aum', nombre: 'Aumento', usa: 1, crea: 2, teclas: ['u', '+'] },
  dism: { abrev: 'dism', nombre: 'Disminución', usa: 2, crea: 1, teclas: ['i', '-'] },
  pina: { abrev: 'piña', nombre: 'Punto piña (5 pa unidos)', usa: 1, crea: 1, teclas: ['ñ'] },
  pd: { abrev: 'pd', nombre: 'Punto deslizado', usa: 1, crea: 1, teclas: ['l'] },
  cad: { abrev: 'cd', nombre: 'Cadeneta', usa: 0, crea: 1, teclas: ['c'] },
}

export const HEBRAS = { trasera: 'h. trasera (BLO)', delantera: 'h. delantera (FLO)' }
