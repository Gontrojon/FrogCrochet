import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import './estilos.css'
import { cargarTodos, guardar, borrar, pedirPersistencia, tienePersistencia } from './datos/almacen.js'
import ListaProyectos from './pantallas/ListaProyectos.jsx'
import Proyecto from './pantallas/Proyecto.jsx'
import EditorPieza from './pantallas/EditorPieza.jsx'
import Ayuda from './pantallas/Ayuda.jsx'
import ModoTejer from './pantallas/ModoTejer.jsx'
import Montaje from './pantallas/Montaje.jsx'
import Imprimir from './pantallas/Imprimir.jsx'
import { PRUEBA } from './datos/prueba.js'
import { leerCopia, hacerCopia, posponer, elegirPlazo, aviso as avisoCopia } from './datos/copia.js'

const leerEstilo = () => { try { return localStorage.getItem('estilo') || 'rana' } catch { return 'rana' } }

function App() {
  const [proyectos, setProyectos] = useState(null)
  const [vista, setVista] = useState({ proyecto: null, pieza: null })
  const [aviso, setAviso] = useState('')
  const [persistente, setPersistente] = useState(true)
  const [estilo, setEstilo] = useState(leerEstilo)
  const [ayuda, setAyuda] = useState(false)
  const [copia, setCopia] = useState(leerCopia)

  useEffect(() => {
    cargarTodos().then(setProyectos, () => { setProyectos([]); setAviso('No se han podido cargar los proyectos guardados.') })
    pedirPersistencia().then(setPersistente, () => setPersistente(false))
    // Firefox puede contestar más tarde (al aceptar su aviso): se vuelve a mirar al volver a la página
    const mirar = () => tienePersistencia().then(setPersistente, () => {})
    window.addEventListener('focus', mirar)
    return () => window.removeEventListener('focus', mirar)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.estilo = estilo
    try { localStorage.setItem('estilo', estilo) } catch { /* sin almacenamiento: solo no se recuerda */ }
  }, [estilo])
  useEffect(() => {
    const tecla = ev => {
      if (ev.key === '?' && !ev.ctrlKey && !ev.metaKey && !ev.target.closest?.('input, textarea, select, [contenteditable]')) setAyuda(true)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  const fallo = () => setAviso('¡No se ha podido guardar el último cambio! Haz una copia de seguridad antes de cerrar.')
  const anadir = p => { setProyectos(ps => [...ps, p]); guardar(p).catch(fallo) }
  const quitar = id => { setProyectos(ps => ps.filter(p => p.id !== id)); borrar(id).catch(fallo) }
  // Cambia un proyecto sobre su versión más reciente, así no se pierden cambios hechos mientras se leían fotos.
  const editar = (id, fn) => setProyectos(ps => ps.map(p => {
    if (p.id !== id) return p
    const c = structuredClone(p)
    fn(c)
    c.modificado = Date.now()
    guardar(c).catch(fallo)
    return c
  }))

  if (!proyectos) return <p className="cargando">Cargando…</p>
  const proyecto = proyectos.find(p => p.id === vista.proyecto)
  const pieza = proyecto?.piezas.find(p => p.id === vista.pieza)
  const copiar = () => { hacerCopia(proyectos); setCopia(leerCopia()) }
  const faltaCopia = avisoCopia(proyectos, copia)
  // Aviso de copia: en la lista y en la página del proyecto
  const franjaCopia = faltaCopia && !pieza && !vista.imprimir && !vista.montaje && (
    <div className="aviso-copia" role="status">
      <span>{faltaCopia.dias === null ? 'Aún no has hecho ninguna copia de seguridad de tus proyectos.' : `Hace ${faltaCopia.dias} días que no haces una copia de seguridad.`}</span>
      <button className="principal" onClick={copiar}>Hacer copia ahora</button>
      <button onClick={() => { posponer(7); setCopia(leerCopia()) }}>Recordármelo en 7 días</button>
    </div>
  )

  return (
    <>
      <header className="barra">
        <button className="marca" onClick={() => setVista({})}>FrogCrochet 🐸</button>
        <div className="derecha">
        <button className="atajos" onClick={() => setAyuda(true)}>? Ayuda</button>
        <label>Aspecto{' '}
          <select value={estilo} onChange={e => setEstilo(e.target.value)}>
            <option value="rana">Rana</option>
            <option value="ovillo">Ovillo</option>
            <option value="malva">Malva</option>
          </select>
        </label>
        </div>
      </header>
      <Ayuda abierta={ayuda} cerrar={() => setAyuda(false)} />
      {PRUEBA && <div className="aviso-prueba">Versión de prueba. Sus proyectos se guardan aparte de los de la versión normal: para probar con uno, expórtalo allí e impórtalo aquí.</div>}
      {franjaCopia}
      {aviso && <div className="aviso-global" role="alert">{aviso} <button onClick={() => setAviso('')}>Cerrar</button></div>}
      {proyecto && vista.imprimir ? (
        <Imprimir proyecto={proyecto} volver={() => setVista({ proyecto: proyecto.id })} />
      ) : proyecto && vista.montaje ? (
        <Montaje proyecto={proyecto} editar={fn => editar(proyecto.id, fn)} volver={() => setVista({ proyecto: proyecto.id })} />
      ) : pieza && vista.tejer ? (
        <ModoTejer key={pieza.id} proyecto={proyecto} pieza={pieza} volver={() => setVista({ proyecto: proyecto.id })} />
      ) : pieza ? (
        <EditorPieza tejer={() => setVista({ proyecto: proyecto.id, pieza: pieza.id, tejer: true })} key={pieza.id} proyecto={proyecto} pieza={pieza} editar={fn => editar(proyecto.id, fn)} volver={() => setVista({ proyecto: proyecto.id })} />
      ) : proyecto ? (
        <Proyecto proyecto={proyecto} editar={fn => editar(proyecto.id, fn)} volver={() => setVista({})}
          abrirPieza={id => setVista({ proyecto: proyecto.id, pieza: id })} tejerPieza={id => setVista({ proyecto: proyecto.id, pieza: id, tejer: true })} montar={() => setVista({ proyecto: proyecto.id, montaje: true })} imprimir={() => setVista({ proyecto: proyecto.id, imprimir: true })} avisar={setAviso} />
      ) : (
        <ListaProyectos proyectos={proyectos} anadir={anadir} quitar={quitar} avisar={setAviso}
          abrir={id => setVista({ proyecto: id })} persistente={persistente}
          copiar={copiar} plazo={copia.plazo} elegirPlazo={d => { elegirPlazo(d); setCopia(leerCopia()) }} />
      )}
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
