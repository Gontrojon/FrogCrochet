// Dibuja el diagrama de símbolos de una pieza (SVG). Símbolos habituales:
// × punto bajo · T medio punto alto · T con raya punto alto · óvalo cadeneta · punto negro punto deslizado
// aumento: dos × que salen del mismo punto (V) · disminución: dos patas que se juntan (Λ)
// piña: varios pa unidos arriba · popcorn: óvalo con rayas · hebra trasera ∪ / delantera ∩ bajo el punto
import { useMemo } from 'react'
import { diagrama } from '../patron/diagrama.js'

const G = 0.07 // grosor de línea
const resta = (a, b) => [a[0] - b[0], a[1] - b[1]]
const mas = (a, v, k = 1) => [a[0] + v[0] * k, a[1] + v[1] * k]
const unit = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l] }
const perp = u => [-u[1], u[0]]
// En pantalla y crece hacia abajo
const P = p => `${p[0].toFixed(3)},${(-p[1]).toFixed(3)}`
const linea = (a, b, k) => <line key={k} x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} />

// Color de lana, oscurecido si es muy claro para que se vea sobre el papel
function tinta(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex ?? '')) return '#333333'
  const n = parseInt(hex.slice(1), 16)
  let c = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  const luz = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255
  if (luz > 0.7) c = c.map(x => Math.round(x * (0.7 / luz) * 0.8))
  return `rgb(${c.join(',')})`
}

function aspa(m, u, s, k) {
  const n = perp(u)
  const d1 = unit(mas(u, n)), d2 = unit(mas(u, n, -1))
  return [linea(mas(m, d1, -s), mas(m, d1, s), k + 'a'), linea(mas(m, d2, -s), mas(m, d2, s), k + 'b')]
}
function ovalo(c, u, rx, ry, k, relleno = 'none') {
  const ang = (Math.atan2(-u[1], u[0]) * 180) / Math.PI
  return <ellipse key={k} cx={c[0]} cy={-c[1]} rx={rx} ry={ry} transform={`rotate(${ang} ${c[0]} ${-c[1]})`} fill={relleno} />
}

function simbolo(s, i) {
  const out = []
  const b = s.b
  // punto deslizado: óvalo relleno, tumbado a lo largo de la vuelta
  if (s.p === 'pd') return [<g key={i} stroke="none">{ovalo(b, perp(s.arriba ?? [0, 1]), 0.22, 0.13, 'o', 'currentColor')}</g>]
  if (s.p === 'subida') {
    const u = unit(resta(s.b, s.a)), L = Math.hypot(...resta(s.b, s.a))
    for (let k = 0; k < s.n; k++) out.push(ovalo(mas(s.a, u, (L * (k + 0.5)) / s.n), u, Math.min(0.3, L / s.n / 2), 0.13, `${i}-${k}`))
    return out
  }
  // cadeneta: siempre tumbada a lo largo de la vuelta, en su sitio (también si va «sobre el hueco»)
  if (s.p === 'cad') return [ovalo(b, s.arriba ? perp(s.arriba) : unit(s.lado ?? [1, 0]), 0.3, 0.14, i)]

  const bases = s.bases ?? (s.a ? [s.a] : [mas(b, [0, -1])])
  const a = bases.length > 1 ? [(bases[0][0] + bases[1][0]) / 2, (bases[0][1] + bases[1][1]) / 2] : bases[0]
  const u = unit(resta(b, a)), L = Math.hypot(...resta(b, a))
  const n = perp(u)
  const pie = mas(a, u, Math.min(0.25, L * 0.2)) // un poco por encima de la base, para no pisar la vuelta anterior
  const cabeza = mas(b, u, -0.05)

  switch (s.p) {
    case 'pb':
    case 'aum':
      if (s.abierto) out.push(linea(pie, mas(b, u, -0.5), i + 'p'))
      out.push(...aspa(mas(b, u, -0.3), s.arriba ?? u, 0.22, i))
      break
    case 'dism':
      for (const [k, q] of bases.entries()) out.push(linea(mas(q, unit(resta(b, q)), 0.25), mas(b, u, -0.55), `${i}l${k}`))
      out.push(...aspa(mas(b, u, -0.3), s.arriba ?? u, 0.22, i))
      break
    case 'mpa':
    case 'pa':
    case 'pad':
    case 'pat': {
      out.push(linea(pie, cabeza, i + 'p'), linea(mas(cabeza, n, -0.25), mas(cabeza, n, 0.25), i + 't'))
      // las rayitas cruzadas: una el punto alto, dos el doble, tres el triple
      const rayas = { pa: 1, pad: 2, pat: 3 }[s.p] ?? 0
      const largo = Math.hypot(...resta(cabeza, pie))
      for (let k = 0; k < rayas; k++) {
        const m = mas(pie, u, largo * (0.5 + (k - (rayas - 1) / 2) * 0.16))
        out.push(linea(mas(mas(m, n, -0.18), u, -0.1), mas(mas(m, n, 0.18), u, 0.1), i + 'r' + k))
      }
      break
    }
    case 'pina':
      // cinco patas que salen de la base y se juntan arriba
      for (let k = -2; k <= 2; k++) {
        const m = mas(mas(pie, u, L * 0.45), n, k * 0.12)
        out.push(<path key={`${i}f${k}`} d={`M${P(pie)} Q${P(mas(m, n, k * 0.12))} ${P(cabeza)}`} fill="none" />)
      }
      out.push(linea(mas(cabeza, n, -0.25), mas(cabeza, n, 0.25), i + 't'))
      break
    case 'popcorn': {
      const c = mas(pie, u, Math.hypot(...resta(cabeza, pie)) * 0.5), largo = Math.hypot(...resta(cabeza, pie)) / 2
      out.push(ovalo(c, u, largo, 0.3, i + 'o'))
      for (let k = -1; k <= 1; k++) out.push(linea(mas(mas(c, n, k * 0.13), u, -largo * 0.7), mas(mas(c, n, k * 0.13), u, largo * 0.7), `${i}i${k}`))
      break
    }
    default:
      out.push(linea(pie, cabeza, i))
  }
  if (s.hebra) {
    // ∪ hebra trasera, ∩ hebra delantera, justo encima de la base
    const q = mas(a, u, 0.12), dir = s.hebra === 'trasera' ? -1 : 1
    out.push(<path key={i + 'h'} d={`M${P(mas(q, n, -0.2))} Q${P(mas(q, u, dir * 0.25))} ${P(mas(q, n, 0.2))}`} fill="none" />)
  }
  return out
}

