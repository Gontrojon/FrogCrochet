import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { PUNTOS, HEBRAS } from '../patron/puntos.js'
import { analizar, juntarIguales } from '../patron/vueltas.js'
import { nuevaVuelta, nuevaNota } from '../datos/modelo.js'

// El 3D (Three.js) se carga solo al abrir una pieza, así la lista de proyectos va rápida
const Visor = lazy(() => import('../vista3d/Visor.jsx'))
const Forma = lazy(() => import('./Forma.jsx'))
import PanelDiagrama from './PanelDiagrama.jsx'

// Preferencia de la vista 3D, para todas las piezas (no va en el proyecto)
const leerPunta = () => { try { return localStorage.getItem('puntaRedonda') !== 'no' } catch { return true } }

// Número de un campo: vacío o fuera de rango no cambia nada
const numero = (valor, min, max) => {
  const n = Number(valor)
  return Number.isInteger(n) && n >= min && n <= max ? n : null
}

export default function EditorPieza({ proyecto, pieza, editar, volver, tejer }) {
  const [sel, setSel] = useState(pieza.vueltas.at(-1)?.id)
  const [hebra, setHebra] = useState('')
  const [lana, setLana] = useState('')
  const [dentro, setDentro] = useState(false)
  const [aparte, setAparte] = useState(false)
  const [grande, setGrande] = useState(false)
  const [forma, setForma] = useState(false)
  const [verDiagrama, setVerDiagrama] = useState(false)
  const [punta, setPunta] = useState(leerPunta)
  const cambiarPunta = si => { setPunta(si); try { localStorage.setItem('puntaRedonda', si ? 'si' : 'no') } catch { /* solo no se recuerda */ } }
  const [marcado, setMarcado] = useState(null) // ruta [i] o [i, j] del punto que tocan las teclas; null = el último
  const historial = useRef([])
  const futuro = useRef([])
  const filas = analizar(pieza, proyecto.lanas)
  const juntas = juntarIguales(pieza.vueltas)
  const rangos = juntas.length < pieza.vueltas.length
    ? analizar({ ...pieza, vueltas: juntas }).filter(f => f.hasta > f.desde && !filas.some(g => g.id === f.id && g.hasta === f.hasta)).map(f => f.texto.split(':')[0])
    : []
  const idx = pieza.vueltas.findIndex(v => v.id === sel)
  const v = pieza.vueltas[idx]
  const fila = filas[idx]
  // Los puntos nuevos van dentro de la repetición mientras esté abierta y sea lo último de la vuelta
  const abierta = dentro && !!v?.elementos?.at(-1)?.grupo
  const elegir = id => { setSel(id); setDentro(false); setMarcado(null) }
  const conSubida = pieza.inicio === 'plana' || pieza.cierre === 'cerrada'
  const enRuta = (elementos, [i, j]) => (j === undefined ? elementos?.[i] : elementos?.[i]?.grupo?.[j])
  const ultimo = abierta ? [v.elementos.length - 1, v.elementos.at(-1).grupo.length - 1] : [(v?.elementos?.length ?? 0) - 1]
  const activa = marcado && enRuta(v?.elementos, marcado) ? marcado : ultimo
  const esActiva = ruta => ruta.join() === activa.join()

  const cambiarPieza = fn => {
    historial.current.push(structuredClone(pieza))
    if (historial.current.length > 200) historial.current.shift()
    futuro.current = []
    editar(c => fn(c.piezas.find(x => x.id === pieza.id)))
  }
  // Deshacer y rehacer: se pasa la pieza de una pila a la otra
  function viajar(desde, hacia) {
    const otra = desde.current.pop()
    if (!otra) return
    hacia.current.push(structuredClone(pieza))
    editar(c => { const i = c.piezas.findIndex(x => x.id === otra.id); if (i >= 0) c.piezas[i] = otra })
    setMarcado(null)
  }
  const deshacer = () => viajar(historial, futuro)
  const rehacer = () => viajar(futuro, historial)
  const cambiarVuelta = fn => cambiarPieza(pz => fn(pz.vueltas.find(x => x.id === sel)))
  const elemento = p => ({ p, n: 1, ...(hebra && { hebra }), ...(lana && { lana }) })

  function insertar(nueva) {
    cambiarPieza(pz => pz.vueltas.splice(idx + 1, 0, nueva))
    elegir(nueva.id)
  }
  function poner(p) {
    cambiarVuelta(x => {
      const destino = abierta ? x.elementos.at(-1).grupo : x.elementos
      const u = destino.at(-1)
      if (!aparte && u && !u.grupo && u.p === p && !u.mismo && !u.hueco && (u.hebra ?? '') === hebra && (u.lana ?? '') === lana) u.n++
      else destino.push(elemento(p))
    })
    setAparte(false)
    setMarcado(null)
  }
  // Suma o resta al punto marcado (o a las veces de una repetición); nunca baja de 1
  function ajustar(d) {
    cambiarVuelta(x => {
      const u = enRuta(x.elementos, activa)
      if (u?.grupo) u.veces = Math.min(999, Math.max(1, u.veces + d))
      else if (u) u.n = Math.min(999, Math.max(1, u.n + d))
    })
  }
  // Cambios en el punto marcado con las teclas
  const enMarcado = fn => cambiarVuelta(x => { const u = enRuta(x.elementos, activa); if (u && !u.grupo) fn(u) })
  const cambiarHebra = h => enMarcado(u => { if (u.hebra === h) delete u.hebra; else u.hebra = h })
  const cambiarMismo = () => enMarcado(u => {
    if (u.mismo) delete u.mismo
    else if (u.n > 1 && PUNTOS[u.p].usa === 1 && PUNTOS[u.p].crea === 1) { u.mismo = true; delete u.hueco }
  })
  // «en el hueco»: dentro del hueco de una cadeneta de la vuelta anterior (uno o varios puntos)
  const puedeHueco = e => e.p === 'cad' || (PUNTOS[e.p].usa === 1 && PUNTOS[e.p].crea > 0)
  const cambiarHueco = () => enMarcado(u => {
    if (u.hueco) delete u.hueco
    else if (puedeHueco(u)) { u.hueco = true; delete u.mismo }
  })
  function quitarMarcado() {
    const [i, j] = activa
    cambiarVuelta(x => { if (j === undefined) x.elementos.splice(i, 1); else x.elementos[i]?.grupo?.splice(j, 1) })
    setMarcado(null)
  }
  function irA(d) {
    const otra = pieza.vueltas[idx < 0 ? 0 : idx + d]
    if (otra) elegir(otra.id)
  }

  // Atajos de teclado (la lista para la ayuda está en Ayuda.jsx)
  useEffect(() => {
    const tecla = ev => {
      if (ev.altKey || document.querySelector('dialog[open]:not(.con-atajos)') || ev.target.closest?.('input, textarea, select, [contenteditable]')) return
      const k = ev.key.toLowerCase()
      // Intro y espacio sobre un botón al que se ha llegado con el tabulador lo pulsan, como siempre
      if ((k === 'enter' || k === ' ') && ev.target.matches?.('button:focus-visible')) return
      const enVuelta = v && !('nota' in v)
      const hayPuntos = enVuelta && v.elementos.length > 0
      let accion
      if (ev.ctrlKey || ev.metaKey) {
        accion = k === 'z' ? (ev.shiftKey ? rehacer : deshacer) : k === 'y' ? rehacer : null
      } else {
        const p = Object.keys(PUNTOS).find(c => PUNTOS[c].teclas.includes(k))
        accion = {
          w: () => irA(-1), arrowup: () => irA(-1), s: () => irA(1), arrowdown: () => irA(1),
          enter: () => insertar(nuevaVuelta([elemento('pb')], 'fin')),
          n: () => insertar(nuevaNota()),
          ...(enVuelta && {
            ' ': () => setAparte(a => !a),
            r: () => (abierta ? setDentro(false) : abrirRepeticion()),
            ...(p && { [k]: () => poner(p) }),
          }),
          ...(hayPuntos && {
            a: () => ajustar(-1), arrowleft: () => ajustar(-1), d: () => ajustar(1), arrowright: () => ajustar(1),
            t: () => cambiarHebra('trasera'), f: () => cambiarHebra('delantera'),
            x: cambiarMismo, h: cambiarHueco, delete: quitarMarcado,
          }),
        }[k]
      }
      if (!accion) return
      ev.preventDefault()
      accion()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  function abrirRepeticion() {
    cambiarVuelta(x => { x.elementos.push({ grupo: [], veces: 2 }) })
    setDentro(true)
  }
  function mover(d) {
    cambiarPieza(pz => { const [x] = pz.vueltas.splice(idx, 1); pz.vueltas.splice(idx + d, 0, x) })
  }
  function quitarVuelta() {
    const siguiente = pieza.vueltas[idx + 1] ?? pieza.vueltas[idx - 1]
    cambiarPieza(pz => pz.vueltas.splice(idx, 1))
    elegir(siguiente?.id)
  }
  // Un punto de la vuelta o de una repetición; lista(x) da su lista dentro de la vuelta que se edita
  // (se llama como función, no como <Componente>, para no recrear sus controles en cada cambio)
  function punto(e, lista, i, ruta) {
    const cambiar = fn => cambiarVuelta(x => fn(lista(x), lista(x)[i]))
    const activo = esActiva(ruta)
    return (
      <li key={i} className={activo ? 'activo' : ''} title={activo ? undefined : 'Pulsa para marcarlo'}
        onClick={ev => { ev.stopPropagation(); setMarcado(ruta) }}>
        <button aria-label="Uno menos" onClick={() => cambiar((l, p) => { if (p.n > 1) p.n--; else l.splice(i, 1) })}>−</button>
        <input className="num" type="number" min="1" max="999" aria-label={`Cantidad de ${PUNTOS[e.p].abrev}`} value={e.n}
          onChange={ev => { const n = numero(ev.target.value, 1, 999); if (n) cambiar((l, p) => { p.n = n }) }} />
        <span>{PUNTOS[e.p].abrev}</span>
        <button aria-label="Uno más" onClick={() => cambiar((l, p) => { p.n = Math.min(999, p.n + 1) })}>+</button>
        <select aria-label="Hebra" value={e.hebra ?? ''} onChange={ev => cambiar((l, p) => { if (ev.target.value) p.hebra = ev.target.value; else delete p.hebra })}>
          <option value="">Normal</option>
          {Object.entries(HEBRAS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </select>
        <select aria-label="Color" value={e.lana ?? ''} onChange={ev => cambiar((l, p) => { if (ev.target.value) p.lana = ev.target.value; else delete p.lana })}>
          <option value="">Color de la pieza</option>
          {proyecto.lanas.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
        </select>
        {e.n > 1 && !e.hueco && PUNTOS[e.p].usa === 1 && PUNTOS[e.p].crea === 1 && (
          <label className="opcion">
            <input type="checkbox" checked={!!e.mismo} onChange={ev => cambiar((l, p) => { if (ev.target.checked) p.mismo = true; else delete p.mismo })} />
            en el mismo punto
          </label>
        )}
        {puedeHueco(e) && (
          <label className="opcion">
            <input type="checkbox" checked={!!e.hueco} onChange={ev => cambiar((l, p) => { if (ev.target.checked) { p.hueco = true; delete p.mismo } else delete p.hueco })} />
            {e.p === 'cad' ? 'sobre el hueco' : 'en el hueco'}
          </label>
        )}
        <button className="peligro" aria-label="Quitar" onClick={() => cambiar(l => { l.splice(i, 1) })}>✕</button>
      </li>
    )
  }

  const vista3d = (
    <>
      {pieza.inicio === 'AM' && !pieza.plano && (
        <label className="opcion"><input type="checkbox" checked={punta} onChange={e => cambiarPunta(e.target.checked)} /> Punta del anillo mágico redondeada</label>
      )}
      <Suspense fallback={<p className="vacio">Cargando la vista 3D…</p>}>
        <Visor pieza={pieza} filas={filas} lanas={proyecto.lanas} sel={sel} elegir={elegir} redondear={punta} />
      </Suspense>
    </>
  )

  function copiarTexto() {
    const compacto = analizar({ ...pieza, vueltas: juntas }, proyecto.lanas)
    const texto = [`${pieza.nombre}${pieza.cantidad > 1 ? ` (hacer ${pieza.cantidad})` : ''}`, ...compacto.map(f => f.texto)].join('\n')
    navigator.clipboard?.writeText(texto).catch(() => {})
  }

  return (
    <main className="pagina">
      <button className="volver" onClick={volver}>← {proyecto.nombre}</button>
      <div className="cabecera">
        <input className="titulo" aria-label="Nombre de la pieza" value={pieza.nombre} onChange={e => cambiarPieza(pz => { pz.nombre = e.target.value })} />
        <div className="botones">
          <button className="principal" onClick={tejer}>Tejer</button>
          <label className="campo corto">Hacer
            <input type="number" min="1" max="99" value={pieza.cantidad}
              onChange={e => { const n = numero(e.target.value, 1, 99); if (n) cambiarPieza(pz => { pz.cantidad = n }) }} />
          </label>
          {pieza.inicio !== 'plana' && (
            <label className="campo">Vueltas
              <select value={pieza.cierre} onChange={e => cambiarPieza(pz => { pz.cierre = e.target.value })}>
                <option value="espiral">En espiral</option>
                <option value="cerrada">Cerradas (cd de subida y pd)</option>
              </select>
            </label>
          )}
          <label className="campo">Color principal
            <select value={pieza.lana ?? ''} onChange={e => cambiarPieza(pz => { pz.lana = e.target.value || null })}>
              <option value="">Sin elegir</option>
              {proyecto.lanas.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
            </select>
          </label>
          {pieza.inicio !== 'plana' && !pieza.plano && (
            <label className="opcion"><input type="checkbox" checked={!!pieza.aplastada}
              onChange={e => cambiarPieza(pz => { if (e.target.checked) pz.aplastada = true; else delete pz.aplastada })} /> Sin relleno (aplastada)</label>
          )}
        </div>
      </div>

      <div className="editor">
        <div className="columna">
        <section className="panel">
          <div className="fila"><h2>Patrón</h2><button onClick={copiarTexto}>Copiar texto</button></div>
          {juntas.length < pieza.vueltas.length && (
            <p className="sugerencia">
              Hay vueltas iguales seguidas.{' '}
              <button onClick={() => {
                const sigue = juntas.some(x => x.id === sel) ? sel : juntas.at(-1).id
                cambiarPieza(pz => { pz.vueltas = juntarIguales(pz.vueltas) })
                elegir(sigue)
              }}>Juntar en {rangos.join(', ')}</button>
            </p>
          )}
          <ol className="patron">
            {filas.map(f => (
              <li key={f.id}>
                <button className={`${f.id === sel ? 'sel' : ''} ${f.nota !== undefined ? 'es-nota' : ''}`} onClick={() => elegir(f.id)}>{f.texto || '(nota vacía)'}</button>
                {f.avisos.map(a => <p key={a} className="aviso">⚠ {a}</p>)}
              </li>
            ))}
          </ol>
        </section>
        <section className="panel">
          <div className="fila"><h2>Vista 3D</h2><div className="botones">{pieza.inicio !== 'plana' && !pieza.plano && <button onClick={() => setForma(true)}>Forma</button>}<button onClick={() => setVerDiagrama(true)}>Diagrama</button><button onClick={() => setGrande(true)}>Ver en grande</button></div></div>
          {vista3d}
        </section>
        </div>

        <section className="panel">
          {!v ? <p className="vacio">Añade una vuelta para empezar.</p> : 'nota' in v ? (
            <>
              <h2>Nota</h2>
              <input className="campo-ancho" aria-label="Texto de la nota" value={v.nota} placeholder="Rellenar, colocar ojos, rematar…"
                onChange={e => cambiarVuelta(x => { x.nota = e.target.value })} />
            </>
          ) : (
            <>
              <h2>{fila.texto.split(':')[0]} <small>· {fila.total} puntos</small></h2>
              {pieza.inicio === 'ovalo' && fila.desde === 1 && (
                <p className="nota">Primera vuelta del óvalo: las cadenetas del principio son la base y no suman. Añade detrás los puntos de alrededor, con los abanicos «en el mismo punto».</p>
              )}
              {conSubida && fila.desde > 1 && (
                <div className="botones">
                  <label className="campo corto">Cadenetas de subida
                    <input type="number" min="0" max="9" value={v.subida} onChange={e => { const n = numero(e.target.value, 0, 9); if (n !== null) cambiarVuelta(x => { x.subida = n }) }} />
                  </label>
                  <label className="opcion">
                    <input type="checkbox" checked={!!v.subidaCuenta} disabled={!v.subida}
                      onChange={e => cambiarVuelta(x => { if (e.target.checked) x.subidaCuenta = true; else delete x.subidaCuenta })} />
                    La subida cuenta como 1 punto
                  </label>
                </div>
              )}
              <ul className="elementos">
                {v.elementos.map((e, i) => e.grupo ? (
                  <li key={i} className={`grupo ${abierta && i === v.elementos.length - 1 ? 'abierta' : ''} ${esActiva([i]) ? 'activo' : ''}`}
                    onClick={() => setMarcado([i])}>
                    <div className="fila">
                      <span>Repetir</span>
                      <input className="num" type="number" min="1" max="999" aria-label="Veces que se repite" value={e.veces}
                        onChange={ev => { const n = numero(ev.target.value, 1, 999); if (n) cambiarVuelta(x => { x.elementos[i].veces = n }) }} />
                      <span>veces:</span>
                      <button className="peligro" aria-label="Quitar repetición" onClick={() => cambiarVuelta(x => { x.elementos.splice(i, 1) })}>✕</button>
                    </div>
                    {!e.grupo.length && <p className="nota">Pulsa puntos de la paleta para meterlos en la repetición.</p>}
                    <ul className="elementos">
                      {e.grupo.map((g, j) => punto(g, x => x.elementos[i].grupo, j, [i, j]))}
                    </ul>
                  </li>
                ) : punto(e, x => x.elementos, i, [i]))}
              </ul>

              <h3>Añadir punto{abierta && ' a la repetición'}</h3>
              <div className="paleta">
                {Object.entries(PUNTOS).map(([k, p]) => <button key={k} title={p.nombre} onClick={() => poner(k)}>{p.abrev}</button>)}
              </div>
              <div className="botones">
                <button className={aparte ? 'principal' : ''} aria-pressed={aparte} onClick={() => setAparte(a => !a)}>
                  {aparte ? 'El siguiente punto irá aparte' : 'Siguiente punto aparte'}
                </button>
                {abierta
                  ? <button className="principal" onClick={() => setDentro(false)}>Cerrar repetición )</button>
                  : <button onClick={abrirRepeticion}>( Repetir una parte</button>}
              </div>
              <div className="botones">
                <label className="campo">Hebra
                  <select value={hebra} onChange={e => setHebra(e.target.value)}>
                    <option value="">Normal</option>
                    {Object.entries(HEBRAS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                  </select>
                </label>
                <label className="campo">Color
                  <select value={lana} onChange={e => setLana(e.target.value)}>
                    <option value="">Color de la pieza</option>
                    {proyecto.lanas.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
                  </select>
                </label>
              </div>

              <h3>Repetir toda la vuelta</h3>
              <div className="botones">
                <label className="opcion"><input type="radio" checked={v.repetir === 'no'} onChange={() => cambiarVuelta(x => { x.repetir = 'no' })} /> Una vez</label>
                <label className="opcion"><input type="radio" checked={v.repetir === 'fin'} onChange={() => cambiarVuelta(x => { x.repetir = 'fin' })} /> Hasta el final de la vuelta</label>
                <label className="opcion"><input type="radio" checked={typeof v.repetir === 'number'} onChange={() => cambiarVuelta(x => { x.repetir = 2 })} /> Veces:</label>
                {typeof v.repetir === 'number' && (
                  <input className="num" type="number" min="1" max="999" aria-label="Veces" value={v.repetir}
                    onChange={e => { const n = numero(e.target.value, 1, 999); if (n) cambiarVuelta(x => { x.repetir = n }) }} />
                )}
              </div>
              <div className="botones">
                <label className="campo corto">Vueltas iguales seguidas
                  <input type="number" min="1" max="999" value={v.copias} onChange={e => { const n = numero(e.target.value, 1, 999); if (n) cambiarVuelta(x => { x.copias = n }) }} />
                </label>
              </div>
            </>
          )}

          <h3>Vueltas</h3>
          <div className="botones">
            <button className="principal" onClick={() => insertar(nuevaVuelta([elemento('pb')], 'fin'))}>Vuelta recta</button>
            <button onClick={() => insertar(nuevaVuelta([elemento('aum')], 'fin'))}>Puro aumento</button>
            <button onClick={() => insertar(nuevaVuelta([elemento('dism')], 'fin'))}>Pura disminución</button>
            <button onClick={() => insertar(nuevaVuelta([]))}>Vuelta vacía</button>
            <button onClick={() => insertar(nuevaNota())}>Añadir nota</button>
          </div>
          {v && (
            <div className="botones">
              <button onClick={() => insertar({ ...structuredClone(v), id: crypto.randomUUID() })}>Duplicar</button>
              <button disabled={idx === 0} onClick={() => mover(-1)}>Subir</button>
              <button disabled={idx === pieza.vueltas.length - 1} onClick={() => mover(1)}>Bajar</button>
              <button className="peligro" onClick={quitarVuelta}>Borrar</button>
            </div>
          )}
        </section>
      </div>
      {forma && (
        <Ventana cerrar={() => setForma(false)}>
          <div className="fila"><h2>Forma de {pieza.nombre}</h2><button onClick={() => setForma(false)}>Cerrar</button></div>
          <Suspense fallback={<p className="vacio">Cargando…</p>}>
            <Forma pieza={pieza} proyecto={proyecto} cambiarPieza={cambiarPieza} deshacer={deshacer} redondear={punta} />
          </Suspense>
        </Ventana>
      )}
      {verDiagrama && (
        <Ventana cerrar={() => setVerDiagrama(false)} className="con-atajos">
          <div className="fila"><h2>Diagrama de {pieza.nombre}</h2><button onClick={() => setVerDiagrama(false)}>Cerrar</button></div>
          <PanelDiagrama pieza={pieza} filas={filas} proyecto={proyecto} sel={sel} elegir={id => elegir(id)}
            cambiarPieza={cambiarPieza} poner={poner} nuevaVuelta={() => insertar(nuevaVuelta([]))} />
        </Ventana>
      )}
      {grande && (
        <Ventana cerrar={() => setGrande(false)}>
          <div className="fila"><h2>{pieza.nombre}</h2><button onClick={() => setGrande(false)}>Cerrar</button></div>
          {vista3d}
        </Ventana>
      )}
    </main>
  )
}

// Ventana encima de la página; se cierra con Esc, con su botón o pulsando fuera
function Ventana({ cerrar, children, className = '' }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return (
    <dialog ref={ref} className={`ventana ${className}`} onClose={cerrar} onClick={e => { if (e.target === ref.current) cerrar() }}>
      <div className="dentro">{children}</div>
    </dialog>
  )
}
