import * as THREE from 'three'
import { Font } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { place, turnAt } from './path.js'
import fontData from './dela-gothic-one.json'

export const font = new Font(fontData)

export function textGeometry(text, size, depth = 0.35) {
  const g = new TextGeometry(text, { font, size, depth, curveSegments: 5, bevelEnabled: false })
  g.computeBoundingBox()
  g.translate(-g.boundingBox.min.x, 0, 0)
  g.computeBoundingBox()
  return g
}

const flat = (g) => (g.index ? g.toNonIndexed() : g)
const unit = {
  box: flat(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)),
  ball: flat(new THREE.IcosahedronGeometry(1, 1)),
  pane: flat(new THREE.PlaneGeometry(1, 1)),
  wedge: (() => {
    // a box with its top edge pushed to the back: roofs and ramps
    const g = flat(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0))
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setX(i, -0.5)
    g.computeVertexNormals()
    return g
  })(),
}
const round = {}
function cylinder(top, seg) {
  const key = `${top}/${seg}`
  round[key] ??= flat(new THREE.CylinderGeometry(top, 1, 1, seg).translate(0, 0.5, 0))
  return round[key]
}

const c = new THREE.Color()
const m = new THREE.Matrix4()
const nm = new THREE.Matrix3()
const q = new THREE.Quaternion()
const e = new THREE.Euler()
const v = new THREE.Vector3()
const pos = new THREE.Vector3()
const scl = new THREE.Vector3()

/**
 * Collects lots of simple shapes and turns them into two meshes: one that is
 * lit, one that glows. That keeps the whole world cheap to draw.
 */
export class Kit {
  constructor({ local = false } = {}) {
    this.local = local // true: x, y, z are plain coordinates, for things that move
    this.solid = { p: [], n: [], c: [] }
    this.glow = { p: [], n: [], c: [] }
  }

  add(geometry, s, y, z, sx, sy, sz, color, o = {}) {
    const out = o.glow ? this.glow : this.solid
    if (this.local) {
      pos.set(s, y, z)
      e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)
    } else {
      place(s, y, z, pos)
      e.set(o.rx ?? 0, (o.ry ?? 0) - turnAt(s), o.rz ?? 0, 'YXZ')
    }
    q.setFromEuler(e)
    m.compose(pos, q, scl.set(sx, sy, sz))
    nm.getNormalMatrix(m)
    c.set(color)
    if (o.vary) c.offsetHSL(0, 0, (Math.random() - 0.5) * o.vary)
    const gp = geometry.attributes.position
    const gn = geometry.attributes.normal
    for (let i = 0; i < gp.count; i++) {
      v.fromBufferAttribute(gp, i).applyMatrix4(m)
      out.p.push(v.x, v.y, v.z)
      v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize()
      out.n.push(v.x, v.y, v.z)
      out.c.push(c.r, c.g, c.b)
    }
    return this
  }

  /** y is the bottom of the box. */
  box(s, y, z, w, h, d, color, o) {
    return this.add(unit.box, s, y, z, w, h, d, color, o)
  }
  wedge(s, y, z, w, h, d, color, o) {
    return this.add(unit.wedge, s, y, z, w, h, d, color, o)
  }
  cyl(s, y, z, r, h, color, { top = 1, seg = 10, ...o } = {}) {
    return this.add(cylinder(top, seg), s, y, z, r, h, r, color, o)
  }
  ball(s, y, z, r, color, { squash = 1, ...o } = {}) {
    return this.add(unit.ball, s, y, z, r, r * squash, r, color, o)
  }
  pane(s, y, z, w, h, color, o) {
    return this.add(unit.pane, s, y, z, w, h, 1, color, { glow: true, ...o })
  }
  text(text, s, y, z, size, color, { depth = 0.35, center = false, ...o } = {}) {
    const g = textGeometry(text, size, depth)
    if (center) g.translate(-g.boundingBox.max.x / 2, 0, 0)
    this.add(flat(g), s, y, z, 1, 1, 1, color, o)
    g.dispose()
    return this
  }

  build() {
    const group = new THREE.Group()
    const make = (d, material, shadow) => {
      if (!d.p.length) return
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3))
      g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3))
      const mesh = new THREE.Mesh(g, material)
      mesh.castShadow = shadow
      mesh.receiveShadow = shadow
      group.add(mesh)
    }
    make(this.solid, solidMaterial, true)
    make(this.glow, glowMaterial, false)
    return group
  }
}

export const solidMaterial = new THREE.MeshLambertMaterial({ vertexColors: true })
export const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true })
