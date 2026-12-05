import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { analizar } from '../patron/vueltas.js'
import { malla } from './geometria.js'

const grados = r => r.map(g => (g * Math.PI) / 180)

// El muñeco entero. Pulsar una pieza la elige; arrastrarla la mueve (en el plano de la pantalla).
// Arrastrar en el fondo gira la vista; botón derecho la mueve; rueda acerca.
export default function Montaje3D({ proyecto, colocadas, sel, elegir, soltar, redondear }) {
  const caja = useRef(null)
  const escena = useRef(null)
  const avisos = useRef({ elegir, soltar })
  avisos.current = { elegir, soltar }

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
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 2000)
    const controls = new OrbitControls(camera, renderer.domElement)
    const grupo = new THREE.Group()
    scene.add(grupo)
    const pintar = () => renderer.render(scene, camera)
    controls.addEventListener('change', pintar)
    const ro = new ResizeObserver(() => {
      const w = div.clientWidth, h = div.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      pintar()
    })
    ro.observe(div)

    const ray = new THREE.Raycaster()
    const rayo = ev => {
      const r = renderer.domElement.getBoundingClientRect()
      ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera)
      return ray
    }
    let arrastre = null
    const abajo = ev => {
      if (ev.button !== 0) return
      const hit = rayo(ev).intersectObjects(grupo.children)[0]
      if (!hit) return
      const mesh = hit.object
      avisos.current.elegir(mesh.userData.clave)
      // Se mueve en el plano que mira a la cámara y pasa por la pieza
      const normal = camera.getWorldDirection(new THREE.Vector3())
      const plano = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, mesh.position)
      arrastre = { mesh, plano, desfase: hit.point.clone().sub(mesh.position), inicio: mesh.position.clone() }
      controls.enabled = false
      renderer.domElement.setPointerCapture(ev.pointerId)
    }
    const mover = ev => {
      if (!arrastre) return
      const p = rayo(ev).ray.intersectPlane(arrastre.plano, new THREE.Vector3())
      if (!p) return
      arrastre.mesh.position.copy(p.sub(arrastre.desfase))
      pintar()
    }
    const arriba = () => {
      if (!arrastre) return
      const { mesh, inicio } = arrastre
      arrastre = null
      controls.enabled = true
      if (mesh.position.distanceTo(inicio) > 0.05) {
        avisos.current.soltar(mesh.userData.clave, mesh.position.toArray().map(n => Math.round(n * 10) / 10))
      }
    }
    renderer.domElement.addEventListener('pointerdown', abajo)
    renderer.domElement.addEventListener('pointermove', mover)
    renderer.domElement.addEventListener('pointerup', arriba)
    renderer.domElement.addEventListener('pointercancel', arriba)

    escena.current = { camera, controls, grupo, pintar, encuadrada: false }
    return () => {
      ro.disconnect()
      controls.dispose()
      grupo.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  useEffect(() => {
    const e = escena.current
    e.grupo.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
    e.grupo.clear()
    for (const c of colocadas) {
      const m = malla(c.pieza, analizar(c.pieza, proyecto.lanas), proyecto.lanas, null, { redondear })
      if (!m.idx.length) continue
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3))
      g.setAttribute('color', new THREE.Float32BufferAttribute(m.col, 3))
      g.setIndex(m.idx)
      g.computeVertexNormals()
      g.center() // la posición guardada es el centro de la pieza, y gira sobre él
      const elegida = c.clave === sel
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: elegida ? 0x5a4200 : 0x000000,
      }))
      mesh.position.fromArray(c.pos)
      mesh.rotation.set(...grados(c.rot))
      mesh.userData.clave = c.clave
      e.grupo.add(mesh)
    }
    if (!e.encuadrada && e.grupo.children.length) { encuadrar(e); e.encuadrada = true }
    e.pintar()
  }, [proyecto, colocadas, sel, redondear])

  return (
    <div className="visor">
      <div className="lienzo montaje" ref={caja} />
      <button className="centrar" onClick={() => { encuadrar(escena.current); escena.current.pintar() }}>Centrar</button>
    </div>
  )
}

function encuadrar({ grupo, camera, controls }) {
  const esfera = new THREE.Box3().setFromObject(grupo).getBoundingSphere(new THREE.Sphere())
  if (!isFinite(esfera.radius) || !esfera.radius) return
  const dist = (esfera.radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.1
  controls.target.copy(esfera.center)
  camera.position.copy(esfera.center).add(new THREE.Vector3(0.15, 0.25, 1).normalize().multiplyScalar(dist))
  camera.near = dist / 100
  camera.far = dist * 10
  camera.updateProjectionMatrix()
  controls.update()
}
