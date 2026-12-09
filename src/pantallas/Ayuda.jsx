import { useEffect, useRef, useState } from 'react'
import { GUIA } from './guia.jsx'
import { PUNTOS } from '../patron/puntos.js'

// Único sitio de la web donde se ven los atajos. Si se añade uno al editor, se apunta aquí.
const OTROS = [
  ['Editar el punto marcado (pulsa un punto para marcarlo; si no, es el último)', [
    [['A', '←'], 'Resta 1 (en una repetición, a las veces)'],
    [['D', '→'], 'Suma 1'],
    [['T'], 'Pone o quita la hebra trasera (BLO)'],
    [['F'], 'Pone o quita la hebra delantera (FLO)'],
    [['X'], 'Pone o quita «en el mismo punto» (abanico)'],
    [['H'], 'Pone o quita «en el hueco» (dentro del hueco de una cadeneta; en una cd, «sobre el hueco»)'],
    [['Supr'], 'Quita el punto'],
  ]],
  ['Vueltas', [
    [['W', '↑'], 'Ir a la vuelta anterior'],
    [['S', '↓'], 'Ir a la vuelta siguiente'],
    [['Intro'], 'Nueva vuelta recta debajo'],
    [['N'], 'Añadir nota debajo'],
    [['Espacio'], 'El siguiente punto va aparte'],
    [['R'], 'Abrir o cerrar «Repetir una parte»'],
  ]],
  ['Deshacer (en el editor de piezas y en el montaje)', [
    [['Ctrl + Z'], 'Deshacer'],
    [['Ctrl + Y'], 'Rehacer'],
  ]],
  ['Modo tejer', [
    [['Espacio'], 'Suma 1 al contador'],
    [['Borrar'], 'Resta 1 (al principio de una vuelta, vuelve a la anterior)'],
    [['Intro'], 'Vuelta hecha (o «Hecho» en una nota)'],
  ]],
  ['Esta ayuda', [
    [['?'], 'Abrir la ayuda'],
    [['Esc'], 'Cerrarla'],
  ]],
]

const teclas = lista => lista.map((t, i) => <span key={t}>{i > 0 && ' o '}<kbd>{t}</kbd></span>)

export default function Ayuda({ abierta, cerrar }) {
  const ref = useRef(null)
  const [apartado, setApartado] = useState(GUIA[0].id)
  useEffect(() => {
    const d = ref.current
    if (abierta && !d.open) d.showModal()
    if (!abierta && d.open) d.close()
  }, [abierta])

  const atajos = (
    <>
      <p className="nota">Funcionan cuando no se está escribiendo en una casilla. Las de puntos, vueltas y deshacer son del editor de piezas (y de la ventana del diagrama).</p>
      <h3>Añadir punto</h3>
      <table>
        <tbody>
          {Object.values(PUNTOS).filter(p => p.teclas.length).map(p => (
            <tr key={p.abrev}><td>{teclas(p.teclas.map(t => t.toUpperCase()))}</td><td>{p.nombre} ({p.abrev})</td></tr>
          ))}
        </tbody>
      </table>
      {OTROS.map(([titulo, filas]) => (
        <div key={titulo}>
          <h3>{titulo}</h3>
          <table>
            <tbody>
              {filas.map(([t, que]) => <tr key={que}><td>{teclas(t)}</td><td>{que}</td></tr>)}
            </tbody>
          </table>
        </div>
      ))}
    </>
  )
  const apartados = [...GUIA, { id: 'atajos', titulo: 'Atajos de teclado', contenido: atajos }]
  const actual = apartados.find(a => a.id === apartado) ?? apartados[0]

  return (
    <dialog ref={ref} className="ayuda" onClose={cerrar} onClick={e => { if (e.target === ref.current) cerrar() }}>
      <div className="dentro">
        <div className="fila"><h2>Ayuda</h2><button onClick={cerrar}>Cerrar</button></div>
        <div className="guia">
          <nav aria-label="Apartados de la ayuda">
            {apartados.map(a => (
              <button key={a.id} className={a.id === actual.id ? 'principal' : ''} aria-current={a.id === actual.id} onClick={() => setApartado(a.id)}>{a.titulo}</button>
            ))}
          </nav>
          <article>
            <h3>{actual.titulo}</h3>
            {actual.contenido}
          </article>
        </div>
      </div>
    </dialog>
  )
}
