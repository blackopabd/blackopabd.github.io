import * as THREE from 'three'
import { Figure } from './figure.js'
import { place, frame } from './path.js'
import { buildScenery } from './scenery.js'
import { lineAt, sample, stopAt, total } from './track.js'
import { makeZone, zoneAt } from './zones.js'

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils
const STRIDE = 1.75

const skyShader = {
  vertexShader: `varying vec3 dir; void main(){ dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform vec3 top; uniform vec3 low; varying vec3 dir;
    void main(){
      float h = normalize(dir).y;
      gl_FragColor = vec4(mix(low, top, smoothstep(-0.02, 0.42, h)), 1.0);
      #include <colorspace_fragment>
    }`,
}

export class World {
  /**
   * canvas: where to draw
   * on.frame({ x, y, feet, narrow, px }) every frame, his head and feet on screen
   * on.change({ line, stop, chalk }) when what's happening changes
   * on.open(id) when a sign is clicked
   */
  constructor(canvas, on) {
    this.canvas = canvas
    this.on = on
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.5, 400)
    this.animate = []
    this.clickable = []
    this.onLayout = []

    const phone = matchMedia('(pointer: coarse)').matches
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.maxRatio = phone ? 1.75 : 2
    this.renderer.shadowMap.enabled = !phone
    this.renderer.shadowMap.type = THREE.PCFShadowMap

    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    this.still = calm.matches
    this.onCalm = () => (this.still = calm.matches)
    calm.addEventListener('change', this.onCalm)
    this.calm = calm