// onPunto: si se pasa, cada símbolo se puede pulsar (para editarlo); marcado: el símbolo elegido, resaltado
export default function Diagrama({ pieza, filas, lanas = [], sel = null, numero = null, elegir, onPunto, marcado, className = '' }) {
  const esMarcado = s => marcado && s.ref && s.ref.id === marcado.id && s.ref.copia === marcado.copia && s.ref.unidad === marcado.unidad
  const d = useMemo(() => diagrama(pieza, filas), [pieza, filas])
  const color = id => tinta(lanas.find(l => l.id === id)?.color)
  const [x0, y0, x1, y1] = d.caja
  const elegida = v => (numero ? v.num === numero : sel != null && v.id === sel)
  const hay = d.vueltas.some(elegida)
  const pref = pieza.inicio === 'plana' ? 'F' : 'V'
  if (!d.vueltas.length) return <p className="vacio">Aún no hay vueltas para dibujar.</p>
  return (
    <svg className={`diagrama ${className}`} viewBox={`${x0} ${-y1} ${x1 - x0} ${y1 - y0}`} role="img" aria-label={`Diagrama de ${pieza.nombre}`}>
      <g stroke="#888" strokeWidth={G} fill="none">
        {d.centro?.tipo === 'anillo' && <circle cx={0} cy={0} r={d.centro.r} />}
        {d.centro?.tipo === 'cadena' && Array.from({ length: d.centro.n }, (_, k) => {
          const t = d.centro.n > 1 ? k / (d.centro.n - 1) : 0.5
          const c = [d.centro.desde[0] + (d.centro.hasta[0] - d.centro.desde[0]) * t, 0]
          return ovalo(c, [1, 0], Math.min(0.45, d.centro.n > 1 ? (d.centro.hasta[0] - d.centro.desde[0]) / (d.centro.n - 1) / 2 : 0.45), 0.16, 'c' + k)
        })}
      </g>
      {d.vueltas.map(v => {
        const sel = elegida(v)
        return (
          <g key={`${v.id}-${v.num}`} className={`vuelta-diagrama${sel ? ' sel' : ''}`} opacity={hay && !sel ? 0.45 : 1}
            strokeWidth={sel ? G * 1.8 : G} strokeLinecap="round" fill="none"
            onClick={elegir ? () => elegir(v.id, v.num) : undefined} style={elegir ? { cursor: 'pointer' } : undefined}>
            {v.simbolos.map((s, i) => {
              const c = esMarcado(s) ? '#c28a00' : color(s.lana)
              const pulsable = onPunto && s.ref
              // zona de pulsar más grande que las rayitas, invisible
              const centro = s.a ? [(s.a[0] + s.b[0] * 2) / 3, (s.a[1] + s.b[1] * 2) / 3] : s.b
              return (
                <g key={i} stroke={c} color={c} strokeWidth={esMarcado(s) ? G * 2.2 : undefined}
                  onClick={pulsable ? ev => { ev.stopPropagation(); onPunto(s.ref) } : undefined}
                  style={pulsable ? { cursor: 'pointer' } : undefined}>
                  {pulsable && <circle cx={centro[0]} cy={-centro[1]} r={0.42} fill="transparent" stroke="none" />}
                  {simbolo(s, i)}
                </g>
              )
            })}
            <text x={v.etiqueta[0]} y={-v.etiqueta[1]} fontSize={0.6} fill={sel ? '#c28a00' : '#777'} stroke="none" textAnchor="middle" dominantBaseline="middle">{pref}{v.num}</text>
          </g>
        )
      })}
    </svg>
  )
}
