import { lazy, Suspense, useEffect, useState } from 'react'
import { analizar, pasos as pasosDe } from '../patron/vueltas.js'
import { leerProgreso, guardarProgreso, leerPref, guardarPref } from '../datos/progreso.js'
import { separarCopias } from '../patron/generador.js'

const Visor = lazy(() => import('../vista3d/Visor.jsx'))
import Diagrama from './Diagrama.jsx'

export default function ModoTejer({ proyecto, pieza, volver }) {
  const [progreso, setProgreso] = useState(() => leerProgreso(pieza.id, pieza.cantidad))
  const [modo, setModo] = useState(() => leerPref('tejerModo', 'punto'))
  const [auto, setAuto] = useState(() => leerPref('tejerAuto', 'no') === 'si')
  const [vista, setVista] = useState(() => leerPref('tejerVista', '3d'))
  const redondear = leerPref('puntaRedonda', 'si') !== 'no'

  const separada = separarCopias(pieza)
  const filas = analizar(separada, proyecto.lanas)
  const pref = pieza.inicio === 'plana' ? 'F' : 'V'
  const lista = filas.map((f, i) => (f.nota !== undefined
    ? { nota: f.nota || '(nota vacía)' }
    : { num: f.desde, texto: f.texto, total: f.total, avisos: f.avisos, pasos: pasosDe(separada.vueltas[i], f.cada[0].veces, modo, proyecto.lanas, pieza.lana) }))
  const vueltas = lista.filter(x => x.num).length

  const copia = progreso.actual
  const { paso: pasoGuardado, cuenta } = progreso.copias[copia]
  const paso = Math.min(pasoGuardado, lista.length)
  const terminada = paso >= lista.length
  const actual = lista[paso]
  const total = actual?.pasos?.length ?? 0
  const completa = actual?.num && cuenta >= total

  function cambiar(paso, cuenta, otraCopia = copia) {
    const p = structuredClone(progreso)
    p.actual = otraCopia
    if (paso !== undefined) p.copias[otraCopia] = { paso, cuenta }
    setProgreso(p)
    guardarProgreso(pieza.id, p)
  }
  const siguiente = () => cambiar(paso + 1, 0)
  function sumar() {
    if (!actual?.num || cuenta >= total) return
    if (auto && cuenta + 1 >= total) siguiente()
    else cambiar(paso, cuenta + 1)
  }
  function restar() {
    if (terminada || cuenta === 0) {
      // Al principio de una vuelta, volver al último punto de la anterior (por si pasó sola antes de tiempo)
      const antes = lista[paso - 1]
      if (antes) cambiar(paso - 1, antes.pasos ? Math.max(0, antes.pasos.length - 1) : 0)
      return
    }
    cambiar(paso, Math.min(cuenta, total) - 1)
  }

  useEffect(() => {
    const tecla = ev => {
      if (ev.altKey || ev.ctrlKey || ev.metaKey || document.querySelector('dialog[open]') || ev.target.closest?.('input, textarea, select, [contenteditable]')) return
      const accion = { ' ': sumar, backspace: restar, enter: () => !terminada && siguiente() }[ev.key.toLowerCase()]
      if (!accion) return
      ev.preventDefault()
      ev.target.blur?.() // que el botón pulsado antes con el ratón no se vuelva a pulsar
      accion()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  const estadoCopia = c => {
    const p = Math.min(c.paso, lista.length)
    if (p >= lista.length) return 'terminada'
    if (p === 0 && c.cuenta === 0) return 'sin empezar'
    const x = lista.slice(0, p + 1).findLast(y => y.num)
    return x ? `por ${pref}${x.num}` : 'empezada'
  }

  return (
    <main className="pagina tejer">
      <button className="volver" onClick={volver}>← {proyecto.nombre}</button>
      <div className="cabecera">
        <h1>Tejiendo: {pieza.nombre}</h1>
        <div className="botones">
          <span className="opcion">Contar:</span>
          <label className="opcion"><input type="radio" checked={modo === 'punto'} onChange={() => { setModo('punto'); guardarPref('tejerModo', 'punto') }} /> Por punto</label>
          <label className="opcion"><input type="radio" checked={modo === 'grupo'} onChange={() => { setModo('grupo'); guardarPref('tejerModo', 'grupo') }} /> Por grupo</label>
          <label className="opcion"><input type="checkbox" checked={auto} onChange={e => { setAuto(e.target.checked); guardarPref('tejerAuto', e.target.checked ? 'si' : 'no') }} /> Pasar sola a la siguiente vuelta</label>
        </div>
      </div>

      {pieza.cantidad > 1 && (
        <div className="botones copias">
          {progreso.copias.map((c, i) => (
            <button key={i} className={i === copia ? 'principal' : ''} aria-pressed={i === copia} onClick={() => cambiar(undefined, undefined, i)}>
              {i + 1}.ª de {pieza.cantidad} · {estadoCopia(c)}
            </button>
          ))}
        </div>
      )}

      <ol className="recorrido" aria-label="Vueltas">
        {lista.map((x, i) => (
          <li key={i}>
            <button className={`${i < paso ? 'hecha' : ''} ${i === paso ? 'actual' : ''}`} title={x.nota ?? x.texto} onClick={() => cambiar(i, 0)}>
              {x.nota ? '✎' : `${pref}${x.num}`}{i < paso && ' ✓'}
            </button>
          </li>
        ))}
      </ol>

      <div className="editor">
        <section className="panel tejiendo">
          {terminada ? (
            <>
              <p className="texto-grande">¡Pieza terminada! 🎉</p>
              <div className="botones">
                <button className="principal enorme" onClick={() => cambiar(0, 0)}>Empezar otra vez</button>
              </div>
            </>
          ) : actual.nota ? (
            <>
              <p className="lugar">Nota</p>
              <p className="texto-grande">{actual.nota}</p>
              <div className="botones">
                <button className="principal enorme" onClick={siguiente}>Hecho</button>
                <button onClick={restar}>Atrás</button>
              </div>
            </>
          ) : (
            <>
              <p className="lugar">Vuelta {actual.num} de {vueltas}</p>
              <p className="texto-grande">{actual.texto}</p>
              {actual.avisos.map(a => <p key={a} className="aviso">⚠ {a}</p>)}
              <p className="contador"><strong>{Math.min(cuenta, total)}</strong> / {total} {modo === 'punto' ? 'puntos' : 'grupos'}</p>
              <p className="ahora">{completa ? '¡Vuelta completa!' : <>Ahora: <strong>{actual.pasos[cuenta]}</strong></>}</p>
              <div className="botones">
                <button className="principal enorme" disabled={completa} onClick={sumar}>+1</button>
                <button className="enorme" onClick={restar}>−1</button>
                <button className={`enorme ${completa ? 'principal' : ''}`} onClick={siguiente}>Vuelta hecha</button>
              </div>
            </>
          )}
        </section>
        <section className="panel">
          <div className="fila">
            <h2>{vista === 'diagrama' ? 'Diagrama' : 'Vista 3D'}</h2>
            <div className="botones">
              <label className="opcion"><input type="radio" checked={vista !== 'diagrama'} onChange={() => { setVista('3d'); guardarPref('tejerVista', '3d') }} /> 3D</label>
              <label className="opcion"><input type="radio" checked={vista === 'diagrama'} onChange={() => { setVista('diagrama'); guardarPref('tejerVista', 'diagrama') }} /> Diagrama</label>
            </div>
          </div>
          {vista === 'diagrama'
            ? <Diagrama pieza={separada} filas={filas} lanas={proyecto.lanas} numero={terminada ? null : actual?.num} />
            : (
              <Suspense fallback={<p className="vacio">Cargando la vista 3D…</p>}>
                <Visor pieza={separada} filas={filas} lanas={proyecto.lanas} numero={terminada ? null : actual?.num} redondear={redondear} />
              </Suspense>
            )}
        </section>
      </div>
    </main>
  )
}
