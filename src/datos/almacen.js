// Proyectos guardados en el navegador (IndexedDB), uno por registro.
import { aparte } from './prueba.js'
let db

function abrir() {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(aparte('frogcrochet'), 1)
    r.onupgradeneeded = () => r.result.createObjectStore('proyectos', { keyPath: 'id' })
    r.onsuccess = () => ok(r.result)
    r.onerror = () => mal(r.error)
  })
}

async function operar(modo, fn) {
  db ??= await abrir()
  return new Promise((ok, mal) => {
    const t = db.transaction('proyectos', modo)
    const peticion = fn(t.objectStore('proyectos'))
    t.oncomplete = () => ok(peticion.result)
    t.onerror = () => mal(t.error)
    t.onabort = () => mal(t.error)
  })
}

export const cargarTodos = () => operar('readonly', s => s.getAll())
export const guardar = p => operar('readwrite', s => s.put(p))
export const borrar = id => operar('readwrite', s => s.delete(id))

// Pide que el navegador no borre los datos si le falta espacio (Firefox pregunta a la persona).
// Si ya lo tiene concedido no vuelve a preguntar.
export const tienePersistencia = async () => (await navigator.storage?.persisted?.()) ?? false
export const pedirPersistencia = async () => (await tienePersistencia()) || ((await navigator.storage?.persist?.()) ?? false)
