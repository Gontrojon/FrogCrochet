import { useRef } from 'react'
import { nuevoProyecto, renovarIds } from '../datos/modelo.js'
import { exportar, importar } from '../datos/intercambio.js'

function descargar(nombre, contenido) {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }))
  Object.assign(document.createElement('a'), { href: url, download: nombre }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const nombreArchivo = n => (n.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'proyecto') + '.frogcrochet.json'
const fecha = t => new Date(t).toLocaleDateString('es-ES')

export default function ListaProyectos({ proyectos, anadir, quitar, abrir, avisar, persistente }) {
  const fichero = useRef()
  const orden = [...proyectos].sort((a, b) => b.modificado - a.modificado)

  async function alImportar(ev) {
    const f = ev.target.files[0]
    ev.target.value = ''
    if (!f) return
    if (f.size > 200e6) return avisar('El archivo es demasiado grande.')
    try {
      const nuevos = importar(await f.text())
      const nombres = new Set(proyectos.map(p => p.nombre))
      for (const p of nuevos) anadir(nombres.has(p.nombre) ? { ...p, nombre: p.nombre + ' (importado)' } : p)
      avisar(`Importado: ${nuevos.map(p => p.nombre).join(', ') || 'ningún proyecto'}.`)
    } catch (e) {
      avisar(e.message)
    }
  }

  return (
    <main className="pagina">
      <div className="cabecera">
        <h1>Mis amigurumis</h1>
        <div className="botones">
          <button className="principal" onClick={() => { const p = nuevoProyecto(); anadir(p); abrir(p.id) }}>Nuevo proyecto</button>
          <button onClick={() => fichero.current.click()}>Importar archivo</button>
          <button disabled={!proyectos.length}
            onClick={() => descargar(`copia-frogcrochet-${new Date().toLocaleDateString('sv')}.json`, exportar(proyectos))}>
            Copia de seguridad
          </button>
          <input ref={fichero} type="file" accept=".json,application/json" hidden onChange={alImportar} />
        </div>
      </div>

      {!orden.length && <p className="vacio">Aún no hay proyectos. Crea el primero o importa un archivo que te hayan pasado.</p>}
      <ul className="tarjetas">
        {orden.map(p => (
          <li key={p.id} className="tarjeta">
            <button className="abrir" onClick={() => abrir(p.id)}>
              <strong>{p.nombre}</strong>
              <span>{p.piezas.length} {p.piezas.length === 1 ? 'pieza' : 'piezas'} · {fecha(p.modificado)}</span>
            </button>
            <div className="botones">
              <button onClick={() => anadir({ ...renovarIds(structuredClone(p)), nombre: p.nombre + ' (copia)', creado: Date.now(), modificado: Date.now() })}>Duplicar</button>
              <button onClick={() => descargar(nombreArchivo(p.nombre), exportar([p]))}>Exportar</button>
              <button className="peligro" onClick={() => confirm(`¿Borrar «${p.nombre}»? No se puede deshacer.`) && quitar(p.id)}>Borrar</button>
            </div>
          </li>
        ))}
      </ul>

      <p className="nota">
        Los proyectos se guardan solo en este navegador. Haz una copia de seguridad de vez en cuando.
        {!persistente && ' Ahora mismo el navegador no garantiza conservarlos si le falta espacio.'}
      </p>
    </main>
  )
}
