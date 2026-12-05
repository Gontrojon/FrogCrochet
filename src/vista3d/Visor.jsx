import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { malla } from './geometria.js'

// Vista 3D de una pieza: girar con el botón izquierdo, mover con el derecho, rueda para acercar.
// Pulsar una vuelta (sin arrastrar) la elige en el patrón.
export default function Visor({ pieza, filas, lanas, sel, elegir, redondear, numero }) {
  const caja = useRef(null)
  const escena = useRef(null)
  const elegirRef = useRef(elegir)
  elegirRef.current = elegir

  // Escena, cámara y ratón: una vez
  useEffect(() => {
    const div = caja.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    div.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f74, 2.2))
    const luz = new THREE.DirectionalLight(0xffffff, 1.6)
    luz.position.set(3, 5, 4)
    scene.add(luz)
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1000)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = false
    const grupo = new THREE.Group()
    scene.add(grupo)
    const pintar = () => renderer.render(scene, camera)
    controls.addEventListener('change', pintar)

    const ajustar = () => {
      const w = div.clientWidth, h = div.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      pintar()
    }
    const ro = new ResizeObserver(ajustar)
    ro.observe(div)

    // Clic sin arrastrar: qué vuelta hay bajo el ratón
    let inicio = null
    const abajo = ev => { inicio = [ev.clientX, ev.clientY] }
    const arriba = ev => {
      if (!inicio || Math.hypot(ev.clientX - inicio[0], ev.clientY - inicio[1]) > 4) return
      const r = renderer.domElement.getBoundingClientRect()
      const ray = new THREE.Raycaster()
      ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera)
      const malla = grupo.children.find(o => o.isMesh)
      const hit = malla && ray.intersectObject(malla)[0]
      const id = hit && malla.userData.caraVuelta[hit.faceIndex]
      if (id) elegirRef.current?.(id)
    }
    renderer.domElement.addEventListener('pointerdown', abajo)
    renderer.domElement.addEventListener('pointerup', arriba)

    escena.current = { scene, camera, controls, grupo, pintar, renderer, radio: 0 }
    return () => {
      ro.disconnect()
      controls.dispose()
      grupo.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  // La pieza: cada vez que cambia
  useEffect(() => {
    const e = escena.current
    e.grupo.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
    e.grupo.clear()
    const m = malla(pieza, filas, lanas, sel, { redondear, numero })
    if (m.idx.length) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3))
      g.setAttribute('color', new THREE.Float32BufferAttribute(m.col, 3))
      g.setIndex(m.idx)
      g.computeVertexNormals()
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }))
      mesh.userData.caraVuelta = m.caraVuelta
      e.grupo.add(mesh)
      for (const l of m.lineas) {
        const lg = new THREE.BufferGeometry()
        lg.setAttribute('position', new THREE.Float32BufferAttribute(l.puntos, 3))
        const elegida = l.elegida
        e.grupo.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: elegida ? 0xc28a00 : 0x000000, transparent: !elegida, opacity: elegida ? 1 : 0.18 })))
      }
      // Primera vez: vista por defecto. Después, solo si la pieza cambia mucho de tamaño, sin perder el giro
      const radio = new THREE.Box3().setFromObject(e.grupo).getBoundingSphere(new THREE.Sphere()).radius
      if (!e.radio || Math.abs(radio - e.radio) > e.radio * 0.15) {
        encuadrar(e, !!e.radio)
        e.radio = radio
      }
    }
    e.pintar()
  }, [pieza, filas, lanas, sel, redondear, numero])

  return (
    <div className="visor">
      <div className="lienzo" ref={caja} />
      <button className="centrar" onClick={() => { encuadrar(escena.current); escena.current.pintar() }}>Centrar</button>
    </div>
  )
}

// Coloca la cámara para ver la pieza entera, un poco desde arriba y de lado
function encuadrar({ grupo, camera, controls }, mantenerGiro = false) {
  const esfera = new THREE.Box3().setFromObject(grupo).getBoundingSphere(new THREE.Sphere())
  if (!isFinite(esfera.radius) || esfera.radius === 0) return
  const dist = (esfera.radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.0
  const dir = mantenerGiro ? camera.position.clone().sub(controls.target).normalize() : new THREE.Vector3(0.55, 0.45, 1).normalize()
  controls.target.copy(esfera.center)
  camera.position.copy(esfera.center).add(dir.multiplyScalar(dist))
  camera.near = dist / 100
  camera.far = dist * 10
  camera.updateProjectionMatrix()
  controls.update()
}
