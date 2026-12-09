import { useEffect, useMemo, useRef, useState } from 'react'
import { TIPOS_PIEZA, tipoDe, nuevaPieza, nuevaVuelta, nuevaNota, nuevaLana } from '../datos/modelo.js'
import { leerPatron } from '../patron/texto.js'
import { analizar } from '../patron/vueltas.js'

// Colores para las lanas que nombra el patrón («3 pb rosa»)
const TONOS = {
  blanco: '#f5f5f0', white: '#f5f5f0', negro: '#222222', black: '#222222', rosa: '#f4a6c0', pink: '#f4a6c0',
  rojo: '#d93a3a', red: '#d93a3a', azul: '#4a78c8', blue: '#4a78c8', verde: '#6aa84f', green: '#6aa84f',
  amarillo: '#f2d04b', yellow: '#f2d04b', naranja: '#f0913a', orange: '#f0913a', marron: '#8a5a3b', brown: '#8a5a3b',
  gris: '#9a9a9a', grey: '#9a9a9a', gray: '#9a9a9a', beige: '#e3d3b4', morado: '#8a5cc2', purple: '#8a5cc2',
  lila: '#c3a6e0', crema: '#f3e9d2', cream: '#f3e9d2', celeste: '#9fd3f0',
}
const claveTipo = t => `${t.inicio}|${t.cierre}|${!!t.plano}`

