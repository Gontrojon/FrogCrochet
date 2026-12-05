import { useState } from 'react'
import { PUNTOS, HEBRAS } from '../patron/puntos.js'
import { analizar } from '../patron/vueltas.js'
import { nuevaVuelta, nuevaNota } from '../datos/modelo.js'

// Número de un campo: vacío o fuera de rango no cambia nada
const numero = (valor, min, max) => {
  const n = Number(valor)
  return Number.isInteger(n) && n >= min && n <= max ? n : null
}

export default function EditorPieza({ proyecto, pieza, editar, volver }) {
  const [sel, setSel] = useState(pieza.vueltas.at(-1)?.id)
  const [hebra, setHebra] = useState('')
  const [lana, setLana] = useState('')
  const filas = analizar(pieza, proyecto.lanas)
  const idx = pieza.vueltas.findIndex(v => v.id === sel)
  const v = pieza.vueltas[idx]
  const fila = filas[idx]
  const conSubida = pieza.inicio === 'plana' || pieza.cierre === 'cerrada'

  const cambiarPieza = fn => editar(c => fn(c.piezas.find(x => x.id === pieza.id)))
  const cambiarVuelta = fn => cambiarPieza(pz => fn(pz.vueltas.find(x => x.id === sel)))
  const elemento = p => ({ p, n: 1, ...(hebra && { hebra }), ...(lana && { lana }) })

  function insertar(nueva) {
    cambiarPieza(pz => pz.vueltas.splice(idx + 1, 0, nueva))
    setSel(nueva.id)
  }
  function poner(p) {
    cambiarVuelta(x => {
      const u = x.elementos.at(-1)
      if (u && u.p === p && (u.hebra ?? '') === hebra && (u.lana ?? '') === lana) u.n++
      else x.elementos.push(elemento(p))
    })
  }
  function mover(d) {
    cambiarPieza(pz => { const [x] = pz.vueltas.splice(idx, 1); pz.vueltas.splice(idx + d, 0, x) })
  }
  function quitarVuelta() {
    const siguiente = pieza.vueltas[idx + 1] ?? pieza.vueltas[idx - 1]
    cambiarPieza(pz => pz.vueltas.splice(idx, 1))
    setSel(siguiente?.id)
  }
  function copiarTexto() {
    const texto = [`${pieza.nombre}${pieza.cantidad > 1 ? ` (hacer ${pieza.cantidad})` : ''}`, ...filas.map(f => f.texto)].join('\n')
    navigator.clipboard?.writeText(texto).catch(() => {})
  }

  return (
    <main className="pagina">
      <button className="volver" onClick={volver}>← {proyecto.nombre}</button>
      <div className="cabecera">
        <input className="titulo" aria-label="Nombre de la pieza" value={pieza.nombre} onChange={e => cambiarPieza(pz => { pz.nombre = e.target.value })} />
        <div className="botones">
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
        </div>
      </div>

      <div className="editor">
        <section className="panel">
          <div className="fila"><h2>Patrón</h2><button onClick={copiarTexto}>Copiar texto</button></div>
          <ol className="patron">
            {filas.map(f => (
              <li key={f.id}>
                <button className={`${f.id === sel ? 'sel' : ''} ${f.nota !== undefined ? 'es-nota' : ''}`} onClick={() => setSel(f.id)}>{f.texto || '(nota vacía)'}</button>
                {f.avisos.map(a => <p key={a} className="aviso">⚠ {a}</p>)}
              </li>
            ))}
          </ol>
        </section>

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
              <ul className="elementos">
                {v.elementos.map((e, i) => (
                  <li key={i}>
                    <button aria-label="Uno menos" onClick={() => cambiarVuelta(x => { if (x.elementos[i].n > 1) x.elementos[i].n--; else x.elementos.splice(i, 1) })}>−</button>
                    <span><b>{e.n}</b> {PUNTOS[e.p].abrev}</span>
                    <button aria-label="Uno más" onClick={() => cambiarVuelta(x => { x.elementos[i].n = Math.min(999, x.elementos[i].n + 1) })}>+</button>
                    <select aria-label="Hebra" value={e.hebra ?? ''} onChange={ev => cambiarVuelta(x => { if (ev.target.value) x.elementos[i].hebra = ev.target.value; else delete x.elementos[i].hebra })}>
                      <option value="">Normal</option>
                      {Object.entries(HEBRAS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                    </select>
                    <select aria-label="Color" value={e.lana ?? ''} onChange={ev => cambiarVuelta(x => { if (ev.target.value) x.elementos[i].lana = ev.target.value; else delete x.elementos[i].lana })}>
                      <option value="">Color de la pieza</option>
                      {proyecto.lanas.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
                    </select>
                    <button className="peligro" aria-label="Quitar" onClick={() => cambiarVuelta(x => { x.elementos.splice(i, 1) })}>✕</button>
                  </li>
                ))}
              </ul>

              <h3>Añadir punto</h3>
              <div className="paleta">
                {Object.entries(PUNTOS).map(([k, p]) => <button key={k} title={p.nombre} onClick={() => poner(k)}>{p.abrev}</button>)}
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

              <h3>Repetir</h3>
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
                {conSubida && (
                  <label className="campo corto">Cadenetas de subida
                    <input type="number" min="0" max="9" value={v.subida} onChange={e => { const n = numero(e.target.value, 0, 9); if (n !== null) cambiarVuelta(x => { x.subida = n }) }} />
                  </label>
                )}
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
    </main>
  )
}
