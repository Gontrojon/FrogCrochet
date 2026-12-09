import { useEffect, useState } from 'react'
import Diagrama from './Diagrama.jsx'
import { analizar } from '../patron/vueltas.js'
import { tipoDe } from '../datos/modelo.js'
import { colocaciones } from '../vista3d/montaje.js'
import { leerPref } from '../datos/progreso.js'

const nombreTipo = pz => tipoDe(pz)?.nombre
const fecha = t => new Date(t).toLocaleDateString('es-ES')

// Los enlaces (http/https) de una nota salen como enlaces, que en el PDF se pueden pulsar
const conEnlaces = texto => texto.split(/(https?:\/\/[^\s]+)/g).map((trozo, i) => (i % 2 ? <a key={i} href={trozo}>{trozo}</a> : trozo))

function NotaHoja({ n, fotos }) {
  return (
    <div className="nota-hoja">
      <p><strong>{new Date(n.fecha + 'T12:00').toLocaleDateString('es-ES')}</strong> {conEnlaces(n.texto)}</p>
      {fotos && n.fotos.length > 0 && (
        <div className="fotos">{n.fotos.map((f, i) => <img key={i} src={f} alt={`Foto ${i + 1} de la nota`} />)}</div>
      )}
    </div>
  )
}

// Página para imprimir o guardar en PDF (desde el diálogo de imprimir del navegador).
// Arriba se elige qué sale; eso no se imprime.
export default function Imprimir({ proyecto: p, volver }) {
  const [piezas, setPiezas] = useState(() => new Set(p.piezas.map(pz => pz.id)))
  const [partes, setPartes] = useState({ montaje: true, materiales: true, fotos3d: true, diagramas: true, notas: true, fotos: true })
  const [imagenes, setImagenes] = useState(null)
  const redondear = leerPref('puntaRedonda', 'si') !== 'no'

  // Las imágenes del 3D se hacen una vez al abrir (Three.js se carga solo aquí)
  useEffect(() => {
    let vivo = true
    import('../vista3d/foto.js').then(({ fotoPieza, fotoMontaje }) => {
      if (!vivo) return
      const opciones = { redondear }
      const fotos = { montaje: p.piezas.length ? fotoMontaje(p, colocaciones(p, opciones), opciones) : null }
      for (const pz of p.piezas) fotos[pz.id] = fotoPieza(pz, p.lanas, opciones)
      setImagenes(fotos)
    }).catch(() => vivo && setImagenes({}))
    return () => { vivo = false }
  }, [])

  const marcar = (id, si) => setPiezas(s => { const n = new Set(s); if (si) n.add(id); else n.delete(id); return n })
  const parte = (k, texto) => (
    <label className="opcion"><input type="checkbox" checked={partes[k]} onChange={e => setPartes({ ...partes, [k]: e.target.checked })} /> {texto}</label>
  )
  const nombreLana = id => p.lanas.find(l => l.id === id)?.nombre
  const elegidas = p.piezas.filter(pz => piezas.has(pz.id))
  const notasMateriales = p.notas.filter(n => n.materiales)
  const otrasNotas = p.notas.filter(n => !n.materiales)

  return (
    <main className="pagina">
      <div className="no-imprimir">
        <button className="volver" onClick={volver}>← {p.nombre}</button>
        <div className="cabecera">
          <h1>Imprimir o guardar en PDF</h1>
          <button className="principal enorme" disabled={!imagenes} onClick={() => window.print()}>{imagenes ? 'Imprimir / PDF' : 'Preparando imágenes…'}</button>
        </div>
        <section className="panel">
          <p className="nota">Para un PDF, en la ventana de imprimir elige «Guardar como PDF» (o «Microsoft Print to PDF»).</p>
          <h3>Qué sale</h3>
          <div className="botones">
            {parte('montaje', 'Muñeco montado')}
            {parte('materiales', 'Materiales')}
            {parte('fotos3d', '3D de cada pieza')}
            {parte('diagramas', 'Diagrama de cada pieza')}
            {parte('notas', 'Notas')}
            {parte('fotos', 'Fotos de las notas')}
          </div>
          <h3>Piezas</h3>
          <div className="botones">
            {p.piezas.map(pz => (
              <label key={pz.id} className="opcion"><input type="checkbox" checked={piezas.has(pz.id)} onChange={e => marcar(pz.id, e.target.checked)} /> {pz.nombre}</label>
            ))}
          </div>
        </section>
      </div>

      <article className="hoja">
        <h1>{p.nombre}</h1>
        {partes.montaje && imagenes?.montaje && <img className="foto-montaje" src={imagenes.montaje} alt={`${p.nombre} montado`} />}

        {partes.materiales && (
          <section>
            <h2>Materiales</h2>
            {p.ganchillo && <p>Ganchillo: <strong>{p.ganchillo}</strong></p>}
            {p.lanas.length > 0 && (
              <ul className="lanas-hoja">
                {p.lanas.map(l => <li key={l.id}><span className="muestra" style={{ background: l.color }} /> {l.nombre}</li>)}
              </ul>
            )}
            {notasMateriales.map(n => <NotaHoja key={n.id} n={n} fotos={partes.fotos} />)}
          </section>
        )}

        {elegidas.length > 0 && (
          <>
            <h2>Patrón</h2>
            <p className="leer-antes">⚠ Leer bien el patrón antes de empezar</p>
          </>
        )}
        {elegidas.map(pz => {
          const filas = analizar(pz, p.lanas)
          return (
            <section key={pz.id} className="pieza-hoja">
              <h2>{pz.nombre}{pz.cantidad > 1 && <small> · hacer {pz.cantidad}</small>}</h2>
              <p className="nota">
                {nombreTipo(pz)}{pz.lana && ` · ${nombreLana(pz.lana)}`}{pz.aplastada && ' · sin relleno'}
                {pz.cantidad > 1 && ' · una columna de casillas por cada una'}
              </p>
              <div className="pieza-cuerpo">
                <ol className="patron-hoja">
                  {filas.map(f => {
                    const vueltas = f.nota !== undefined ? 1 : f.hasta - f.desde + 1
                    return (
                      <li key={f.id} className={f.nota !== undefined ? 'es-nota' : ''}>
                        <span className="casillas">
                          {Array.from({ length: pz.cantidad }, (_, c) => (
                            <span key={c} className="copia">{Array.from({ length: vueltas }, (_, k) => <span key={k} className="casilla" />)}</span>
                          ))}
                        </span>
                        <span>{f.texto}{f.avisos.map(a => <em key={a} className="aviso"> ⚠ {a}</em>)}</span>
                      </li>
                    )
                  })}
                </ol>
                {partes.fotos3d && imagenes?.[pz.id] && <img className="foto-pieza" src={imagenes[pz.id]} alt={`${pz.nombre} en 3D`} />}
              </div>
              {partes.diagramas && <Diagrama pieza={pz} filas={filas} lanas={p.lanas} className="hoja" />}
            </section>
          )
        })}

        {partes.notas && otrasNotas.length > 0 && (
          <section>
            <h2>Notas</h2>
            {otrasNotas.map(n => <NotaHoja key={n.id} n={n} fotos={partes.fotos} />)}
          </section>
        )}
        <p className="pie">FrogCrochet · {fecha(Date.now())}</p>
      </article>
    </main>
  )
}