// Ventana «Pegar patrón»: se pega el texto, se ve cómo lo entiende la app y se añaden las piezas al proyecto.
export default function PegarPatron({ proyecto, editar, cerrar }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  const [texto, setTexto] = useState('')
  const [mp, setMp] = useState(null)
  const [cambios, setCambios] = useState({}) // por pieza: { nombre, cantidad, tipo, fuera }
  const leido = useMemo(() => leerPatron(texto, { mp }), [texto, mp])

  const piezas = leido.piezas.map((pz, i) => {
    const c = cambios[i] ?? {}
    const tipo = TIPOS_PIEZA.find(t => claveTipo(t) === c.tipo) ?? tipoDe(pz) ?? TIPOS_PIEZA[0]
    return { ...pz, nombre: c.nombre ?? pz.nombre, cantidad: c.cantidad ?? pz.cantidad, tipo, fuera: !!c.fuera }
  })
  const elegidas = piezas.filter(p => !p.fuera && p.vueltas.some(v => !('nota' in v)))
  const falta = leido.hayMp && !mp
  const cambiar = (i, k, v) => setCambios(c => ({ ...c, [i]: { ...c[i], [k]: v } }))

  // Pieza del proyecto con ids y lanas de verdad
  function crear(pz, lanaDe) {
    const base = nuevaPieza(pz.tipo.inicio, pz.tipo.cierre, pz.tipo.plano)
    const conLana = e => (e.grupo ? { ...e, grupo: e.grupo.map(conLana) } : e.lana ? { ...e, lana: lanaDe(e.lana) } : e)
    return {
      ...base, nombre: pz.nombre, cantidad: Math.max(1, pz.cantidad),
      vueltas: pz.vueltas.map(v => ('nota' in v ? nuevaNota(v.nota)
        : { ...nuevaVuelta(v.elementos.map(conLana), v.repetir), copias: v.copias, subida: v.subida, ...(v.subidaCuenta && { subidaCuenta: true }) })),
    }
  }

  function anadir() {
    editar(c => {
      const lanaDe = nombre => {
        let l = c.lanas.find(x => x.nombre.toLowerCase() === nombre)
        if (!l) { l = { ...nuevaLana(), nombre, color: TONOS[nombre] ?? '#6aa84f' }; c.lanas.push(l) }
        return l.id
      }
      for (const pz of elegidas) c.piezas.push(crear(pz, lanaDe))
    })
    cerrar()
  }

  return (
    <dialog ref={ref} className="ventana pegar-patron" onClose={cerrar} onClick={e => { if (e.target === ref.current) cerrar() }}>
      <div className="dentro">
        <div className="fila"><h2>Pegar patrón</h2><button onClick={cerrar}>Cerrar</button></div>
        <div className="pegar">
          <div>
            <p className="nota">Copia el patrón de una web o un PDF y pégalo aquí. Sirve en español y en inglés. Cada título seguido de una vuelta 1 se convierte en una pieza.</p>
            <textarea aria-label="Texto del patrón" value={texto} onChange={e => setTexto(e.target.value)} autoFocus
              placeholder={'Cabeza\nV1: 6 pb en un anillo mágico (6)\nV2: 6 aum (12)\nV3: (1 pb, 1 aum) x6 (18)\nV4-V8: 18 pb (18)\nRellenar\n\nBrazos (hacer 2)\nV1: 5 pb en el anillo mágico (5)\n…'} />
          </div>
          <div className="lectura">
            {!texto.trim() && <p className="vacio">Aquí verás cómo lo entiende la app antes de añadirlo.</p>}
            {leido.hayMp && (
              <fieldset className="pregunta-mp">
                <legend>El patrón usa «mp». ¿Qué es aquí?</legend>
                <label><input type="radio" name="mp" checked={mp === 'pb'} onChange={() => setMp('pb')} /> Punto bajo (pb), como en los patrones latinoamericanos</label>
                <label><input type="radio" name="mp" checked={mp === 'mpa'} onChange={() => setMp('mpa')} /> Medio punto alto (mpa)</label>
              </fieldset>
            )}
            {leido.fuera.length > 0 && <p className="nota">No se usan (están antes de la primera pieza): {leido.fuera.map(l => `«${l}»`).join(', ')}</p>}
            {piezas.map((pz, i) => {
              const filas = analizar({ ...pz, inicio: pz.tipo.inicio, cierre: pz.tipo.cierre, vueltas: pz.vueltas.map((v, k) => ({ id: String(k), ...v })) })
              let k = 0
              return (
                <section key={i} className={`pieza-leida${pz.fuera ? ' apagada' : ''}`}>
                  <div className="cabeza">
                    <input aria-label="Nombre de la pieza" value={pz.nombre} onChange={e => cambiar(i, 'nombre', e.target.value)} />
                    <label>Hacer <input type="number" min="1" value={pz.cantidad} onChange={e => cambiar(i, 'cantidad', Number(e.target.value) || 1)} /></label>
                    <select aria-label="Tipo de pieza" value={claveTipo(pz.tipo)} onChange={e => cambiar(i, 'tipo', e.target.value)}>
                      {TIPOS_PIEZA.map(t => <option key={t.nombre} value={claveTipo(t)}>{t.nombre}</option>)}
                    </select>
                    <label><input type="checkbox" checked={!pz.fuera} onChange={e => cambiar(i, 'fuera', !e.target.checked)} /> Añadir</label>
                  </div>
                  <ol>
                    {pz.lineas.map((l, j) => {
                      if (l.tipo === 'titulo' || l.tipo === 'cantidad') return null
                      const f = filas[k++]
                      const avisos = [...(l.avisos ?? []), ...(f?.avisos ?? [])]
                      return (
                        <li key={j} className={l.revisar || avisos.length ? 'revisar' : ''}>
                          <span className="original">{l.texto}</span>
                          <span className="entendido">{l.tipo === 'nota' ? `Nota: ${l.texto}` : f?.texto}</span>
                          {avisos.map(a => <span key={a} className="aviso">⚠ {a}</span>)}
                          {l.tipo === 'nota' && l.revisar && <span className="aviso">⚠ No la entiendo como vuelta: queda como nota</span>}
                        </li>
                      )
                    })}
                  </ol>
                </section>
              )
            })}
          </div>
        </div>
        <div className="fila">
          <span className="nota">{falta ? 'Elige qué es «mp» para poder añadir.' : 'Lo marcado en amarillo conviene revisarlo; luego se puede cambiar en cada pieza.'}</span>
          <button className="principal" disabled={!elegidas.length || falta} onClick={anadir}>
            {elegidas.length === 1 ? 'Añadir 1 pieza' : `Añadir ${elegidas.length} piezas`}
          </button>
        </div>
      </div>
    </dialog>
  )
}
