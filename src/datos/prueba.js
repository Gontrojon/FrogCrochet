// Versión de prueba (se publica en /FrogCrochet/prueba/ desde una rama): guarda sus proyectos y su
// progreso aparte para no tocar los de la versión normal, que están en el mismo navegador.
export const PRUEBA = import.meta.env?.VITE_PRUEBA === '1'
export const aparte = nombre => (PRUEBA ? 'prueba:' + nombre : nombre)
