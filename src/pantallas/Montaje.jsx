import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { colocaciones } from '../vista3d/montaje.js'
import { leerPref } from '../datos/progreso.js'

const Montaje3D = lazy(() => import('../vista3d/Montaje3D.jsx'))

const PASO = 0.5 // al mover con botones
const GIRO = 15 // grados al girar con botones

// Botones para mover y girar la pieza elegida: [texto, eje (0 x, 1 y, 2 z), cuánto]
const MOVER = [['← Izquierda', 0, -PASO], ['Derecha →', 0, PASO], ['↑ Arriba', 1, PASO], ['↓ Abajo', 1, -PASO], ['Hacia delante', 2, PASO], ['Hacia atrás', 2, -PASO]]
// Solo piezas planas: [texto, campo, cuánto]
const DOBLAR = [['Curvar más', 'curva', 30], ['Curvar menos', 'curva', -30], ['Doblar hacia delante', 'doblez', 30], ['Doblar hacia atrás', 'doblez', -30]]
const GIRAR = [['Inclinar adelante', 0, GIRO], ['Inclinar atrás', 0, -GIRO], ['Girar ↺', 1, GIRO], ['Girar ↻', 1, -GIRO], ['Ladear ↶', 2, GIRO], ['Ladear ↷', 2, -GIRO]]

export default function Montaje({ proyecto, editar, volver }) {
  const redondear = leerPref('puntaRedonda', 'si') !== 'no'
  const colocadas = colocaciones(proyecto, { redondear })
  const [sel, setSel] = useState(colocadas[0]?.clave ?? null)
  const elegida = colocadas.find(c => c.clave === sel)

  // Deshacer y rehacer: copias del montaje antes de cada cambio
  const historial = useRef([])
  const futuro = useRef([])
  const [, repintar] = useState(0)
  const montajeActual = () => structuredClone(proyecto.montaje ?? [])
  function apuntar() {
    historial.current.push(montajeActual())
    if (historial.current.length > 200) historial.current.shift()
    futuro.current = []
  }
  function viajar(desde, hacia) {
    const otro = desde.current.pop()
    if (!otro) return
    hacia.current.push(montajeActual())
    editar(p => { p.montaje = otro })
    repintar(n => n + 1)
  }
  const deshacer = () => viajar(historial, futuro)
  const rehacer = () => viajar(futuro, historial)
  useEffect(() => {
    const tecla = ev => {
      if (!(ev.ctrlKey || ev.metaKey) || ev.altKey || document.querySelector('dialog[open]') || ev.target.closest?.('input, textarea, select, [contenteditable]')) return
      const k = ev.key.toLowerCase()
      const accion = k === 'z' ? (ev.shiftKey ? rehacer : deshacer) : k === 'y' ? rehacer : null
      if (!accion) return
      ev.preventDefault()
      accion()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  // Guarda la posición y el giro de una pieza (la primera vez se apunta en el montaje del proyecto)
  function cambiar(clave, fn) {
    const c = colocadas.find(x => x.clave === clave)
    if (!c) return
    apuntar()
    editar(p => {
      p.montaje ??= []
      let m = p.montaje.find(x => x.pieza === c.pieza.id && x.copia === c.copia)
      if (!m) { m = { pieza: c.pieza.id, copia: c.copia, pos: [...c.pos], rot: [...c.rot], curva: c.curva, doblez: c.doblez }; p.montaje.push(m) }
      fn(m)
      m.pos = m.pos.map(n => Math.max(-1000, Math.min(1000, Math.round(n * 10) / 10)))
      m.rot = m.rot.map(g => ((Math.round(g) % 360) + 540) % 360 - 180) // entre -180 y 180
      m.curva = Math.max(-360, Math.min(360, m.curva ?? 0))
      m.doblez = Math.max(-180, Math.min(180, m.doblez ?? 0))
    })
  }
  const quitar = clave => {
    const c = colocadas.find(x => x.clave === clave)
    apuntar()
    editar(p => { p.montaje = (p.montaje ?? []).filter(m => !(m.pieza === c.pieza.id && m.copia === c.copia)) })
  }

  return (
    <main className="pagina">
      <button className="volver" onClick={volver}>← {proyecto.nombre}</button>
      <h1>Montaje</h1>
      {!colocadas.length ? <p className="vacio">Todavía no hay piezas.</p> : (
        <div className="editor montaje">
          <section className="panel">
            <h2>Piezas</h2>
            <p className="nota">Pulsa una pieza (aquí o en el 3D) y arrástrala para moverla. Arrastrando el fondo giras la vista.</p>
            <ul className="lista">
              {colocadas.map(c => (
                <li key={c.clave}>
                  <button className={`abrir ${c.clave === sel ? 'sel' : ''}`} aria-pressed={c.clave === sel} onClick={() => setSel(c.clave)}>
                    <strong>{c.nombre}</strong>
                    <span>{c.guardada ? 'colocada' : 'sin colocar'}</span>
                  </button>
                </li>
              ))}
            </ul>
            {elegida && (
              <>
                <h3>Mover «{elegida.nombre}»</h3>
                <div className="botones">
                  {MOVER.map(([t, eje, d]) => <button key={t} onClick={() => cambiar(sel, m => { m.pos[eje] += d })}>{t}</button>)}
                </div>
                <h3>Girar</h3>
                <div className="botones">
                  {GIRAR.map(([t, eje, d]) => <button key={t} onClick={() => cambiar(sel, m => { m.rot[eje] += d })}>{t}</button>)}
                </div>
                {elegida.pieza.inicio === 'plana' && (
                  <>
                    <h3>Doblar o curvar <small>(pieza plana)</small></h3>
                    <div className="botones">
                      {DOBLAR.map(([t, campo, d]) => <button key={t} onClick={() => cambiar(sel, m => { m[campo] = (m[campo] ?? 0) + d })}>{t}</button>)}
                    </div>
                  </>
                )}
                <div className="botones">
                  <button onClick={deshacer} disabled={!historial.current.length}>Deshacer</button>
                  <button onClick={rehacer} disabled={!futuro.current.length}>Rehacer</button>
                  <button className="peligro" disabled={!elegida.guardada} onClick={() => quitar(sel)}>Volver a su sitio</button>
                </div>
              </>
            )}
          </section>
          <section className="panel">
            <Suspense fallback={<p className="vacio">Cargando la vista 3D…</p>}>
              <Montaje3D proyecto={proyecto} colocadas={colocadas} sel={sel} elegir={setSel} redondear={redondear}
                soltar={(clave, pos) => cambiar(clave, m => { m.pos = pos })} />
            </Suspense>
          </section>
        </div>
      )}
    </main>
  )
}
