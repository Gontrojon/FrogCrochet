import { lazy, Suspense, useRef, useState } from 'react'
import { analizar } from '../patron/vueltas.js'
import { silueta, aplicar } from '../patron/generador.js'
import { nuevaVuelta } from '../datos/modelo.js'

const Visor = lazy(() => import('../vista3d/Visor.jsx'))

const ANCHO = 460
const CENTRO = 170 // eje de la pieza; a la derecha van los puntos que se arrastran y los números

// Silueta de la pieza (media vuelta a cada lado del eje): un punto por vuelta que se arrastra a los lados.
// Al soltar, la vuelta se reescribe con esos puntos y la siguiente se ajusta para no cambiar el resto.
export default function Forma({ pieza, proyecto, cambiarPieza, deshacer, redondear }) {
  const [arrastre, setArrastre] = useState(null) // { num, T }
  const escala = useRef(null)
  const vista = arrastre ? aplicar(pieza, arrastre.num, arrastre.T).pieza : pieza
  const { vueltas } = silueta(vista)
  const filas = analizar(vista, proyecto.lanas)
  const plana = pieza.inicio === 'plana'

  // Escala fija mientras se arrastra, para que el punto no «baile»
  const mayor = Math.max(12, ...vueltas.map(x => x.max))
  const e = arrastre && escala.current ? escala.current : (CENTRO - 20) / mayor
  const paso = Math.max(14, Math.min(30, 420 / Math.max(1, vueltas.length)))
  const alto = vueltas.length * paso + 40
  const y = i => alto - 24 - i * paso
  const x = n => CENTRO + n * e
  const xi = n => CENTRO - n * e

  const contorno = [
    [CENTRO, alto - 24 + paso * 0.6],
    ...vueltas.map((v, i) => [x(v.total), y(i)]),
    ...vueltas.map((v, i) => [xi(v.total), y(i)]).reverse(),
  ]

  function empezar(ev, v) {
    if (v.fija) return
    ev.currentTarget.ownerSVGElement.setPointerCapture(ev.pointerId)
    escala.current = e
    setArrastre({ num: v.num, T: v.total })
  }
  function mover(ev) {
    if (!arrastre) return
    const svg = ev.currentTarget
    const p = svg.createSVGPoint()
    p.x = ev.clientX
    p.y = ev.clientY
    const local = p.matrixTransform(svg.getScreenCTM().inverse())
    const v = silueta(pieza).vueltas.find(u => u.num === arrastre.num)
    const T = Math.min(v.max, Math.max(v.min, Math.round((local.x - CENTRO) / escala.current)))
    if (T !== arrastre.T) setArrastre({ ...arrastre, T })
  }
  function soltar() {
    if (!arrastre) return
    const r = aplicar(pieza, arrastre.num, arrastre.T)
    setArrastre(null)
    if (r.pieza === pieza) return
    if (r.especiales.length && !confirm(`${r.especiales.map(n => `V${n}`).join(' y ')} ${r.especiales.length > 1 ? 'tienen' : 'tiene'} puntos especiales (otros puntos, hebras, abanicos o varios colores). Si sigues, se reescribe en pb. ¿Seguir?`)) return
    cambiarPieza(pz => { pz.vueltas = r.pieza.vueltas })
  }

  function anadirArriba() {
    cambiarPieza(pz => pz.vueltas.push(nuevaVuelta([{ p: 'pb', n: 1 }], 'fin')))
  }
  function quitarUltima() {
    cambiarPieza(pz => {
      const i = pz.vueltas.findLastIndex(v => !('nota' in v))
      if (i < 0) return
      if (pz.vueltas[i].copias > 1) pz.vueltas[i].copias--
      else pz.vueltas.splice(i, 1)
    })
  }

  if (plana) return <p className="vacio">La forma con ratón es para piezas en redondo (anillo mágico u óvalo).</p>

  const elegida = arrastre?.num
  return (
    <div className="forma">
      <div>
        <p className="nota">Arrastra el punto de cada vuelta a los lados para darle más o menos puntos. La vuelta se reescribe sola con los aumentos o disminuciones repartidos, y la siguiente se ajusta.</p>
        <svg className="silueta" viewBox={`0 0 ${ANCHO} ${alto}`} width={ANCHO} height={alto}
          onPointerMove={mover} onPointerUp={soltar} onPointerCancel={() => setArrastre(null)}>
          <line x1={CENTRO} y1={10} x2={CENTRO} y2={alto - 10} className="eje" />
          <polygon points={contorno.map(p => p.join(',')).join(' ')} className="cuerpo" />
          {vueltas.map((v, i) => (
            <g key={v.num} className={`${v.num === elegida ? 'elegida' : ''} ${v.fija ? 'fija' : ''}`}>
              <line x1={xi(v.total)} y1={y(i)} x2={x(v.total)} y2={y(i)} className="vuelta" />
              <circle cx={x(v.total)} cy={y(i)} r={9} onPointerDown={ev => empezar(ev, v)}>
                <title>{v.fija ? `V${v.num}: la primera vuelta del óvalo no se mueve` : `V${v.num}: arrastra a los lados`}</title>
              </circle>
              <text x={ANCHO - 8} y={y(i) + 5} textAnchor="end">V{v.num} · {v.total}</text>
            </g>
          ))}
        </svg>
        <div className="botones">
          <button onClick={anadirArriba}>Añadir vuelta arriba</button>
          <button onClick={quitarUltima} disabled={!vueltas.length}>Quitar la última</button>
          <button onClick={deshacer}>Deshacer</button>
        </div>
      </div>
      <div>
        <Suspense fallback={<p className="vacio">Cargando la vista 3D…</p>}>
          <Visor pieza={vista} filas={filas} lanas={proyecto.lanas} numero={elegida} redondear={redondear} />
        </Suspense>
        {arrastre && <p className="nota">{filas.find(f => f.desde <= elegida && elegida <= f.hasta)?.texto}</p>}
      </div>
    </div>
  )
}
