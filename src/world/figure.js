import * as THREE from 'three'

// blackopabd: a round head, a few limbs and a red headband.
// In his own space he faces +x, up is +y. All poses are just joint angles.

const LEG = 0.47
const ARM = 0.36
const TORSO = 0.62
const THICK = 0.064

const { damp } = THREE.MathUtils
const REST = {
  hip: 0, lean: 0.04, head: 0,
  thL: 0.05, knL: -0.06, thR: -0.05, knR: -0.06,
  shL: 0.12, sxL: 0.16, elL: 0.25, exL: 0,
  shR: -0.08, sxR: -0.16, elR: 0.25, exR: 0,
}

export class Figure {
  constructor() {
    this.root = new THREE.Group()
    this.ink = new THREE.MeshLambertMaterial({ color: '#15141b' })
    this.eyes = new THREE.MeshBasicMaterial({ color: '#ffffff' })
    const red = new THREE.MeshLambertMaterial({ color: '#f0442e', side: THREE.DoubleSide })

    const bone = (length) => {
      const joint = new THREE.Group()
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(THICK, length, 4, 10), this.ink)
      mesh.position.y = -length / 2
      mesh.castShadow = true
      joint.add(mesh)
      return joint
    }
    const limb = (length, parent, x, y, z) => {
      const upper = bone(length)
      const lower = bone(length)
      upper.position.set(x, y, z)
      lower.position.y = -length
      upper.add(lower)
      parent.add(upper)
      return [upper, lower]
    }

    this.hips = new THREE.Group()
    this.root.add(this.hips)
    this.torso = new THREE.Group()
    this.hips.add(this.torso)
    const spine = new THREE.Mesh(new THREE.CapsuleGeometry(THICK, TORSO, 4, 10), this.ink)
    spine.position.y = TORSO / 2
    spine.castShadow = true
    this.torso.add(spine)

    ;[this.thL, this.knL] = limb(LEG, this.hips, 0, 0, 0.08)
    ;[this.thR, this.knR] = limb(LEG, this.hips, 0, 0, -0.08)
    ;[this.shL, this.elL] = limb(ARM, this.torso, 0, TORSO - 0.08, 0.05)
    ;[this.shR, this.elR] = limb(ARM, this.torso, 0, TORSO - 0.08, -0.05)

