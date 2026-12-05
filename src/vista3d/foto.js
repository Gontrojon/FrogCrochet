// Imágenes del 3D para imprimir: una pieza sola o el muñeco montado, en PNG con fondo blanco.
import * as THREE from 'three'
import { analizar } from '../patron/vueltas.js'
import { malla } from './geometria.js'

let renderer = null // uno para todas las fotos (cada uno gasta un contexto WebGL)

function mallaDe(pieza, lanas, opciones) {
  const m = malla(pieza, analizar(pieza, lanas), lanas, null, opciones)
  if (!m.idx.length) return null
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(m.col, 3))
  g.setIndex(m.idx)
  g.computeVertexNormals()
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }))
}

// alto null: el que pida la forma de lo fotografiado (para no dejar franjas en blanco)
function fotografiar(objetos, ancho, alto, direccion) {
  const grupo = new THREE.Group()
  objetos.forEach(o => grupo.add(o))
  const caja = new THREE.Box3().setFromObject(grupo)
  const t = caja.getSize(new THREE.Vector3())
  alto ??= Math.round(Math.min(ancho, Math.max(ancho * 0.35, (ancho * (t.y + 3)) / (t.x + 3))))
  renderer ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(ancho, alto, false)
  renderer.setClearColor(0xffffff, 1)
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f74, 2.2))
  const luz = new THREE.DirectionalLight(0xffffff, 1.6)
  luz.position.set(3, 5, 4)
  scene.add(luz)
  scene.add(grupo)
  const camera = new THREE.PerspectiveCamera(35, ancho / alto, 0.1, 2000)
  // Encuadre ajustado a lo que ocupan las piezas (ancho y alto), para que no sobre blanco
  const centro = caja.getCenter(new THREE.Vector3())
  const tan = Math.tan((camera.fov * Math.PI) / 360)
  const dist = (Math.max(t.y, t.x / camera.aspect) / (2 * tan) + t.z / 2) * 1.12
  camera.position.copy(centro).add(direccion.clone().normalize().multiplyScalar(dist))
  camera.lookAt(centro)
  camera.near = dist / 100
  camera.far = dist * 10
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
  const url = renderer.domElement.toDataURL('image/png')
  grupo.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
  return url
}

export function fotoPieza(pieza, lanas, opciones = {}, tam = 360) {
  const mesh = mallaDe(pieza, lanas, opciones)
  return mesh ? fotografiar([mesh], tam, tam, new THREE.Vector3(0.55, 0.45, 1)) : null
}

// colocadas: lo que da colocaciones() del montaje (pieza, pos, rot)
export function fotoMontaje(proyecto, colocadas, opciones = {}, ancho = 720, alto = null) {
  const mallas = colocadas.flatMap(c => {
    const mesh = mallaDe(c.pieza, proyecto.lanas, opciones)
    if (!mesh) return []
    mesh.geometry.center()
    mesh.position.fromArray(c.pos)
    mesh.rotation.set(...c.rot.map(g => (g * Math.PI) / 180))
    return [mesh]
  })
  return mallas.length ? fotografiar(mallas, ancho, alto, new THREE.Vector3(0.15, 0.25, 1)) : null
}
