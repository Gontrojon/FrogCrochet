// Ventana del diagrama: el diagrama pulsable y, al lado, el menú del símbolo elegido y la paleta para seguir
// tejiendo (añade al final de la vuelta elegida). Si el punto se repite, pregunta si cambiar solo ese o todos;
// si la vuelta es una de varias iguales («V4-V7»), si solo esa o todas.
import { useState } from 'react'
import Diagrama from './Diagrama.jsx'
import { PUNTOS, HEBRAS, nombrePunto } from '../patron/puntos.js'
import { editar, dudas, unidadesDe, puedeHueco, puedeMismo, mismoAlFinal } from '../patron/editar.js'

export default function PanelDiagrama({ pieza, filas, proyecto, sel, elegir, cambiarPieza, poner, nuevaVuelta }) {
  const [punto, setPunto] = useState(null) // { id, copia, unidad, veces }
  const [pregunta, setPregunta] = useState(null) // { op, d, todas }

  const v = punto && pieza.vueltas.find(x => x.id === punto.id)
  const u = v && unidadesDe(v, punto.veces)[punto.unidad]
  const fila = v && filas.find(f => f.id === v.id)
  const pref = pieza.inicio === 'plana' ? 'F' : 'V'
  const numero = fila ? fila.desde + punto.copia : null
  if (punto && !u) setTimeout(() => setPunto(null)) // el punto ya no existe (se quitó o cambió la vuelta)

  function aplicar(op, todas, todasVueltas) {
    const nueva = editar(pieza, punto, punto.veces, op, { todas, todasVueltas })
    cambiarPieza(pz => { pz.vueltas = nueva.vueltas })
    setPregunta(null)
    if (op.tipo === 'quitar') setPunto(null)
    else setPunto({ ...punto, copia: todasVueltas ? punto.copia : 0, veces: todas ? punto.veces : 1 })
  }
  function hacer(op) {
    const d = dudas(v, punto.veces, punto.unidad)
    if (d.repeticion || d.copias) setPregunta({ op, d, todas: d.repeticion ? null : true })
    else aplicar(op, true, true)
  }

  let menu = null
  if (pregunta) {
    const { d, todas } = pregunta
    menu = todas === null ? (
      <>
        <p>Este punto se repite en la vuelta. ¿Qué cambio?</p>
        <div className="botones">
          <button onClick={() => (d.copias ? setPregunta({ ...pregunta, todas: false }) : aplicar(pregunta.op, false, true))}>Solo este punto</button>
          <button className="principal" onClick={() => (d.copias ? setPregunta({ ...pregunta, todas: true }) : aplicar(pregunta.op, true, true))}>En todas las repeticiones</button>
        </div>
      </>
    ) : (
      <>
        <p>La {pref}{numero} es una de {v.copias} vueltas iguales ({fila.texto.split(':')[0]}). ¿Dónde lo cambio?</p>
        <div className="botones">
          <button onClick={() => aplicar(pregunta.op, todas, false)}>Solo en la {pref}{numero}</button>
          <button className="principal" onClick={() => aplicar(pregunta.op, todas, true)}>En las {v.copias} vueltas</button>
        </div>
      </>
    )
    menu = <>{menu}<button onClick={() => setPregunta(null)}>Cancelar</button></>
  } else if (u) {
    const e = u.e
    menu = (
      <>
        <div className="botones">
          {(e.mismo || (e.hueco && e.p !== 'cad') || puedeMismo(e.p)) && (
            <button className="principal" onClick={() => hacer({ tipo: 'mismoMas' })}>Uno más en el mismo punto (V)</button>
          )}
          <button className="peligro" onClick={() => hacer({ tipo: 'quitar' })}>Quitar</button>
          <button onClick={() => setPunto(null)}>Dejar de editar</button>
        </div>
        <h4>Cambiar por</h4>
        <div className="paleta">
          {Object.entries(PUNTOS).map(([k, p]) => (
            <button key={k} title={p.nombre} className={k === e.p ? 'principal' : ''} onClick={() => k !== e.p && hacer({ tipo: 'cambiar', p: k })}>{p.abrev}</button>
          ))}
        </div>
        <h4>Añadir detrás</h4>
        <div className="paleta">
          {Object.entries(PUNTOS).map(([k, p]) => <button key={k} title={p.nombre} onClick={() => hacer({ tipo: 'anadir', p: k })}>{p.abrev}</button>)}
        </div>
        <div className="botones">
          <label className="campo">Hebra
            <select value={e.hebra ?? ''} onChange={ev => hacer({ tipo: 'hebra', valor: ev.target.value || null })}>
              <option value="">Normal</option>
              {Object.entries(HEBRAS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
          </label>
          <label className="campo">Color
            <select value={e.lana ?? ''} onChange={ev => hacer({ tipo: 'lana', valor: ev.target.value || null })}>
              <option value="">Color de la pieza</option>
              {proyecto.lanas.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
            </select>
          </label>
        </div>
        <div className="botones">
          {puedeHueco(e.p) && (
            <label className="opcion"><input type="checkbox" checked={!!e.hueco} onChange={ev => hacer({ tipo: 'hueco', valor: ev.target.checked })} />
              {e.p === 'cad' ? ' sobre el hueco' : ' en el hueco'}</label>
          )}
          {e.mismo && (
            <label className="opcion"><input type="checkbox" checked onChange={() => hacer({ tipo: 'mismo', valor: false })} /> en el mismo punto</label>
          )}
        </div>
      </>
    )
  }

  const vSel = pieza.vueltas.find(x => x.id === sel)
  const filaSel = filas.find(f => f.id === sel)
  const conSubida = pieza.inicio === 'plana' || pieza.cierre === 'cerrada'
  return (
    <div className="panel-diagrama">
      <Diagrama pieza={pieza} filas={filas} lanas={proyecto.lanas} sel={sel} className="grande"
        elegir={id => { elegir(id); setPunto(null); setPregunta(null) }}
        onPunto={ref => { elegir(ref.id); setPunto(ref.subida ? null : ref); setPregunta(null) }} marcado={punto} />
      <aside className="menu-diagrama">
        {u || pregunta ? (
          <>
            <h3>{pref}{numero} · {nombrePunto(u?.e ?? {}, u?.e.mismo || u?.e.hueco ? u?.e.n : 1)}</h3>
            {menu}
          </>
        ) : (
          <>
            <p className="nota">Pulsa un símbolo para cambiarlo, quitarlo o añadir otro detrás.</p>
            <h3>Seguir tejiendo{filaSel && !('nota' in vSel) ? ` en la ${filaSel.texto.split(':')[0]}` : ''}</h3>
            {vSel && !('nota' in vSel) ? (
              <>
                <p className="nota">Cada punto se engancha al siguiente libre de la vuelta anterior. También valen los atajos del editor.</p>
                <div className="paleta">
                  {Object.entries(PUNTOS).map(([k, p]) => <button key={k} title={p.nombre} onClick={() => poner(k)}>{p.abrev}</button>)}
                </div>
                <div className="botones">
                  <button onClick={() => cambiarPieza(pz => mismoAlFinal(pz.vueltas.find(x => x.id === sel)))}>El último, uno más en el mismo punto (V)</button>
                </div>
                {conSubida && filaSel.desde > 1 && (
                  <>
                    <h4>Subida</h4>
                    <div className="botones">
                      <label className="campo corto">Cadenetas de subida
                        <input type="number" min="0" max="9" value={vSel.subida}
                          onChange={ev => { const n = Math.round(Number(ev.target.value)); if (n >= 0 && n <= 9) cambiarPieza(pz => { const x = pz.vueltas.find(y => y.id === sel); x.subida = n; if (!n) delete x.subidaCuenta }) }} />
                      </label>
                      <label className="opcion">
                        <input type="checkbox" checked={!!vSel.subidaCuenta} disabled={!vSel.subida}
                          onChange={ev => cambiarPieza(pz => { const x = pz.vueltas.find(y => y.id === sel); if (ev.target.checked) x.subidaCuenta = true; else delete x.subidaCuenta })} />
                        La subida cuenta como 1 punto
                      </label>
                    </div>
                  </>
                )}
              </>
            ) : <p className="nota">Elige una vuelta pulsando el diagrama o crea una nueva.</p>}
            <div className="botones"><button className="principal" onClick={nuevaVuelta}>Nueva vuelta</button></div>
          </>
        )}
      </aside>
    </div>
  )
}