    this.head = new THREE.Group()
    this.head.position.y = TORSO + 0.06
    this.torso.add(this.head)
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.29, 28, 20), this.ink)
    skull.position.y = 0.27
    skull.castShadow = true
    this.head.add(skull)
    this.lids = []
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), this.eyes)
      eye.position.set(0.262, 0.24, side * 0.1)
      eye.scale.set(0.5, 1.5, 0.9)
      this.head.add(eye)
      this.lids.push(eye)
    }
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.272, 0.294, 0.1, 28, 1, true), red)
    band.position.y = 0.385
    this.head.add(band)
    this.knot = new THREE.Object3D()
    this.knot.position.set(-0.28, 0.38, 0)
    this.head.add(this.knot)

    // The loose ends of the headband trail behind him.
    this.tails = [0, 1].map((i) => new Ribbon(red, i))
    this.trail = new THREE.Group()
    this.trail.add(...this.tails.map((t) => t.mesh))

    this.pose = { ...REST }
    this.turn = -0.5
  }

  /** state: { mode, phase, speed, facing, angle, idle, time, dt, still, backX, backZ } */
  update(state) {
    const { mode, phase, speed, time, dt, still } = state
    const t = { ...REST }
    let turn = state.facing > 0 ? -0.4 : -Math.PI + 0.4
    let quick = 14

    if (mode === 'jump') {
      Object.assign(t, {
        lean: 0.12, thL: 1.05, knL: -1.25, thR: -0.25, knR: -0.75,
        shL: 1.9, elL: 0.5, shR: -1.1, elR: 0.5, head: 0.1,
      })
    } else if (mode === 'sit') {
      const swing = still ? 0 : Math.sin(time * 3.2) * 0.22
      Object.assign(t, {
        hip: 0.06, lean: -0.1, thL: 1.5, knL: -1.35 + swing, thR: 1.5, knR: -1.35 - swing,
        shL: -0.35, elL: 0.1, shR: -0.35, elR: 0.1, sxL: 0.25, sxR: -0.25,
      })
      turn = -1.25
    } else if (speed > 0.25) {
      // Bigger steps when the scroll is faster. Phase comes from distance, so feet don't slide.
      const run = Math.min(speed / 16, 1)
      const a = 0.5 + run * 0.4
      const w = Math.sin(phase)
      const lift = (p) => Math.max(0, Math.cos(p)) * (0.75 + run * 0.7)
      Object.assign(t, {
        lean: 0.06 + run * 0.2,
        thL: w * a, knL: -0.08 - lift(phase),
        thR: -w * a, knR: -0.08 - lift(phase + Math.PI),
        shL: -w * a, elL: 0.35 + run * 0.9, shR: w * a, elR: 0.35 + run * 0.9,
      })
      quick = 26
    } else {
      const breathe = still ? 0 : Math.sin(time * 1.8)
      t.lean += breathe * 0.012
      t.shL += breathe * 0.03
      if (mode === 'wave') {
        turn = -1.15
        t.shR = 0
        t.sxR = -2.3
        t.elR = 0
        t.exR = still ? -0.5 : -0.5 + Math.sin(time * 7) * 0.38
        t.head = 0.05
      } else if (mode === 'point') {
        turn = -0.95
        t.shR = 0
        t.sxR = -1.95 + breathe * 0.04
        t.elR = 0
        t.shL = -0.25
        t.elL = 1.5
        t.sxL = 0.5
      } else {
        turn = -0.95
        // Waiting for you to scroll.
        if (!still && state.idle > 4 && Math.sin(time * 0.7) > 0) {
          t.thR = 0.22
          t.knR = -0.28 + Math.max(0, Math.sin(time * 9)) * 0.2
        }
      }
    }

    const p = this.pose
    for (const key in p) p[key] = damp(p[key], t[key], quick, dt)
    this.turn = damp(this.turn, turn, 11, dt)

    this.root.rotation.y = this.turn - state.angle
    this.torso.rotation.z = -p.lean
    this.head.rotation.z = p.lean * 0.6 + p.head
    this.thL.rotation.set(-0.08, 0, p.thL)
    this.knL.rotation.z = p.knL
    this.thR.rotation.set(0.08, 0, p.thR)
    this.knR.rotation.z = p.knR
    this.shL.rotation.set(-p.sxL, 0, p.shL)
    this.elL.rotation.set(-p.exL, 0, p.elL)
    this.shR.rotation.set(-p.sxR, 0, p.shR)
    this.elR.rotation.set(-p.exR, 0, p.elR)
    // Keep the lower foot on the floor.
    const foot = (th, kn) => LEG * Math.cos(th) + LEG * Math.cos(th + kn)
    const stand = Math.max(foot(p.thL, p.knL), foot(p.thR, p.knR))
    const sat = THREE.MathUtils.clamp(p.hip / 0.06, 0, 1)
    this.hips.position.y = THICK + stand * (1 - sat) + 0.02 * sat

    const blink = !still && time % 3.7 < 0.12 ? 0.15 : 1.5
    for (const lid of this.lids) lid.scale.y = blink

    this.root.updateWorldMatrix(true, true)
    this.knot.getWorldPosition(knotAt)
    for (const tail of this.tails) tail.update(knotAt, state, dt)
  }

  setInk(ink, chalk) {
    this.ink.color.copy(ink)
    this.ink.emissive.copy(ink)
    this.ink.emissiveIntensity = 0.55 // so the chalk stands out at night
    this.eyes.color.set(chalk ? '#0c2433' : '#ffffff')
  }
}

const knotAt = new THREE.Vector3()
const step = new THREE.Vector3()
const POINTS = 7

class Ribbon {
  constructor(material, index) {
    this.index = index
    this.points = Array.from({ length: POINTS }, () => new THREE.Vector3(0, -50, 0))
    const g = new THREE.BufferGeometry()
    this.position = new THREE.BufferAttribute(new Float32Array(POINTS * 6), 3)
    g.setAttribute('position', this.position)
    const normals = new Float32Array(POINTS * 6)
    for (let i = 0; i < POINTS * 2; i++) normals.set([0, 0.6, 0.8], i * 3)
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    const index_ = []
    for (let i = 0; i < POINTS - 1; i++) {
      const a = i * 2
      index_.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    g.setIndex(index_)
    this.mesh = new THREE.Mesh(g, material)
    this.mesh.frustumCulled = false
  }

  update(knot, { time, still, backX, backZ }, dt) {
    const pts = this.points
    const gap = 0.115 - this.index * 0.02
    if (pts[0].distanceTo(knot) > 6) pts.forEach((p, i) => p.copy(knot).addScaledVector(step.set(backX, 0, backZ), i * gap))
    pts[0].copy(knot)
    for (let i = 1; i < POINTS; i++) {
      const p = pts[i]
      const flutter = still ? 0 : Math.sin(time * 6 - i * 0.9 + this.index * 2) * 0.5
      p.x += backX * dt * 1.1
      p.z += backZ * dt * 1.1
      p.y += (flutter - 0.75 - this.index * 0.35) * dt
      step.subVectors(p, pts[i - 1])
      const d = step.length() || 1
      p.copy(pts[i - 1]).addScaledVector(step, gap / d)
    }
    for (let i = 0; i < POINTS; i++) {
      const half = 0.05 - i * 0.003
      const p = pts[i]
      this.position.setXYZ(i * 2, p.x, p.y + half, p.z)
      this.position.setXYZ(i * 2 + 1, p.x, p.y - half, p.z)
    }
    this.position.needsUpdate = true
  }
}
