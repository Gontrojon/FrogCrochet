// usa: puntos de la vuelta anterior que consume; crea: puntos que deja para la siguiente
export const PUNTOS = {
  pb: { abrev: 'pb', nombre: 'Punto bajo', usa: 1, crea: 1 },
  mpa: { abrev: 'mpa', nombre: 'Medio punto alto', usa: 1, crea: 1 },
  pa: { abrev: 'pa', nombre: 'Punto alto', usa: 1, crea: 1 },
  aum: { abrev: 'aum', nombre: 'Aumento', usa: 1, crea: 2 },
  dism: { abrev: 'dism', nombre: 'Disminución', usa: 2, crea: 1 },
  pina: { abrev: 'piña', nombre: 'Punto piña (5 pa unidos)', usa: 1, crea: 1 },
  pd: { abrev: 'pd', nombre: 'Punto deslizado', usa: 1, crea: 1 },
  cad: { abrev: 'cd', nombre: 'Cadeneta', usa: 0, crea: 1 },
}

export const HEBRAS = { trasera: 'h. trasera (BLO)', delantera: 'h. delantera (FLO)' }