    this.zone = makeZone()
    this.scene.fog = new THREE.Fog('#000', 30, 150)
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1)
    this.sunlight = new THREE.DirectionalLight('#fff', 2)
    this.sunlight.castShadow = true
    this.sunlight.shadow.mapSize.set(2048, 2048)
    this.sunlight.shadow.bias = -0.0006
    this.sunlight.shadow.normalBias = 0.04
    Object.assign(this.sunlight.shadow.camera, { left: -22, right: 22, top: 20, bottom: -16, near: 1, far: 90 })
    this.scene.add(this.hemi, this.sunlight, this.sunlight.target)

    this.groundMaterial = new THREE.MeshLambertMaterial()
    this.pathMaterial = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(230, 40).rotateX(-Math.PI / 2), this.groundMaterial)
    this.ground.receiveShadow = true
    this.scene.add(this.ground)

    this.buildSky()
    // Resolves once every big screen has its picture (or has given up on it).
    this.manager = new THREE.LoadingManager()
    this.pictures = new Promise((resolve) => (this.manager.onLoad = resolve))
    this.manager.itemStart('scenery')
    buildScenery(this)
    this.manager.itemEnd('scenery')

    this.figure = new Figure()
    this.scene.add(this.figure.root, this.figure.trail)
    this.blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.25, depthWrite: false }),
    )
    this.blob.visible = phone
    this.scene.add(this.blob)

    this.at = {}
    this.px = clamp(window.scrollY, 0, total)
    sample(this.px, this.at)
    this.lastS = this.at.s
    this.speed = 0
    this.phase = 0
    this.facing = 1
    this.idle = 0
    this.zoom = 1
    this.ahead = 3
    this.camY = 0
    this.tilt = 0 // 1 when looking up at a big screen
    this.look = { x: 0, y: 0 }
    this.pointer = { x: 0, y: 0 }
    this.state = {}
    this.slow = 0
    this.started = performance.now()
    this.last = this.started

    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(canvas)
    this.resize()

    this.ray = new THREE.Raycaster()
    this.onMove = (e) => {
      this.pointer.x = (e.clientX / innerWidth) * 2 - 1
      this.pointer.y = (e.clientY / innerHeight) * 2 - 1
      if (e.pointerType === 'mouse') canvas.style.cursor = this.pick(e) ? 'pointer' : ''
    }
    this.onClick = (e) => {
      const id = this.pick(e)
      if (id) this.on.open(id)
    }
    addEventListener('pointermove', this.onMove, { passive: true })
    canvas.addEventListener('click', this.onClick)
  }

  /** Draw one frame while hidden, so the first one people see doesn't stutter. */
  prepare() {
    this.step(clamp(window.scrollY, 0, total), 0, 0, true)
    this.renderer.compile(this.scene, this.camera)
    this.renderer.render(this.scene, this.camera)
  }

  start() {
    this.started = performance.now()
    this.last = this.started
    this.renderer.setAnimationLoop((now) => {
      const dt = Math.min((now - this.last) / 1000, 0.05)
      this.watchSpeed(now - this.last)
      this.last = now
      this.step(clamp(window.scrollY, 0, total), dt, (now - this.started) / 1000)
      this.renderer.render(this.scene, this.camera)
    })
  }

  /** On slow machines, trade sharpness and shadows for smoothness. */
  watchSpeed(ms) {
    if (ms > 200) return
    this.slow = clamp(this.slow + (ms > 27 ? 1 : -1), 0, 90)
    if (this.slow < 90) return
    this.slow = 0
    if (this.maxRatio > 1) {
      this.maxRatio = Math.max(1, this.maxRatio - 0.5)
      this.resize()
    } else if (this.renderer.shadowMap.enabled) {
      this.renderer.shadowMap.enabled = false
      this.sunlight.castShadow = false
      this.blob.visible = true
      this.scene.traverse((o) => o.material && [o.material].flat().forEach((m) => (m.needsUpdate = true)))
    }
  }

  buildSky() {
    this.sky = new THREE.Group()
    this.skyMaterial = new THREE.ShaderMaterial({
      ...skyShader, side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
    })
    const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), this.skyMaterial)
    dome.renderOrder = -3
    const disc = (r, color) => {
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color, fog: false, depthWrite: false }))
      mesh.renderOrder = -1
      return mesh
    }
    this.sun = disc(13, '#fff1cf')
    this.moon = disc(8, '#f1fbf4')
    const p = []
    let n = 11
    const r = () => ((n = (n * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 420; i++) p.push((r() - 0.5) * 460, 12 + r() * 170, -240)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff', size: 1.7, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }))
    this.stars.renderOrder = -2
    this.stars.frustumCulled = false
    this.sky.add(dome, this.stars, this.sun, this.moon)
    this.scene.add(this.sky)
  }

  /** Put an object at a spot along the route, turned to follow it. */
  put(object, s, y, z, ry = 0) {
    if (!object.parent) this.scene.add(object)
    place(s, y, z, object.position)
    object.rotation.y = ry - frame(s, tmp).a
    return object
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth
    const h = this.canvas.clientHeight || innerHeight
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.maxRatio))
    this.renderer.setSize(w, h, false)
    this.width = w
    this.height = h
    this.camera.aspect = w / h
    const narrow = w / h < 0.85
    this.narrow = narrow
    this.camera.fov = narrow ? 44 : 36
    // Make sure a sign always fits across the screen.
    const need = narrow ? 8.4 : 14
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
    this.distance = Math.max(narrow ? 14 : 15, need / (2 * tan * this.camera.aspect))
    this.camera.updateProjectionMatrix()
    this.onLayout.forEach((fn) => fn(narrow))
  }

  step(target, dt, time, jump = false) {
    const { still, at } = this
    this.px = still || jump ? target : damp(this.px, target, 7, dt)
    if (Math.abs(this.px - target) < 0.3) this.px = target
    sample(this.px, at)

    const ds = at.s - this.lastS
    this.lastS = at.s
    this.speed = damp(this.speed, dt > 0 ? ds / dt : 0, 16, dt)
    const speed = Math.abs(this.speed)
    if (Math.abs(ds) > 0.0005) this.facing = ds > 0 ? 1 : -1
    this.idle = speed < 0.1 ? this.idle + dt : 0
    const riding = at.type === 'ride' || at.type === 'lift'
    // Longer strides at speed, so his legs never turn into a blur.
    const stride = STRIDE * (1 + Math.min(speed / 18, 2.2))
    if (!riding) this.phase += (Math.abs(ds) / stride) * Math.PI * 2

    // Him
    let mode = 'walk'
    if (at.type === 'jump' && at.k > 0.02 && at.k < 0.98) mode = 'jump'
    else if (at.type === 'ride') mode = 'sit'
    else if (this.px < 40 || at.id === 'contact') mode = 'wave'
    else if (at.type === 'stop') mode = 'point'
    place(at.s, at.y, 0, this.figure.root.position)
    const a = frame(at.s, tmp).a
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    // The pose is worked out in the route's own direction, then turned to match it.
    this.figure.update({
      mode, time, dt: jump ? 1 : dt, still, idle: this.idle, phase: this.phase, facing: this.facing,
      speed: riding ? 0 : speed, angle: a,
      backX: -cos * this.facing, backZ: -sin * this.facing,
    })

    // Time of day
    const zone = zoneAt(at.s, this.zone)
    this.skyMaterial.uniforms.top.value.copy(zone.top)
    this.skyMaterial.uniforms.low.value.copy(zone.low)
    this.scene.fog.color.copy(zone.low)
    this.scene.fog.near = zone.near
    this.scene.fog.far = zone.far
    this.groundMaterial.color.copy(zone.ground)
    this.pathMaterial.color.copy(zone.path)
    this.hemi.color.copy(zone.sky)
    this.hemi.groundColor.copy(zone.ground).lerp(zone.sky, 0.6)
    this.hemi.intensity = zone.skyPower
    this.sunlight.color.copy(zone.light)
    this.sunlight.intensity = zone.lightPower
    this.stars.material.opacity = zone.stars
    this.stars.visible = zone.stars > 0.02
    this.sun.position.set(-34, zone.sun, -200)
    this.moon.position.set(48, zone.moon, -200)
    this.figure.setInk(zone.ink, zone.chalk)

    // Camera: closer at the signs, wider for the jumps
    const jumping = smoothstep(at.s, 34, 42) - smoothstep(at.s, 84, 96)
    const looking = at.type === 'stop' && at.id !== 'contact' ? 1 : 0
    this.tilt = still || jump ? looking : damp(this.tilt, looking, 2.5, dt)
    const wide = 1 + jumping * 0.1 + this.tilt * 0.14 + (at.type === 'lift' ? 0.06 : 0)
    const ease = still || jump ? 60 : 3
    this.zoom = damp(this.zoom, wide, ease, dt || 0.016)
    const lead = this.narrow ? 3.2 : 3.1
    const back = at.type !== 'stop' && this.facing < 0 && speed > 1 ? -0.5 : 1
    this.ahead = damp(this.ahead, lead * back, still || jump ? 60 : 1.8, dt || 0.016)
    if (jump) this.ahead = lead
    const lookY = at.type === 'jump' ? lerp(this.yFrom ?? at.y, at.y, 0.5) : at.y
    this.yFrom = at.type === 'jump' ? this.yFrom : at.y
    const floor = at.type === 'ride' ? 0.5 : lookY // keep the whole lorry in view
    this.camY = still || jump ? floor : damp(this.camY, floor, 5, dt)
    if (!still) {
      this.look.x = damp(this.look.x, this.pointer.x * 0.7, 3, dt)
      this.look.y = damp(this.look.y, this.pointer.y * 0.35, 3, dt)
    }
    const d = this.distance * this.zoom
    const eye = at.s + this.ahead
    const aimY = this.camY + (this.narrow ? 1.1 : 2.3 + this.tilt * 0.85)
    place(eye, 0, 0, aim)
    const ca = frame(eye, tmp).a
    this.camera.position.set(
      aim.x - Math.sin(ca) * d + Math.cos(ca) * this.look.x,
      aimY + 1.5 - this.look.y,
      aim.z + Math.cos(ca) * d + Math.sin(ca) * this.look.x,
    )
    this.camera.lookAt(aim.x, aimY, aim.z)

    this.sky.position.copy(this.camera.position)
    this.sky.rotation.y = -ca
    this.ground.position.set(aim.x, 0, aim.z)
    this.sunlight.target.position.set(aim.x, this.camY, aim.z)
    this.sunlight.position.set(
      aim.x - Math.cos(ca) * 14 - Math.sin(ca) * 16,
      this.camY + 24,
      aim.z - Math.sin(ca) * 14 + Math.cos(ca) * 16,
    )
    this.blob.position.copy(this.figure.root.position)
    this.blob.position.y = at.type === 'jump' ? -5 : at.y + 0.04

    const since = still ? 99 : time
    const info = { time, dt, at, still, since, speed: this.speed }
    for (const fn of this.animate) fn(info)

    // Tell the page what is going on
    this.camera.updateMatrixWorld()
    const onScreen = (up) => {
      head.copy(this.figure.root.position)
      head.y += up
      head.project(this.camera)
      return ((1 - head.y) / 2) * this.height
    }
    const feet = onScreen(-0.15)
    const y = onScreen(2.55)
    this.on.frame({ x: ((head.x + 1) / 2) * this.width, y, feet, narrow: this.narrow, px: this.px })
    const line = lineAt(this.px)
    const stop = stopAt(this.px)
    const s = this.state
    if (s.line !== line || s.stop !== stop || s.chalk !== zone.chalk) {
      this.state = { line, stop, chalk: zone.chalk }
      this.on.change(this.state)
    }
  }

  pick(e) {
    const r = this.canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)
    this.ray.setFromCamera(ndc, this.camera)
    this.ray.far = 40
    return this.ray.intersectObjects(this.clickable, false)[0]?.object.userData.open
  }

  dispose() {
    this.renderer.setAnimationLoop(null)
    this.observer.disconnect()
    this.calm.removeEventListener('change', this.onCalm)
    removeEventListener('pointermove', this.onMove)
    this.canvas.removeEventListener('click', this.onClick)
    this.scene.traverse((o) => o.geometry?.dispose())
    this.renderer.dispose()
  }
}

const tmp = {}
const aim = new THREE.Vector3()
const head = new THREE.Vector3()
const ndc = new THREE.Vector2()
