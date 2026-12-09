// De lo que da malla() a objetos de Three.js: la tela, los bultos (piña y popcorn), las rayas de hebra
// y, si se piden, las líneas de cada vuelta. Lo usan el 3D del editor, el montaje y las fotos del PDF.
import * as THREE from 'three'

export function piezaThree(m, { lineas = false, emisivo = 0x000000 } = {}) {
  const grupo = new THREE.Group()
  if (!m.idx.length) return grupo
  const material = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: emisivo })

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(m.col, 3))
  g.setIndex(m.idx)
  g.computeVertexNormals()
  const tela = new THREE.Mesh(g, material())
  tela.userData.caraVuelta = m.caraVuelta
  grupo.add(tela)

  if (m.bultos.length) {
    const bola = new THREE.SphereGeometry(1, 14, 10)
    const bultos = new THREE.InstancedMesh(bola, new THREE.MeshStandardMaterial({ roughness: 0.95, emissive: emisivo }), m.bultos.length)
    const mat = new THREE.Matrix4()
    m.bultos.forEach((b, i) => {
      mat.makeScale(b.radio, b.radio * 0.85, b.radio).setPosition(...b.pos)
      bultos.setMatrixAt(i, mat)
      bultos.setColorAt(i, new THREE.Color(...b.color))
    })
    grupo.add(bultos)
  }

  for (const r of m.rayas) {
    const curva = new THREE.CatmullRomCurve3(r.puntos.map(p => new THREE.Vector3(...p)))
    const tubo = new THREE.TubeGeometry(curva, Math.max(4, r.puntos.length * 2), 0.12, 6, false)
    grupo.add(new THREE.Mesh(tubo, new THREE.MeshStandardMaterial({ color: new THREE.Color(...r.color), roughness: 0.95, emissive: emisivo })))
  }

  if (lineas) {
    for (const l of m.lineas) {
      const lg = new THREE.BufferGeometry()
      lg.setAttribute('position', new THREE.Float32BufferAttribute(l.puntos, 3))
      grupo.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: l.elegida ? 0xc28a00 : 0x000000, transparent: !l.elegida, opacity: l.elegida ? 1 : 0.18 })))
    }
  }
  return grupo
}

// Pone el centro de la pieza en el origen (para colocarla y girarla sobre sí misma en el montaje)
export function centrar(grupo) {
  const c = new THREE.Box3().setFromObject(grupo).getCenter(new THREE.Vector3())
  grupo.children.forEach(o => o.position.sub(c))
  return grupo
}

export function liberar(objeto) {
  objeto.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
}
