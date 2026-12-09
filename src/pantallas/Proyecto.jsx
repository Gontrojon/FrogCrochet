import { useState } from 'react'
import { TIPOS_PIEZA, tipoDe, nuevaPieza, nuevaLana, nuevaNotaProyecto } from '../datos/modelo.js'
import { reducirFoto } from '../datos/fotos.js'
import { analizar } from '../patron/vueltas.js'
import PegarPatron from './PegarPatron.jsx'

const nombreTipo = pz => tipoDe(pz)?.nombre

export default function Proyecto({ proyecto: p, editar, volver, abrirPieza, tejerPieza, montar, imprimir, avisar }) {
  const [nota, setNota] = useState('')
  const [pegar, setPegar] = useState(false)

  function quitarLana(id) {
    editar(c => {
      c.lanas = c.lanas.filter(l => l.id !== id)
      for (const pz of c.piezas) {
        if (pz.lana === id) pz.lana = null
        for (const v of pz.vueltas) {
          for (const e of (v.elementos ?? []).flatMap(e => e.grupo ?? [e])) if (e.lana === id) delete e.lana
        }
      }
    })
  }

  async function anadirFotos(notaId, archivos) {
    try {
      const fotos = await Promise.all([...archivos].map(f => reducirFoto(f)))
      editar(c => c.notas.find(n => n.id === notaId)?.fotos.push(...fotos))
    } catch {
      avisar('No se ha podido leer alguna de las fotos.')
    }
  }

  return (
    <main className="pagina">
      <div className="fila">
        <button className="volver" onClick={volver}>← Mis amigurumis</button>
        <button onClick={imprimir}>Imprimir / PDF</button>
      </div>
      <input className="titulo" aria-label="Nombre del proyecto" value={p.nombre} onChange={e => editar(c => { c.nombre = e.target.value })} />

      <div className="rejilla">
        <section className="panel">
          <div className="fila"><h2>Piezas</h2>{p.piezas.length > 0 && <button className="principal" onClick={montar}>Montaje</button>}</div>
          {!p.piezas.length && <p className="vacio">Todavía no hay piezas.</p>}
          <ul className="lista">
            {p.piezas.map(pz => {
              const filas = analizar(pz, p.lanas)
              const vueltas = filas.findLast(f => f.hasta)?.hasta ?? 0
              const avisos = filas.reduce((s, f) => s + f.avisos.length, 0)
              return (
                <li key={pz.id}>
                  <button className="abrir" onClick={() => abrirPieza(pz.id)}>
                    <strong>{pz.nombre}{pz.cantidad > 1 && ` (x${pz.cantidad})`}</strong>
                    <span>{nombreTipo(pz)} · {vueltas} {vueltas === 1 ? 'vuelta' : 'vueltas'}{avisos > 0 && <b className="aviso"> · ⚠ {avisos}</b>}</span>
                  </button>
                  <button onClick={() => tejerPieza(pz.id)}>Tejer</button>
                  <button className="peligro" aria-label={`Borrar ${pz.nombre}`}
                    onClick={() => confirm(`¿Borrar la pieza «${pz.nombre}»?`) && editar(c => { c.piezas = c.piezas.filter(x => x.id !== pz.id) })}>✕</button>
                </li>
              )
            })}
          </ul>
          <h3>Añadir pieza</h3>
          <div className="botones">
            {TIPOS_PIEZA.map(t => (
              <button key={t.nombre} onClick={() => { const pz = nuevaPieza(t.inicio, t.cierre, t.plano); editar(c => c.piezas.push(pz)); abrirPieza(pz.id) }}>{t.nombre}</button>
            ))}
          </div>
          <button onClick={() => setPegar(true)}>Pegar patrón (texto)…</button>
          {pegar && <PegarPatron proyecto={p} editar={editar} cerrar={() => setPegar(false)} />}
        </section>

        <section className="panel">
          <h2>Materiales</h2>
          <label className="campo">Tamaño de ganchillo
            <input value={p.ganchillo} placeholder="3 mm" onChange={e => editar(c => { c.ganchillo = e.target.value })} />
          </label>
          <h3>Lanas</h3>
          <ul className="lanas">
            {p.lanas.map(l => (
              <li key={l.id}>
                <input type="color" aria-label="Color" value={l.color} onChange={e => editar(c => { c.lanas.find(x => x.id === l.id).color = e.target.value })} />
                <input aria-label="Nombre de la lana" value={l.nombre} onChange={e => editar(c => { c.lanas.find(x => x.id === l.id).nombre = e.target.value })} />
                <button className="peligro" aria-label={`Quitar ${l.nombre}`} onClick={() => quitarLana(l.id)}>✕</button>
              </li>
            ))}
          </ul>
          <button onClick={() => editar(c => c.lanas.push(nuevaLana()))}>Añadir lana</button>
        </section>

        <section className="panel ancho">
          <h2>Notas</h2>
          <textarea value={nota} placeholder="Escribe una nota…" onChange={e => setNota(e.target.value)} />
          <button className="principal" disabled={!nota.trim()} onClick={() => { editar(c => c.notas.unshift(nuevaNotaProyecto(nota.trim()))); setNota('') }}>Añadir nota</button>
          <ul className="notas">
            {p.notas.map(n => (
              <li key={n.id}>
                <div className="fila">
                  <span className="fecha">{new Date(n.fecha + 'T12:00').toLocaleDateString('es-ES')}</span>
                  <label className="opcion"><input type="checkbox" checked={!!n.materiales}
                    onChange={e => editar(c => { const x = c.notas.find(y => y.id === n.id); if (e.target.checked) x.materiales = true; else delete x.materiales })} /> De materiales</label>
                  <label className="boton">Añadir fotos
                    <input type="file" accept="image/*" multiple hidden onChange={e => { anadirFotos(n.id, e.target.files); e.target.value = '' }} />
                  </label>
                  <button className="peligro" onClick={() => confirm('¿Borrar esta nota y sus fotos?') && editar(c => { c.notas = c.notas.filter(x => x.id !== n.id) })}>Borrar</button>
                </div>
                <textarea aria-label="Texto de la nota" value={n.texto} onChange={e => editar(c => { c.notas.find(x => x.id === n.id).texto = e.target.value })} />
                {n.fotos.length > 0 && (
                  <div className="fotos">
                    {n.fotos.map((f, i) => (
                      <figure key={i}>
                        <img src={f} alt={`Foto ${i + 1} de la nota`} />
                        <button className="peligro" aria-label="Quitar foto" onClick={() => editar(c => { c.notas.find(x => x.id === n.id).fotos.splice(i, 1) })}>✕</button>
                      </figure>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}
